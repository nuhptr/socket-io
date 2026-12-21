import express from "express"
import http from "node:http"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { Server } from "socket.io"
import { createServerConfiguration } from "./models/server-configuration.model.js"
import { ConnectionLifecyclePresenter } from "./presenters/connection-lifecycle.presenter.js"

/**
 * Creates Express middleware that attaches defensive HTTP security headers.
 * Use-case: Hardens HTTP responses against MIME sniffing, clickjacking, and untrusted resource loading.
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
 * Adapts a Socket.IO Server instance to the presenter's transportPort contract.
 * Use-case: Shields lifecycle presenter logic from concrete Socket.IO API details.
 *
 * @param {Server} socketServer - Configured Socket.IO server instance.
 * @returns {{ onConnection: (connectionHandler: (clientSocket: { socketIdentifier: string, onEvent: (eventName: string, eventHandler: (reason?: string) => void) => void }) => void) => void }} Transport port adapter.
 */
function createSocketTransportAdapter(socketServer) {
   return {
      onConnection(connectionHandler) {
         socketServer.on("connection", (socketConnection) => {
            connectionHandler({
               socketIdentifier: socketConnection.id,
               onEvent(eventName, eventHandler) {
                  socketConnection.on(eventName, eventHandler)
               },
            })
         })
      },
   }
}

/**
 * Adapts standard console logging to the presenter's loggerPort contract.
 * Use-case: Keeps logging calls consistent and mockable across modules.
 *
 * @returns {{ logInformation: (messageText: string, metadata?: Record<string, unknown>) => void }} Logger port adapter.
 */
function createConsoleLoggerAdapter() {
   return {
      logInformation(messageText, metadata = {}) {
         console.info(messageText, metadata)
      },
   }
}

/**
 * Bootstraps the Express HTTP server, hardened Socket.IO transport, and ConnectionLifecyclePresenter.
 * Use-case: Acts as the thin composition root for the connect-and-disconnect learning module.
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

   /**
    * Serves the passive lifecycle demo HTML page for the root route.
    * Use-case: Delivers the client view that connects and demonstrates scheduled disconnection.
    *
    * @param {import("express").Request} httpRequest - Incoming HTTP request.
    * @param {import("express").Response} httpResponse - Outgoing HTTP response.
    * @returns {void}
    */
   expressApplication.get("/", (httpRequest, httpResponse) => {
      httpResponse.sendFile(join(moduleDirectoryPath, "views", "index.html"))
   })

   const socketServer = new Server(httpServer, {
      maxHttpBufferSize: serverConfiguration.maxHttpBufferSize,
      cors: {
         origin: serverConfiguration.allowedClientOrigin,
         methods: ["GET", "POST"],
      },
   })

   const connectionLifecyclePresenter = new ConnectionLifecyclePresenter({
      transportPort: createSocketTransportAdapter(socketServer),
      loggerPort: createConsoleLoggerAdapter(),
   })
   connectionLifecyclePresenter.registerHandlers()

   httpServer.listen(serverConfiguration.port, () => {
      console.info(`Server running on port ${serverConfiguration.port}`)
   })
}

startApplication()
