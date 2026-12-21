# Socket.IO Blueprint

A hands-on learning repository for real-time, bidirectional, event-based communication with **Socket.IO**, structured with **MVP (Model–View–Presenter)**, **SOLID** principles, **Varlock** environment validation, and **security hardening** across standalone Express demos and a full-stack React chat application.

Each module is organized as an independent, Bun-powered package with unit tests so you can validate contracts, run servers with schema-checked environment variables, and inspect real-time socket behavior directly in your browser and terminal.

## Prerequisites

- Bun (`>=1.0.0`)

## Security & Architecture Highlights

- **MVP + SOLID Separation**: Models handle configuration parsing, message validation, and rate limiting; Presenters orchestrate socket lifecycles through injected ports; Views remain passive.
- **Varlock Schema Validation**: Environment configuration is defined and type-checked in [`.env.schema`](.env.schema) with zero plaintext secrets.
- **Defensive HTTP & Socket.IO Defaults**: `x-powered-by` disabled, strict security headers (`Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cross-Origin-Resource-Policy`), origin-scoped CORS, bounded `maxHttpBufferSize`, sliding-window rate limiting, and XSS-safe DOM/JSX rendering.

## Modules

### Core Concepts

- [Basic Server Connection](basic-server-connection/) — Initializing an Express + HTTP server with Socket.IO, defensive headers, and safe `socket.id` handshake logging.
- [Connect & Disconnect](connect-and-disconnect/) — Handling `connection`, `connect`, and `disconnect` lifecycle events through a decoupled presenter.
- [Emit Events](emit-events/) — Sending custom events from server to client with `socket.emit()` and rendering server messages safely in a passive view.

### Chat Applications

- [HTML Chat App](html-chat-app/) — A real-time chat application with Express static serving, payload validation, per-socket sliding-window rate limiting, and `textContent` DOM rendering.
- [React Chat App](react-chat-app/) — A decoupled full-stack chat application pairing an Express + Socket.IO backend (`server/`) with a Vite + React MVP frontend (`client/`).

## Getting Started

Validate the repository environment schema first from the root directory:

```bash
bunx varlock load
```

### Running Core Modules & HTML Chat App

Navigate into any standalone module (`basic-server-connection`, `connect-and-disconnect`, `emit-events`, or `html-chat-app`), install dependencies, run tests, and start the server:

```bash
cd basic-server-connection
bun install
bun test
bunx varlock run -- bun index.js
```

Open `http://localhost:3000` in one or more browser tabs to observe real-time events and DevTools console logs.

### Running the React Chat App

Start the **server** and **client** in two separate terminals:

**1. Backend Server (`http://localhost:5000`)**

```bash
cd react-chat-app/server
bun install
bun test
bunx varlock run -- bun index.js
```

**2. Frontend Client (`http://localhost:5173`)**

```bash
cd react-chat-app/client
bun install
bun test
bun run dev
```

Open `http://localhost:5173` in multiple browser tabs to test real-time message broadcasting.

> [!NOTE]
> On macOS, AirPlay Receiver may occupy port `5000` by default. If you encounter an `EADDRINUSE` error when starting `react-chat-app/server`, either disable AirPlay Receiver in System Settings or override `REACT_CHAT_SERVER_PORT` and `VITE_SOCKET_SERVER_URL` in a local `.env` file validated against [`.env.schema`](.env.schema).

## Directory Structure

<details>
<summary>View full directory tree</summary>

```text
socket-io/
├── .env.schema
├── .gitignore
├── .prettierignore
├── .prettierrc
├── agents.md
├── readme.md
├── basic-server-connection/
│   ├── adapters/
│   ├── bun.lock
│   ├── index.js
│   ├── package.json
│   ├── models/
│   ├── presenters/
│   ├── public/
│   ├── tests/
│   └── views/
├── connect-and-disconnect/
│   ├── adapters/
│   ├── bun.lock
│   ├── index.js
│   ├── package.json
│   ├── models/
│   ├── presenters/
│   ├── public/
│   ├── tests/
│   └── views/
├── emit-events/
│   ├── adapters/
│   ├── bun.lock
│   ├── index.js
│   ├── package.json
│   ├── models/
│   ├── presenters/
│   ├── public/
│   ├── tests/
│   └── views/
├── html-chat-app/
│   ├── adapters/
│   ├── bun.lock
│   ├── index.js
│   ├── package.json
│   ├── models/
│   ├── presenters/
│   ├── public/
│   └── tests/
└── react-chat-app/
    ├── client/
    │   ├── .eslintrc.cjs
    │   ├── .gitignore
    │   ├── bun.lock
    │   ├── index.html
    │   ├── package.json
    │   ├── src/
    │   │   ├── App.jsx
    │   │   ├── adapters/
    │   │   ├── hooks/
    │   │   ├── main.jsx
    │   │   ├── models/
    │   │   ├── presenters/
    │   │   ├── styles/
    │   │   └── views/
    │   ├── tests/
    │   └── vite.config.js
    └── server/
        ├── adapters/
        ├── bun.lock
        ├── index.js
        ├── package.json
        ├── models/
        ├── presenters/
        └── tests/
```

</details>
