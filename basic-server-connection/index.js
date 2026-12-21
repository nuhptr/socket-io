import express from "express"
import http from "node:http"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { Server } from "socket.io"
import { createServerConfiguration } from "./models/server-configuration.model.js"
import { ConnectionPresenter } from "./presenters/connection.presenter.js"

/**
 * Creates Express middleware that attaches defensive HTTP security headers.
 * Use-case: Protects the standalone demo page against MIME sniffing, clickjacking, and unexpected resource embedding.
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
 * Adapts a Socket.IO Server instance to the presenter's transportPort interface.
 * Use-case: Keeps the presenter independent of Socket.IO concrete classes.
 *
 * @param {Server} socketServer - Configured Socket.IO server instance.
 * @returns {{ onConnection: (connectionHandler: (clientSocket: { socketIdentifier: string }) => void) => void }} Transport port adapter.
 */
function createSocketTransportAdapter(socketServer) {
   return {
      onConnection(connectionHandler) {
         socketServer.on("connection", (socketConnection) => {
            connectionHandler({
               socketIdentifier: socketConnection.id,
            })
         })
      },
   }
}

/**
 * Adapts standard console logging to the presenter's structured loggerPort interface.
 * Use-case: Isolates logging side effects behind a narrow port for clean testing.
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
 * Bootstraps the Express HTTP server, hardened Socket.IO transport, and MVP ConnectionPresenter.
 * Use-case: Serves as the thin composition root starting the basic server connection demo.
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
    * Serves the passive HTML view for the root route.
    * Use-case: Delivers the client page that opens a Socket.IO connection.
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

   const connectionPresenter = new ConnectionPresenter({
      transportPort: createSocketTransportAdapter(socketServer),
      loggerPort: createConsoleLoggerAdapter(),
   })
   connectionPresenter.registerHandlers()

   httpServer.listen(serverConfiguration.port, () => {
      console.info(`Server running on port ${serverConfiguration.port}`)
   })
}

startApplication()
