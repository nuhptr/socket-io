# Socket.IO Blueprint

A hands-on learning repository for real-time, bidirectional, event-based communication with **Socket.IO**, progressing from basic server setup and connection lifecycles to full-stack React chat applications.

Each module is organized as a standalone, runnable project so you can install dependencies, start the server, and inspect socket behavior directly in your browser and terminal.

## Prerequisites

- Node.js (v18 or later recommended) and `npm`

## Modules

### Core Concepts

- [Basic Server Connection](basic-server-connection/) — Initializing an Express + HTTP server with Socket.IO and inspecting the initial handshake on both server and client.
- [Connect & Disconnect](connect-and-disconnect/) — Handling `connection`, `connect`, and `disconnect` lifecycle events across server and client.
- [Emit Events](emit-events/) — Sending custom events from server to client with `socket.emit()` and subscribing with `socket.on()`.

### Chat Applications

- [HTML Chat App](html-chat-app/) — A lightweight real-time chat application served via Express static middleware using `io.emit()` to broadcast messages to all connected clients.
- [React Chat App](react-chat-app/) — A decoupled client-server chat architecture featuring an Express + Socket.IO backend with CORS configuration (`server/`) and a Vite + React frontend (`client/`).

## Getting Started

### Running Core Modules & HTML Chat App

Navigate into any of the standalone Express modules (`basic-server-connection`, `connect-and-disconnect`, `emit-events`, or `html-chat-app`), install dependencies, and start the server:

```bash
cd basic-server-connection
npm install
npm start
```

Open `http://localhost:3000` in one or more browser tabs to observe real-time events and DevTools console logs.

### Running the React Chat App

Start the **server** and **client** in two separate terminals:

**1. Backend Server (`http://localhost:5000`)**

```bash
cd react-chat-app/server
npm install
npm start
```

**2. Frontend Client (`http://localhost:5173`)**

```bash
cd react-chat-app/client
npm install
npm run dev
```

Open `http://localhost:5173` in multiple browser tabs to test real-time message broadcasting.

> [!NOTE]
> On macOS, AirPlay Receiver may occupy port `5000` by default. If you encounter an `EADDRINUSE` error when starting `react-chat-app/server`, either disable AirPlay Receiver in System Settings or update the port in [react-chat-app/server/index.js](react-chat-app/server/index.js) and [react-chat-app/client/src/App.jsx](react-chat-app/client/src/App.jsx).

## Directory Structure

<details>
<summary>View full directory tree</summary>

```text
socket-io/
├── .gitignore
├── readme.md
├── basic-server-connection/
│   ├── index.html
│   ├── index.js
│   ├── package-lock.json
│   └── package.json
├── connect-and-disconnect/
│   ├── index.html
│   ├── index.js
│   ├── package-lock.json
│   └── package.json
├── emit-events/
│   ├── index.html
│   ├── index.js
│   ├── package-lock.json
│   └── package.json
├── html-chat-app/
│   ├── index.js
│   ├── package-lock.json
│   ├── package.json
│   └── public/
│       └── index.html
└── react-chat-app/
    ├── client/
    │   ├── .eslintrc.cjs
    │   ├── .gitignore
    │   ├── README.md
    │   ├── index.html
    │   ├── package-lock.json
    │   ├── package.json
    │   ├── src/
    │   │   ├── App.jsx
    │   │   └── main.jsx
    │   └── vite.config.js
    └── server/
        ├── index.js
        ├── package-lock.json
        └── package.json
```

</details>
