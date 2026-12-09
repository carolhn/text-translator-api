import { createServer } from 'node:http';
import { URL } from 'node:url';

const server = createServer((req, res) => {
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

  res.statusCode = 404;
  res.end(JSON.stringify({ message: 'Not found' }));
});

server.listen(3335, '127.0.0.1');
