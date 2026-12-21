import express from "express"
import http from "node:http"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { Server } from "socket.io"
import { ChatMessageValidator } from "./models/chat-message.model.js"
import { createServerConfiguration } from "./models/server-configuration.model.js"
import { SlidingWindowRateLimiter } from "./models/sliding-window-rate-limiter.model.js"
import { ChatPresenter } from "./presenters/chat.presenter.js"

/**
 * Creates Express middleware that attaches defensive HTTP security headers.
 * Use-case: Hardens static chat delivery against MIME sniffing, clickjacking, and untrusted scripts.
 *
 * @returns {import("express").RequestHandler} Express middleware handler.
 */
function createSecurityHeadersMiddleware() {
   return (httpRequest, httpResponse, nextMiddleware) => {
      httpResponse.setHeader("X-Content-Type-Options", "nosniff")
      httpResponse.setHeader("X-Frame-Options", "DENY")
      httpResponse.setHeader("Referrer-Policy", "no-referrer")
      httpResponse.setHeader("Cross-Origin-Resource-Policy", "same-origin")
      httpResponse.setHeader(
         "Content-Security-Policy",
         "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:",
      )
      nextMiddleware()
   }
}

/**
 * Adapts a Socket.IO Server instance to the ChatPresenter transportPort contract.
 * Use-case: Isolates real-time transport mechanics from presenter validation and broadcast rules.
 *
 * @param {Server} socketServer - Configured Socket.IO server instance.
 * @returns {{ onConnection: (connectionHandler: (clientSocket: { socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void, onEvent: (eventName: string, eventHandler: (payload?: unknown) => void) => void }) => void) => void, broadcastEvent: (eventName: string, payload: unknown) => void }} Transport port adapter.
 */
function createSocketTransportAdapter(socketServer) {
   return {
      onConnection(connectionHandler) {
         socketServer.on("connection", (socketConnection) => {
            connectionHandler({
               socketIdentifier: socketConnection.id,
               emitEvent(eventName, payload) {
                  socketConnection.emit(eventName, payload)
               },
               onEvent(eventName, eventHandler) {
                  socketConnection.on(eventName, eventHandler)
               },
            })
         })
      },
      broadcastEvent(eventName, payload) {
         socketServer.emit(eventName, payload)
      },
   }
}

/**
 * Adapts standard console logging to the ChatPresenter loggerPort contract.
 * Use-case: Keeps informational and warning logs structured behind a mockable port.
 *
 * @returns {{ logInformation: (messageText: string, metadata?: Record<string, unknown>) => void, logWarning: (messageText: string, metadata?: Record<string, unknown>) => void }} Logger port adapter.
 */
function createConsoleLoggerAdapter() {
   return {
      logInformation(messageText, metadata = {}) {
         console.info(messageText, metadata)
      },
      logWarning(messageText, metadata = {}) {
         console.warn(messageText, metadata)
      },
   }
}

/**
 * Bootstraps Express static serving, hardened Socket.IO transport, domain policies, and ChatPresenter.
 * Use-case: Serves as the thin composition root for the html-chat-app module.
 *
 * @returns {void}
 */
function startApplication() {
   const serverConfiguration = createServerConfiguration(process.env)
   const moduleDirectoryPath = dirname(fileURLToPath(import.meta.url))
   const expressApplication = express()
   const httpServer = http.createServer(expressApplication)

   expressApplication.disable("x-powered-by")
   expressApplication.use(createSecurityHeadersMiddleware())
   expressApplication.use(express.static(join(moduleDirectoryPath, "public")))

   const socketServer = new Server(httpServer, {
      maxHttpBufferSize: serverConfiguration.maxHttpBufferSize,
      cors: {
         origin: serverConfiguration.allowedClientOrigin,
         methods: ["GET", "POST"],
      },
   })

   const messageValidator = new ChatMessageValidator({
      maximumLength: serverConfiguration.maxMessageLength,
   })
   const rateLimiter = new SlidingWindowRateLimiter({
      maximumEvents: serverConfiguration.rateLimitMaxEvents,
      windowMilliseconds: serverConfiguration.rateLimitWindowMs,
   })

   const chatPresenter = new ChatPresenter({
      transportPort: createSocketTransportAdapter(socketServer),
      loggerPort: createConsoleLoggerAdapter(),
      messageValidator,
      rateLimiter,
   })
   chatPresenter.registerHandlers()

   httpServer.listen(serverConfiguration.port, () => {
      console.info(`Server listening on port ${serverConfiguration.port}`)
   })
}

startApplication()
