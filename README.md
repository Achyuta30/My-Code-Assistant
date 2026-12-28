# My Code Assistant

Generate code from a prompt, then explain, refactor, debug or optimize it in a workspace built around Monaco Editor.

![My Code Assistant with a code example and explanation](docs/preview.png)

## How it works

The React and TypeScript frontend offers [16 language options](frontend/src/utils/constants.ts) for generation. A Node.js and Express backend sends prompts to OpenAI and streams responses back to the editor. The browser keeps session history in local storage.

## Run locally

Use Node.js 22, npm and an OpenAI API key. Requests may incur API charges. Use sample code and keep credentials out of prompts and version control.

```sh
git clone https://github.com/Achyuta30/My-Code-Assistant.git
cd My-Code-Assistant
npm run install:all
```

Copy `backend/.env.example` to `backend/.env`. Set `OPENAI_API_KEY` there and keep the backend on port 3001 for the default Vite proxy.

```sh
npm run dev
```

Open [the editor](http://localhost:5173). Check [backend health](http://localhost:3001/api/health) if the editor cannot reach the server.

Try **Generate a TypeScript function that groups books by author**. Open the explanation tool to see how the function works.

## Development

| Command | Purpose |
| --- | --- |
| `npm run build` | Build the backend and frontend. |
| `npm test` | Run backend Jest tests followed by frontend Vitest tests. |
| `npm run dev:frontend` | Start Vite only. |
| `npm run dev:backend` | Start the Express service only. |

## API

The [AI router](backend/src/routes/aiRoutes.ts) accepts POST requests under `/api/ai` for `generate`, `explain`, `refactor`, `debug`, `optimize` and `search`. See the [search router](backend/src/routes/search.ts) for the separate search endpoints.

[MIT license](LICENSE)
