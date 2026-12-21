import { createServer } from "node:http"
import cors from "cors"
import express from "express"
import { Server } from "socket.io"
import {
   applySecurityHeadersMiddleware,
   handleHealthCheckRequest,
} from "./adapters/security-middleware.adapter.js"
import {
   createClientSocketPort,
   createConsoleLoggerPort,
   createSocketBroadcastPort,
} from "./adapters/socket-server.adapter.js"
import { ChatMessageValidator } from "./models/chat-message.model.js"
import { createServerConfiguration } from "./models/server-configuration.model.js"
import { SlidingWindowRateLimiter } from "./models/sliding-window-rate-limiter.model.js"
import { ChatSocketPresenter } from "./presenters/chat-socket.presenter.js"

/**
 * Composes the Express application, HTTP server, Socket.IO server, models, and presenter.
 *
 * Use-case: Acts as the single Dependency Inversion composition root wiring configuration,
 * security middleware, transport adapters, and domain services together.
 *
 * @param {Record<string, string | undefined>} [environmentVariables=process.env] - Runtime env map.
 * @returns {Record<string, unknown>} Assembled server runtime components.
 */
export function createChatServer(environmentVariables = process.env) {
   const configuration = createServerConfiguration(environmentVariables)
   const corsConfiguration = { origin: configuration.clientOrigin, methods: ["GET", "POST"] }

   const expressApplication = express()
   expressApplication.disable("x-powered-by")
   expressApplication.use(applySecurityHeadersMiddleware)
   expressApplication.use(cors(corsConfiguration))
   expressApplication.get("/health", handleHealthCheckRequest)

   const httpServer = createServer(expressApplication)
   const socketServer = new Server(httpServer, {
      cors: corsConfiguration,
      maxHttpBufferSize: configuration.maxHttpBufferSize,
   })

   const messageValidator = new ChatMessageValidator({
      maxMessageLength: configuration.maxMessageLength,
   })
   const rateLimiter = new SlidingWindowRateLimiter({
      maximumEvents: configuration.rateLimitMaxEvents,
      windowMilliseconds: configuration.rateLimitWindowMilliseconds,
   })

   const chatSocketPresenter = new ChatSocketPresenter({
      broadcastPort: createSocketBroadcastPort(socketServer),
      loggerPort: createConsoleLoggerPort(),
      messageValidator,
      rateLimiter,
   })

   socketServer.on("connection", (connectedSocket) => {
      chatSocketPresenter.handleConnection(createClientSocketPort(connectedSocket))
   })

   return { expressApplication, httpServer, socketServer, configuration, chatSocketPresenter }
}

/**
 * Starts the HTTP and Socket.IO chat server on the configured TCP port.
 *
 * Use-case: Entrypoint bootstrap executed when running `index.js` directly via Bun.
 *
 * @returns {void}
 */
export function startChatServer() {
   const { httpServer, configuration } = createChatServer(process.env)
   const loggerPort = createConsoleLoggerPort()

   httpServer.listen(configuration.port, () => {
      loggerPort.info("Server running", {
         port: configuration.port,
         clientOrigin: configuration.clientOrigin,
      })
   })
}

if (import.meta.main) {
   startChatServer()
}
