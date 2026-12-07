# Documentação completa do Text Translator API

## 1. Visão geral

O Text Translator API é uma aplicação monorepo full stack para tradução de textos por meio da DeepL API.

O projeto contém:

- uma API HTTP em Node.js e Express;
- uma interface web em React;
- tipos compartilhados entre frontend e backend;
- cache em memória;
- validação de entrada;
- limite de requisições;
- integração com DeepL;
- testes unitários e de integração;
- ferramentas de lint, formatação e compilação.

O repositório atual não possui um README nem configuração de Docker/CI. A documentação abaixo foi criada a partir dos arquivos existentes no projeto.

## 2. Tecnologias

### Raiz do monorepo

- Node.js 20 ou superior;
- npm workspaces;
- TypeScript 6;
- ESLint 10;
- Prettier 3;
- Concurrently;
- MIT como licença definida no `package.json`.

### API

- Express 5;
- TypeScript;
- Zod 4 para validação e parsing das variáveis de ambiente e do corpo das requisições;
- CORS;
- express-rate-limit;
- Fetch API nativa;
- tsx para desenvolvimento;
- tsup para build;
- Vitest e Supertest para testes.

### Interface web

- React 19;
- React DOM 19;
- Vite 8;
- Tailwind CSS 4;
- shadcn/Tailwind;
- Radix UI;
- Lucide React;
- class-variance-authority;
- Geist Variable;
- Vitest.

### Pacote compartilhado

- interfaces TypeScript compartilhadas por API e web;
- sem código de runtime necessário.

## 3. Estrutura do repositório

```text
text-translator-api/
├── .env.example
├── .gitignore
├── eslint.config.mjs
├── package.json
├── package-lock.json
├── tsconfig.base.json
├── apps/
│   ├── api/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vitest.config.ts
│   │   └── src/
│   │       ├── app.test.ts
│   │       ├── app.ts
│   │       ├── server.ts
│   │       ├── config/
│   │       │   └── env.ts
│   │       ├── errors/
│   │       │   ├── app-error.ts
│   │       │   └── error-handler.ts
│   │       ├── lib/
│   │       │   ├── memory-cache.test.ts
│   │       │   └── memory-cache.ts
│   │       ├── middlewares/
│   │       │   └── rate-limit.ts
│   │       ├── providers/
│   │       │   └── deepl.ts
│   │       ├── routes/
│   │       │   ├── languages.ts
│   │       │   ├── translate.ts
│   │       │   └── usage.ts
│   │       ├── schemas/
│   │       │   └── translate.ts
│   │       └── services/
│   │           ├── languages.test.ts
│   │           ├── languages.ts
│   │           ├── translation.test.ts
│   │           ├── translation.ts
│   │           ├── usage.test.ts
│   │           └── usage.ts
│   └── web/
│       ├── components.json
│       ├── index.html
│       ├── package.json
│       ├── tsconfig.app.json
│       ├── tsconfig.json
│       ├── tsconfig.node.json
│       ├── vite.config.ts
│       ├── public/
│       │   ├── favicon.svg
│       │   └── icons.svg
│       └── src/
│           ├── App.tsx
│           ├── index.css
│           ├── main.tsx
│           ├── components/
│           │   ├── translator.tsx
│           │   └── ui/
│           │       ├── alert.tsx
│           │       ├── button.tsx
│           │       ├── card.tsx
│           │       ├── label.tsx
│           │       ├── select.tsx
│           │       └── textarea.tsx
│           ├── hooks/
│           │   └── use-languages.ts
│           ├── lib/
│           │   ├── api.test.ts
│           │   ├── api.ts
│           │   ├── config.ts
│           │   ├── error-messages.ts
│           │   ├── languages.ts
│           │   └── utils.ts
│           └── test/
│               └── languages.test.ts
└── packages/
    └── shared/
        ├── package.json
        ├── tsconfig.json
        └── src/
            └── index.ts
```

## 4. Workspaces

O `package.json` raiz declara os workspaces:

```json
{
  "workspaces": ["apps/*", "packages/*"]
}
```

Isso permite que a API, a web e o pacote compartilhado sejam instalados e executados pelo npm a partir da raiz.

## 5. Arquitetura

O fluxo principal é:

```text
React
  -> cliente HTTP da interface
  -> Express
  -> rota
  -> schema ou serviço
  -> cache local, quando aplicável
  -> provider DeepL
  -> tipos compartilhados
  -> resposta JSON
```

### API

- `app.ts` cria e configura a aplicação Express.
- `server.ts` inicia o listener HTTP.
- `routes/` expõe os endpoints.
- `schemas/` valida o payload.
- `services/` concentra regras e cache.
- `providers/deepl.ts` encapsula chamadas externas.
- `errors/` padroniza erros.
- `middlewares/` contém o rate limit.
- `lib/memory-cache.ts` implementa cache genérico.

### Web

- `App.tsx` monta o componente principal.
- `components/translator.tsx` implementa o formulário e os estados da interface.
- `hooks/use-languages.ts` carrega idiomas e permite retentativa.
- `lib/api.ts` faz a comunicação com a API.
- `lib/languages.ts` normaliza e traduz labels de idiomas.
- `lib/error-messages.ts` converte códigos da API em mensagens em português.
- `components/ui/` contém componentes derivados de shadcn/Radix.

### Shared

O pacote `@translator/shared` fornece contratos usados pelos dois aplicativos:

- `TranslateRequest`;
- `TranslateResponse`;
- `ApiError`;
- `Language`;
- `LanguagesResponse`;
- `UsageResponse`.

## 6. Instalação e execução

### Pré-requisitos

- Node.js 20 ou superior;
- npm compatível com workspaces e package-lock v3;
- uma chave válida da DeepL API.

### Instalar dependências

Na raiz:

```bash
npm install
```

### Configurar ambiente

Copie o arquivo de exemplo:

```bash
Copy-Item .env.example .env
```

Depois informe uma chave real para `DEEPL_API_KEY`.

Não envie `.env` ao repositório. Ele está ignorado pelo `.gitignore`.

### Executar API e web juntas

Na raiz:

```bash
npm run dev
```

Isso inicia:

- API em `http://localhost:3333`;
- Web em `http://localhost:3001`.

### Executar separadamente

API:

```bash
npm run dev:api
```

Web:

```bash
npm run dev:web
```

## 7. Variáveis de ambiente

### API

| Variável                        | Obrigatória |                       Padrão | Descrição                                                   |
| ------------------------------- | ----------: | ---------------------------: | ----------------------------------------------------------- |
| `DEEPL_API_KEY`                 |         Sim |                       Nenhum | Chave da DeepL API. Deve ter pelo menos 10 caracteres.      |
| `DEEPL_API_URL`                 |         Não | `https://api-free.deepl.com` | URL base da DeepL API.                                      |
| `PORT`                          |         Não |                       `3333` | Porta HTTP da API.                                          |
| `WEB_ORIGIN`                    |         Não |      `http://localhost:3001` | Origem autorizada pelo CORS.                                |
| `MAX_TEXT_LENGTH`               |         Não |                       `1500` | Máximo de caracteres permitido no texto enviado à tradução. |
| `RATE_LIMIT_WINDOW_MS`          |         Não |                      `60000` | Janela do rate limit, em milissegundos.                     |
| `RATE_LIMIT_MAX`                |         Não |                         `20` | Máximo de requisições de tradução por janela e origem.      |
| `TRANSLATION_CACHE_TTL_MS`      |         Não |                    `3600000` | Tempo de vida das traduções em cache, em milissegundos.     |
| `TRANSLATION_CACHE_MAX_ENTRIES` |         Não |                        `500` | Quantidade máxima de traduções em cache.                    |

### Web

| Variável               | Obrigatória |                  Padrão | Descrição                                                                             |
| ---------------------- | ----------: | ----------------------: | ------------------------------------------------------------------------------------- |
| `VITE_API_URL`         |         Não | `http://localhost:3333` | URL base usada pelo cliente web.                                                      |
| `VITE_MAX_TEXT_LENGTH` |         Não |                  `1500` | Limite exibido pelo contador da interface. Opcional e não presente no `.env.example`. |

O Vite usa `envDir` apontando para a raiz do monorepo. Assim, as variáveis `VITE_*` são carregadas do `.env` da raiz.

## 8. Scripts disponíveis

### Raiz

| Comando                | Função                                                       |
| ---------------------- | ------------------------------------------------------------ |
| `npm run dev`          | inicia API e web simultaneamente                             |
| `npm run dev:api`      | inicia somente a API                                         |
| `npm run dev:web`      | inicia somente a web                                         |
| `npm test`             | executa os testes dos workspaces que possuem script de teste |
| `npm run lint`         | executa ESLint em todo o repositório                         |
| `npm run format`       | aplica Prettier em todos os arquivos                         |
| `npm run format:check` | verifica a formatação                                        |
| `npm run typecheck`    | executa o typecheck dos workspaces                           |

### API

| Comando                                 | Função                                     |
| --------------------------------------- | ------------------------------------------ |
| `npm run dev -w @translator/api`        | inicia em modo watch                       |
| `npm run build -w @translator/api`      | gera a distribuição ESM em `apps/api/dist` |
| `npm start -w @translator/api`          | executa `dist/server.js`                   |
| `npm test -w @translator/api`           | executa Vitest                             |
| `npm run test:watch -w @translator/api` | inicia Vitest em modo watch                |
| `npm run typecheck -w @translator/api`  | verifica os tipos                          |

### Web

| Comando                                | Função                                      |
| -------------------------------------- | ------------------------------------------- |
| `npm run dev -w @translator/web`       | inicia Vite na porta 3001 com porta estrita |
| `npm run build -w @translator/web`     | typecheck e build de produção               |
| `npm run lint -w @translator/web`      | executa ESLint no workspace web             |
| `npm run preview -w @translator/web`   | executa preview do build                    |
| `npm run typecheck -w @translator/web` | verifica os tipos                           |
| `npm test -w @translator/web`          | executa Vitest                              |

### Shared

| Comando                                   | Função                           |
| ----------------------------------------- | -------------------------------- |
| `npm run typecheck -w @translator/shared` | verifica os tipos compartilhados |

## 9. Endpoints da API

### `GET /test`

Endpoint simples de verificação.

Resposta:

```json
{
  "status": "ok"
}
```

### `GET /languages`

Busca simultaneamente os idiomas de origem e destino suportados pela DeepL.

Resposta:

```json
{
  "source": [
    {
      "code": "EN",
      "name": "English"
    }
  ],
  "target": [
    {
      "code": "PT-BR",
      "name": "Portuguese (Brazilian)"
    }
  ]
}
```

Características:

- cache em memória por 24 horas;
- não possui cache específico por configuração em ambiente;
- as requisições de origem e destino são paralelas.

### `POST /translate`

Traduz um texto.

Corpo esperado:

```json
{
  "text": "Olá",
  "targetLang": "EN",
  "sourceLang": "PT"
}
```

`sourceLang` é opcional. Quando omitido, a DeepL detecta o idioma automaticamente.

Resposta:

```json
{
  "translatedText": "Hello",
  "detectedSourceLang": "PT"
}
```

Validação:

- `text` precisa ser uma string não vazia após remover espaços;
- `text` respeita `MAX_TEXT_LENGTH`;
- `targetLang` é obrigatório;
- códigos de idioma são strings com 2 a 10 caracteres;
- os códigos são normalizados para maiúsculas;
- `sourceLang` é opcional.

### `GET /usage`

Consulta o uso da conta DeepL.

Resposta:

```json
{
  "usedCharacters": 320,
  "limitCharacters": 500,
  "remainingCharacters": 180
}
```

`remainingCharacters` nunca fica negativo.

### CORS

A API aceita:

- origem definida em `WEB_ORIGIN`;
- métodos `GET` e `POST`;
- header `Content-Type`;
- headers expostos `Retry-After`, `RateLimit` e `RateLimit-Policy`;
- idade máxima de preflight de 600 segundos.

## 10. Integração com DeepL

O provider faz chamadas com o header:

```text
Authorization: DeepL-Auth-Key <DEEPL_API_KEY>
```

Os endpoints consumidos são:

- `POST /v2/translate`;
- `GET /v2/languages?type=source`;
- `GET /v2/languages?type=target`;
- `GET /v2/usage`.

Todas as chamadas possuem timeout de 10 segundos.

O payload de tradução é enviado no formato:

```json
{
  "text": ["texto"],
  "target_lang": "EN",
  "source_lang": "PT"
}
```

`source_lang` só é enviado quando informado.

## 11. Cache

### Traduções

As traduções são armazenadas em um `Map` em memória.

A chave inclui:

- texto;
- idioma destino;
- idioma origem ou `null`.

O cache usa:

- TTL configurável;
- limite máximo de entradas;
- remoção da entrada mais antiga quando está cheio;
- atualização da ordem ao ler uma entrada, fazendo com que entradas recentemente usadas sejam preservadas.

O cache é local ao processo da API e não é compartilhado entre várias instâncias.

### Idiomas

Os idiomas de origem e destino possuem um cache próprio com TTL fixo de 24 horas.

## 12. Rate limit

Somente `POST /translate` é protegido pelo middleware de rate limit.

Configuração padrão:

- janela: 60 segundos;
- máximo: 20 requisições por janela.

Quando excedido, o middleware responde usando um `AppError` com status `429` e código `RATE_LIMITED`.

Os headers padrão seguem o draft 8 e os headers legados são desativados.

## 13. Tratamento de erros

A API devolve erros no formato compartilhado:

```json
{
  "code": "CODIGO",
  "message": "Mensagem"
}
```

Os principais códigos são:

| Código                      | Status típico | Origem                                                            |
| --------------------------- | ------------: | ----------------------------------------------------------------- |
| `VALIDATION_ERROR`          |           400 | Payload inválido                                                  |
| `INVALID_JSON`              |           400 | JSON malformado                                                   |
| `INVALID_LANGUAGE`          |           400 | Idioma ou texto rejeitado pela DeepL                              |
| `NOT_FOUND`                 |           404 | Rota inexistente                                                  |
| `RATE_LIMITED`              |           429 | Limite local de traduções excedido                                |
| `TOO_MANY_REQUESTS`         |           429 | DeepL retornou 429                                                |
| `QUOTA_EXCEEDED`            |           503 | DeepL retornou 456                                                |
| `PROVIDER_REJECTED_REQUEST` |           502 | DeepL retornou 400                                                |
| `TRANSLATION_UNAVAILABLE`   |           502 | Timeout, rede indisponível, erro DeepL genérico ou resposta vazia |
| `INTERNAL_ERROR`            |           500 | Erro não identificado                                             |

Na interface web:

- `ApiRequestError` representa respostas HTTP com corpo JSON;
- `NetworkError` representa falha de rede ou timeout;
- códigos conhecidos são convertidos em mensagens em português;
- códigos desconhecidos usam uma mensagem padrão.

## 14. Interface web

### Comportamento

A tela possui:

- seleção do idioma de origem;
- opção de detecção automática;
- seleção do idioma destino;
- área de texto;
- contador de caracteres;
- botão de tradução;
- estado de carregamento;
- resultado traduzido;
- idioma detectado;
- alertas de erro;
- retentativa ao falhar o carregamento dos idiomas.

O idioma destino inicial é `PT-BR`.

O formulário não pode ser enviado quando:

- os idiomas ainda não foram carregados;
- uma tradução está em andamento;
- o texto contém apenas espaços;
- o texto excede o limite;
- não existe texto.

### Idiomas

O hook `useLanguages`:

- inicia em estado de carregamento;
- busca idiomas da API;
- transforma a resposta em opções;
- possui estado de erro;
- permite reiniciar a requisição com `retry`.

A normalização de idiomas:

- agrupa idiomas pelo nome;
- conserva o código mais curto entre nomes repetidos;
- usa `Intl.DisplayNames` em `pt-BR` para criar labels localizadas;
- retorna ao nome fornecido pela API quando o código não pode ser localizado;
- ordena os labels em português.

### Tema

O `index.html` aplica tema escuro automaticamente conforme `prefers-color-scheme`.

O Tailwind define variáveis CSS para tema claro e escuro, incluindo cores de fundo, texto, cards, bordas e estados destrutivos.

### Componentes da UI

Os componentes reutilizáveis são:

- `Alert`, `AlertTitle`, `AlertDescription`;
- `Button`;
- `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`;
- `Label`;
- `Select` e seus subcomponentes;
- `Textarea`.

## 15. Cliente HTTP da web

O cliente usa a Fetch API.

Comportamentos implementados:

- timeout padrão de 15 segundos;
- possibilidade de passar `AbortSignal`;
- possibilidade de customizar o timeout;
- combinação entre um sinal externo e o timeout;
- envio de JSON em requisições `POST`;
- ausência de body em `GET`;
- remoção de barras finais da URL da API;
- parsing de `ApiError`;
- fallback para `UNKNOWN_ERROR` quando o corpo não é JSON.

Funções exportadas:

- `translate(payload, options?)`;
- `getLanguages(options?)`;
- `getUsage(options?)`.

## 16. Configuração TypeScript

### Base

`tsconfig.base.json` define:

- target ES2022;
- strict mode;
- `noUncheckedIndexedAccess`;
- interoperabilidade CommonJS/ESM;
- verificação de nomes de arquivos;
- `skipLibCheck`.

### API

- módulo ESNext;
- resolução de módulos Bundler;
- `noEmit`;
- inclusão da pasta `src`.

### Web

- target ES2023;
- JSX React;
- alias `@/*` apontando para `src/*`;
- noEmit;
- referências de projeto para TypeScript app/node;
- flags adicionais contra código não utilizado e fallthrough.

### Shared

- extends da configuração base;
- módulo ESNext;
- resolução Bundler.

## 17. Configuração do Vite

A configuração web inclui:

- plugin React;
- plugin Tailwind;
- alias `@` apontando para `src`;
- diretório de variáveis de ambiente configurado para a raiz do monorepo.

## 18. Qualidade e lint

O ESLint raiz combina:

- regras JavaScript recomendadas;
- regras TypeScript recomendadas;
- configuração compatível com Prettier;
- ignorando `dist`, `.next` e `node_modules`;
- parâmetros e variáveis com prefixo `_` são aceitos como não utilizados.

O workspace web usa TypeScript configurado também para:

- noUnusedLocals;
- noUnusedParameters;
- noFallthroughCasesInSwitch.

## 19. Testes

### API

O Vitest da API:

- executa em ambiente Node;
- inclui `src/**/*.test.ts`;
- define uma chave e URL fictícias da DeepL;
- define limites menores para testes;
- eleva o limite de rate limit em testes.

Arquivos cobertos:

- CORS e resposta da aplicação;
- cache em memória;
- tradução, cache e erros;
- busca e cache de idiomas;
- cálculo de uso;
- algumas configurações de erro.

### Web

Arquivos cobertos:

- cliente HTTP;
- respostas de sucesso e erro;
- timeout;
- falha de rede;
- consultas de uso;
- normalização e deduplicação de idiomas;
- fallback de labels;
- variantes regionais.

## 20. Arquivos gerados e ignorados

O `.gitignore` ignora:

- `node_modules`;
- `dist`;
- `.next`;
- `.env` e `.env.*`;
- exceção para `.env.example`;
- arquivos `.log`;
- `.DS_Store`;
- `coverage`.

Arquivos gerados localmente não devem ser versionados, exceto quando deliberadamente adicionados.

## 21. Limitações atuais

Pontos observados no estado atual do projeto:

- não há banco de dados ou persistência;
- os caches ficam apenas em memória;
- não há autenticação;
- não há dashboard ou exposição visual de uso;
- não há Dockerfile ou compose;
- não há workflow de CI;
- não existe README antes desta documentação;
- o limite de texto da web depende de `VITE_MAX_TEXT_LENGTH`, mas o valor não está no `.env.example`;
- o uso da API depende diretamente da chave e da cota da DeepL;
- o rate limit do Express é local ao processo;
- o cache de idiomas não é exposto ou invalidado por endpoint;
- o projeto não define migração, seed ou outras tarefas de infraestrutura.

## 22. Referência rápida

### Início completo

```bash
cp .env.example .env
npm install
npm run dev
```

### API

```bash
curl http://localhost:3333/test
curl http://localhost:3333/languages
curl http://localhost:3333/usage

curl -X POST http://localhost:3333/translate \
  -H "Content-Type: application/json" \
  -d "{\"text\":\"Hello\",\"targetLang\":\"PT-BR\"}"
```

### Validação e build

```bash
npm test
npm run typecheck
npm run lint
npm run format:check
npm run build -w @translator/api
npm run build -w @translator/web
```
