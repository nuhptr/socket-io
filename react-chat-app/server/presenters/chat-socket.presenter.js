import {
   assertClientSocketPort,
   assertPresenterDependencies,
   emitMessageRejection,
} from "./chat-socket-ports.js"

/**
 * Coordinates real-time chat socket lifecycle, rate limiting, validation, and broadcasting.
 * Use-case: Mediates socket events and domain models decoupled from Express and Socket.IO.
 */
export class ChatSocketPresenter {
   /**
    * Constructs a ChatSocketPresenter with injected infrastructure and domain ports.
    * Use-case: Binds narrow, testable abstractions via Dependency Inversion.
    * @param {Record<string, unknown>} dependencies - Injected ports and domain services.
    */
   constructor(dependencies) {
      assertPresenterDependencies(dependencies)
      const { broadcastPort, loggerPort, messageValidator, rateLimiter } = dependencies
      this.broadcastPort = broadcastPort
      this.loggerPort = loggerPort
      this.messageValidator = messageValidator
      this.rateLimiter = rateLimiter
   }

   /**
    * Registers message and disconnect event handlers for a newly connected client socket.
    * Use-case: Subscribes socket lifecycle handlers and logs a safe socket identifier.
    * @param {Record<string, unknown>} clientSocket - Narrow client socket adapter port.
    * @returns {void}
    */
   handleConnection(clientSocket) {
      assertClientSocketPort(clientSocket)
      this.loggerPort.info("Client connected", { socketIdentifier: clientSocket.identifier })

      clientSocket.onMessage((rawMessagePayload) =>
         this.handleMessage(clientSocket, rawMessagePayload),
      )
      clientSocket.onDisconnect(() => this.handleDisconnect(clientSocket))
   }

   /**
    * Processes an incoming chat message through rate limiting, validation, and broadcast.
    * Use-case: Broadcasts valid messages and sends private errors only to offending senders.
    * @param {Record<string, unknown>} clientSocket - Sender socket port.
    * @param {unknown} rawMessagePayload - Untrusted payload received on `"message"`.
    * @returns {void}
    */
   handleMessage(clientSocket, rawMessagePayload) {
      if (!this.rateLimiter.isAllowed(clientSocket.identifier)) {
         const rateLimitReason = "Rate limit exceeded. Please wait before sending more messages."
         emitMessageRejection(
            clientSocket,
            this.loggerPort,
            "Message rejected due to rate limit",
            rateLimitReason,
         )
         return
      }

      const validationResult = this.messageValidator.validate(rawMessagePayload)
      if (!validationResult.valid) {
         const validationReason = validationResult.rejectionReason ?? "Invalid message payload."
         emitMessageRejection(
            clientSocket,
            this.loggerPort,
            "Message rejected due to validation failure",
            validationReason,
            { reason: validationReason },
         )
         return
      }

      this.broadcastPort.broadcastMessage(validationResult.sanitizedMessage)
      this.loggerPort.info("Message broadcast", {
         socketIdentifier: clientSocket.identifier,
         messageLength: validationResult.sanitizedMessage.length,
      })
   }

   /**
    * Cleans up per-socket rate-limiter state and logs disconnection safely.
    * Use-case: Releases memory allocated to a disconnected client's rate-limit window.
    * @param {{ identifier: string }} clientSocket - Disconnected client socket descriptor.
    * @returns {void}
    */
   handleDisconnect(clientSocket) {
      this.rateLimiter.clear(clientSocket.identifier)
      this.loggerPort.info("Client disconnected", { socketIdentifier: clientSocket.identifier })
   }
}
