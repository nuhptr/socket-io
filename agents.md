# agents.md

Repository guidance for AI coding agents working in `socket-io`.

## Repository Layout

Each module is a standalone, alphabetically ordered **MVP (Model–View–Presenter)** learning project:

- `basic-server-connection/` — Express + Socket.IO server initialization and safe connection handshake logging.
- `connect-and-disconnect/` — Client/server `connect` and `disconnect` lifecycle handling.
- `emit-events/` — Server-to-client custom event emission (`socket.emit`) and passive view updates.
- `html-chat-app/` — Real-time chat application with Express static serving, input validation, rate limiting, and XSS-safe DOM rendering.
- `react-chat-app/` — Full-stack chat application with a decoupled Express + Socket.IO `server/` and Vite + React `client/`.

## Tooling & Commands

- **Package Manager & Test Runner**: Always use **Bun** (`bun install`, `bun add`, `bun test`, `bun run`). Commit `bun.lock`, never `package-lock.json`.
- **Environment Validation (Varlock)**: Validate environment schema with `bunx varlock load` and run servers via `bunx varlock run -- bun index.js`. Never read or commit secret `.env` files.
- **Formatting**: Format and verify using root `.prettierrc` via `bunx prettier --check .`.

## Architecture & Code Standards

1. **MVP + SOLID**:
   - Strictly separate `models/` (domain contracts, config parsers, validators), `presenters/` (event orchestration depending on injected abstractions), and `views/` or `public/` (passive rendering).
   - Apply SRP, OCP, LSP, ISP, and DIP across every module.
2. **Security Hardening**:
   - Disable `x-powered-by` and attach defensive HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Content-Security-Policy`).
   - Restrict Socket.IO and Express CORS strictly to validated origins from `.env.schema` (never wildcard `*`).
   - Bound payload sizes (`maxHttpBufferSize`), validate and trim incoming messages, enforce per-socket rate limits, log only safe identifiers (`socket.id`), and render DOM text via `textContent` or JSX interpolation (never `innerHTML`).
3. **No Single-Character or Abbreviated Identifiers**:
   - Never use `req`, `res`, `err`, `msg`, `e`, `i`, `s`, `m`, `v`, `io`, `app`, `cfg`, or `idx`.
   - Always use full descriptive names (`httpRequest`, `httpResponse`, `socketServer`, `expressApplication`, `chatMessage`, `submitEvent`, `index`).
4. **JSDoc Use-Case Comments (`/** */`)**:
   - Document every class, function, method, and event handler with `/** ... */` explaining its use-case.
5. **Max 100 Lines per Code File (`< 100` Lines)**:
   - Keep every source, view, stylesheet, and test file strictly under 100 lines (`< 100` lines). Split cohesive responsibilities before any file reaches 100 lines.
6. **Repository Naming**:
   - Keep `readme.md` and `agents.md` lowercase and folder names in alphabetical kebab-case without numeric prefixes.
