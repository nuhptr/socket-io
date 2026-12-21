import { createServer } from "node:http"
import cors from "cors"
import express from "express"
import { Server } from "socket.io"
import { ChatMessageValidator } from "./models/chat-message.model.js"
import { createServerConfiguration } from "./models/server-configuration.model.js"
import { SlidingWindowRateLimiter } from "./models/sliding-window-rate-limiter.model.js"
import { ChatSocketPresenter } from "./presenters/chat-socket.presenter.js"

/**
 * Applies defensive HTTP security headers to all Express responses.
 *
 * Use-case: Hardens HTTP responses against MIME-type sniffing, clickjacking,
 * referrer leakage, and cross-origin resource embedding.
 *
 * @param {import("express").Request} httpRequest - Incoming Express HTTP request.
 * @param {import("express").Response} httpResponse - Outgoing Express HTTP response.
 * @param {import("express").NextFunction} nextMiddleware - Callback to invoke the next middleware.
 * @returns {void}
 */
export function applySecurityHeadersMiddleware(httpRequest, httpResponse, nextMiddleware) {
   httpResponse.setHeader("X-Content-Type-Options", "nosniff")
   httpResponse.setHeader("X-Frame-Options", "DENY")
   httpResponse.setHeader("Referrer-Policy", "no-referrer")
   httpResponse.setHeader("Cross-Origin-Resource-Policy", "same-origin")
   nextMiddleware()
}

/**
 * Handles health-check HTTP requests with minimal service status metadata.
 *
 * Use-case: Allows load balancers and local smoke checks to verify server availability
 * without exposing internal configuration or runtime details.
 *
 * @param {import("express").Request} httpRequest - Incoming Express HTTP request.
 * @param {import("express").Response} httpResponse - Outgoing Express HTTP response.
 * @returns {void}
 */
export function handleHealthCheckRequest(httpRequest, httpResponse) {
   httpResponse.status(200).json({ status: "ok" })
}

/**
 * Creates a structured logger port backed by console streams.
 *
 * Use-case: Provides the presenter with safe, metadata-scoped logging that avoids
 * dumping raw socket objects or sensitive environment state.
 *
 * @returns {{
 *   info: (message: string, metadata?: Record<string, unknown>) => void,
 *   warn: (message: string, metadata?: Record<string, unknown>) => void,
 * }} Logger port matching the presenter contract.
 */
export function createConsoleLoggerPort() {
   return {
      /**
       * Writes an informational log entry with optional structured metadata.
       *
       * Use-case: Records normal connection, message broadcast, and server lifecycle events.
       *
       * @param {string} logMessage - Human-readable event description.
       * @param {Record<string, unknown>} [metadata={}] - Safe scalar diagnostic fields.
       * @returns {void}
       */
      info(logMessage, metadata = {}) {
         console.info(logMessage, metadata)
      },

      /**
       * Writes a warning log entry with optional structured metadata.
       *
       * Use-case: Records rejected payloads or rate-limit violations without exposing raw payloads.
       *
       * @param {string} logMessage - Human-readable warning description.
       * @param {Record<string, unknown>} [metadata={}] - Safe scalar diagnostic fields.
       * @returns {void}
       */
      warn(logMessage, metadata = {}) {
         console.warn(logMessage, metadata)
      },
   }
}

/**
 * Creates a broadcast port wrapping the Socket.IO server instance.
 *
 * Use-case: Isolates the presenter from Socket.IO's concrete `Server` API by exposing
 * only a focused `broadcastMessage` operation.
 *
 * @param {Server} socketServer - Configured Socket.IO server instance.
 * @returns {{ broadcastMessage: (sanitizedMessage: string) => void }} Broadcast port adapter.
 */
export function createSocketBroadcastPort(socketServer) {
   return {
      /**
       * Emits a validated chat message to all connected Socket.IO clients.
       *
       * Use-case: Delivers sanitized chat text over the `"message"` channel after presenter checks pass.
       *
       * @param {string} sanitizedMessage - Validated and trimmed chat message text.
       * @returns {void}
       */
      broadcastMessage(sanitizedMessage) {
         socketServer.emit("message", sanitizedMessage)
      },
   }
}

/**
 * Adapts a concrete Socket.IO client socket into a narrow presenter socket port.
 *
 * Use-case: Exposes only the socket identifier, event subscription hooks, and private
 * `"error_message"` emitter required by `ChatSocketPresenter`.
 *
 * @param {import("socket.io").Socket} connectedSocket - Connected Socket.IO client socket.
 * @returns {{
 *   identifier: string,
 *   onMessage: (handler: (rawMessagePayload: unknown) => void) => void,
 *   onDisconnect: (handler: () => void) => void,
 *   emitError: (errorPayload: { reason: string }) => void,
 * }} Client socket adapter port.
 */
export function createClientSocketPort(connectedSocket) {
   return {
      identifier: connectedSocket.id,

      /**
       * Subscribes a handler to incoming `"message"` events on the client socket.
       *
       * Use-case: Connects transport-level `"message"` events to the presenter handler.
       *
       * @param {(rawMessagePayload: unknown) => void} messageHandler - Presenter message callback.
       * @returns {void}
       */
      onMessage(messageHandler) {
         connectedSocket.on("message", messageHandler)
      },

      /**
       * Subscribes a handler to `"disconnect"` events on the client socket.
       *
       * Use-case: Notifies the presenter when the client closes its socket connection.
       *
       * @param {() => void} disconnectHandler - Presenter disconnect callback.
       * @returns {void}
       */
      onDisconnect(disconnectHandler) {
         connectedSocket.on("disconnect", disconnectHandler)
      },

      /**
       * Emits an `"error_message"` event solely to this sender socket.
       *
       * Use-case: Returns validation or rate-limit rejection reasons privately to the sender.
       *
       * @param {{ reason: string }} errorPayload - Structured rejection details for the client.
       * @returns {void}
       */
      emitError(errorPayload) {
         connectedSocket.emit("error_message", errorPayload)
      },
   }
}

/**
 * Composes the Express application, HTTP server, Socket.IO server, models, and presenter.
 *
 * Use-case: Acts as the single Dependency Inversion composition root wiring configuration,
 * security middleware, transport adapters, and domain services together.
 *
 * @param {Record<string, string | undefined>} [environmentVariables=process.env] - Runtime environment map.
 * @returns {{
 *   expressApplication: import("express").Express,
 *   httpServer: import("node:http").Server,
 *   socketServer: Server,
 *   configuration: ReturnType<typeof createServerConfiguration>,
 *   chatSocketPresenter: ChatSocketPresenter,
 * }} Assembled server runtime components.
 */
export function createChatServer(environmentVariables = process.env) {
   const configuration = createServerConfiguration(environmentVariables)
   const corsConfiguration = {
      origin: configuration.clientOrigin,
      methods: ["GET", "POST"],
   }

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
   const broadcastPort = createSocketBroadcastPort(socketServer)
   const loggerPort = createConsoleLoggerPort()

   const chatSocketPresenter = new ChatSocketPresenter({
      broadcastPort,
      loggerPort,
      messageValidator,
      rateLimiter,
   })

   socketServer.on("connection", (connectedSocket) => {
      const clientSocketPort = createClientSocketPort(connectedSocket)
      chatSocketPresenter.handleConnection(clientSocketPort)
   })

   return {
      expressApplication,
      httpServer,
      socketServer,
      configuration,
      chatSocketPresenter,
   }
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
