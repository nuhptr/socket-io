import express from "express"
import http from "node:http"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { Server } from "socket.io"
import {
   createConsoleLoggerAdapter,
   createSecurityHeadersMiddleware,
   createSocketTransportAdapter,
} from "./adapters/chat-server.adapter.js"
import { ChatMessageValidator } from "./models/chat-message.model.js"
import { createServerConfiguration } from "./models/server-configuration.model.js"
import { SlidingWindowRateLimiter } from "./models/sliding-window-rate-limiter.model.js"
import { ChatPresenter } from "./presenters/chat.presenter.js"

/**
 * Bootstraps Express static serving, hardened Socket.IO transport, domain policies, and ChatPresenter.
 * Use-case: Serves as the thin composition root for the html-chat-app module.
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

   const socketServer = new Server(httpServer, {
      maxHttpBufferSize: serverConfiguration.maxHttpBufferSize,
      cors: {
         origin: serverConfiguration.allowedClientOrigin,
         methods: ["GET", "POST"],
      },
   })

   const chatPresenter = new ChatPresenter({
      transportPort: createSocketTransportAdapter(socketServer),
      loggerPort: createConsoleLoggerAdapter(),
      messageValidator: new ChatMessageValidator({
         maximumLength: serverConfiguration.maxMessageLength,
      }),
      rateLimiter: new SlidingWindowRateLimiter({
         maximumEvents: serverConfiguration.rateLimitMaxEvents,
         windowMilliseconds: serverConfiguration.rateLimitWindowMs,
      }),
   })
   chatPresenter.registerHandlers()

   httpServer.listen(serverConfiguration.port, () => {
      console.info(`Server listening on port ${serverConfiguration.port}`)
   })
}

if (import.meta.main) {
   startApplication()
}
