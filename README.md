# My Code Assistant
An AI-powered code development assistant that helps with code generation, explanation, refactoring, debugging, and optimization. Built with React, TypeScript, Node.js, and powered by OpenAI's GPT models.

## Features
**Smart Search** - Search through code snippets intelligently
**Code Generation** - Generate code from natural language prompts
**Code Explanation** - Get plain-English explanations of complex code  
**Code Refactoring** - Improve code structure and readability
**Debugging Help** - Identify issues and get fix suggestions
**Optimization** - Optimize code performance and efficiency
**Monaco Editor** - VS Code-like editing experience

## Tech Stack
**Frontend:** React 18, TypeScript, Vite, Monaco Editor
**Backend:** Node.js, Express, TypeScript, OpenAI API

## Quick Start

### Prerequisites
Node.js 18+ and npm
OpenAI API key

### Installation

1. Clone and install:
git clone https://github.com/Achyuta30/my_code_assistant.git
cd my_code_assistant
npm run install:all

2. Create `backend/.env` (from `backend/.env.example`):
OPENAI_API_KEY=your_openai_api_key_here
PORT=3001

3. Start the application:
npm run dev

4. Open http://localhost:5173 in your browser

## Commands
`npm run dev` - Start development servers
`npm run build` - Build for production  
`npm test` - Run all tests
`npm run install:all` - Install all dependencies

## API Endpoints
**Base URL:** `http://localhost:3001/api`

### AI Features
`POST /ai/generate` - Generate code from prompts
`POST /ai/explain` - Explain code functionality  
`POST /ai/refactor` - Refactor and improve code
`POST /ai/debug` - Debug code and suggest fixes
`POST /ai/optimization`- optimize code and explanation

### Search
`GET /search` - Search code snippets
`POST /search/snippets` - Create new snippets

## Security & Performance

**Security:** Rate limiting, CORS, input validation
**Performance:** Code splitting, caching, compression

## Troubleshooting

**OpenAI API Issues:**
Ensure API key is valid and has billing enabled
Check the key is properly set in `backend/.env`

**Network Errors:**
Verify backend is running on port 3001
Check CORS settings match frontend URL

## Contributing
1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes and add tests
4. Run tests: `npm test`
5. Submit a pull request
