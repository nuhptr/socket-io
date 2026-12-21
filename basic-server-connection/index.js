import express from "express"
import http from "node:http"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { Server } from "socket.io"
import {
   createConsoleLoggerAdapter,
   createSecurityHeadersMiddleware,
   createSocketTransportAdapter,
} from "./adapters/express-socket-server.adapter.js"
import { createServerConfiguration } from "./models/server-configuration.model.js"
import { ConnectionPresenter } from "./presenters/connection.presenter.js"

/**
 * Bootstraps the Express HTTP server, hardened Socket.IO transport, and MVP ConnectionPresenter.
 * Use-case: Serves as the thin composition root starting the basic server connection demo.
 *
 * @returns {void}
 */
export function startApplication() {
   const serverConfiguration = createServerConfiguration(process.env)
   const moduleDirectoryPath = dirname(fileURLToPath(import.meta.url))
   const expressApplication = express()
   const httpServer = http.createServer(expressApplication)

   expressApplication.disable("x-powered-by")
   expressApplication.use(createSecurityHeadersMiddleware(serverConfiguration.allowedClientOrigin))
   expressApplication.use(express.static(join(moduleDirectoryPath, "public")))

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

if (import.meta.main) {
   startApplication()
}
