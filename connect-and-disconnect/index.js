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
import { ConnectionLifecyclePresenter } from "./presenters/connection-lifecycle.presenter.js"

/**
 * Bootstraps the Express HTTP server, hardened Socket.IO transport, and ConnectionLifecyclePresenter.
 * Use-case: Acts as the thin composition root for the connect-and-disconnect learning module.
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

if (import.meta.main) {
   startApplication()
}
