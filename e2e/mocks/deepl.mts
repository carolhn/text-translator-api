import { createServer } from 'node:http';
import { URL } from 'node:url';

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1:3335');

  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'GET' && url.pathname === '/v2/languages') {
    const languages =
      url.searchParams.get('type') === 'source'
        ? [
            { language: 'EN', name: 'English' },
            { language: 'PT', name: 'Portuguese' },
          ]
        : [
            { language: 'EN-US', name: 'English' },
            { language: 'PT-BR', name: 'Portuguese' },
          ];

    res.end(JSON.stringify(languages));
    return;
  }

  if (req.method === 'GET' && url.pathname === '/v2/usage') {
    res.end(
      JSON.stringify({
        character_count: 125000,
        character_limit: 500000,
      }),
    );

    return;
  }

  if (req.method === 'POST' && url.pathname === '/v2/translate') {
    let body = '';

    req.setEncoding('utf8');

    for await (const chunk of req) {
      body += chunk;
    }

    const payload = JSON.parse(body) as {
      text: string[];
      source_lang?: string;
      target_lang: string;
    };

    if (payload.text[0] === 'Provider unavailable') {
      res.statusCode = 503;
      res.end(JSON.stringify({ message: 'Service unavailable' }));
      return;
    }

    if (payload.text[0] === 'Hello, world!' && payload.target_lang === 'PT-BR') {
      res.end(
        JSON.stringify({
          translations: [
            {
              detected_source_language: 'EN',
              text: 'Olá, mundo!',
            },
          ],
        }),
      );

      return;
    }

    if (payload.text[0] === 'Olá, mundo!' && payload.target_lang === 'EN-US') {
      res.end(
        JSON.stringify({
          translations: [
            {
              detected_source_language: 'PT',
              text: 'Hello, world!',
            },
          ],
        }),
      );

      return;
    }

    res.statusCode = 400;
    res.end(JSON.stringify({ message: 'Unexpected translation request' }));

    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ message: 'Not found' }));
});

server.listen(3335, '127.0.0.1');
