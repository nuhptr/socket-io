/**
 * Orchestrates real-time chat connections, validation, rate limiting, and message broadcasting.
 * Use-case: Keeps chat business rules decoupled from Express and Socket.IO concrete implementations.
 */
export class ChatPresenter {
   /**
    * Creates a ChatPresenter with injected transport, logger, message validator, and rate limiter ports.
    * Use-case: Applies dependency inversion and open/closed policy composition for chat message handling.
    *
    * @param {object} dependencies - Injected presenter ports and domain policies.
    * @param {{ onConnection: (handler: (clientSocket: { socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void, onEvent: (eventName: string, handler: (payload?: unknown) => void) => void }) => void) => void, broadcastEvent: (eventName: string, payload: unknown) => void }} dependencies.transportPort - Transport port supporting connections and global broadcasts.
    * @param {{ logInformation: (messageText: string, metadata?: Record<string, unknown>) => void, logWarning: (messageText: string, metadata?: Record<string, unknown>) => void }} dependencies.loggerPort - Structured logger port.
    * @param {{ validateMessage: (rawPayload: unknown) => { isValid: boolean, sanitizedMessage?: string, rejectionReason?: string } }} dependencies.messageValidator - Message validation policy.
    * @param {{ consumeEvent: (socketIdentifier: string) => { isAllowed: boolean, remainingEvents: number }, clearClient: (socketIdentifier: string) => void }} dependencies.rateLimiter - Per-socket rate-limit policy.
    */
   constructor({ transportPort, loggerPort, messageValidator, rateLimiter }) {
      if (
         !transportPort ||
         typeof transportPort.onConnection !== "function" ||
         typeof transportPort.broadcastEvent !== "function"
      ) {
         throw new TypeError(
            "transportPort with onConnection and broadcastEvent methods is required",
         )
      }
      if (
         !loggerPort ||
         typeof loggerPort.logInformation !== "function" ||
         typeof loggerPort.logWarning !== "function"
      ) {
         throw new TypeError("loggerPort with logInformation and logWarning methods is required")
      }
      if (!messageValidator || typeof messageValidator.validateMessage !== "function") {
         throw new TypeError("messageValidator with a validateMessage method is required")
      }
      if (
         !rateLimiter ||
         typeof rateLimiter.consumeEvent !== "function" ||
         typeof rateLimiter.clearClient !== "function"
      ) {
         throw new TypeError("rateLimiter with consumeEvent and clearClient methods is required")
      }

      this.transportPort = transportPort
      this.loggerPort = loggerPort
      this.messageValidator = messageValidator
      this.rateLimiter = rateLimiter
   }

   /**
    * Subscribes to incoming connections and attaches chat and lifecycle handlers per client socket.
    * Use-case: Initializes real-time chat orchestration when the server starts listening.
    *
    * @returns {void}
    */
   registerHandlers() {
      this.transportPort.onConnection((clientSocket) => {
         this.handleClientConnected(clientSocket)
      })
   }

   /**
    * Registers chat message and disconnect listeners for a newly connected client socket.
    * Use-case: Connects an individual participant into the rate-limited and validated chat flow.
    *
    * @param {{ socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void, onEvent: (eventName: string, handler: (payload?: unknown) => void) => void }} clientSocket - Connected client socket abstraction.
    * @returns {void}
    */
   handleClientConnected(clientSocket) {
      this.loggerPort.logInformation("User connected to chat", {
         socketIdentifier: clientSocket.socketIdentifier,
      })

      clientSocket.onEvent("chat message", (rawPayload) => {
         this.handleIncomingChatMessage(clientSocket, rawPayload)
      })

      clientSocket.onEvent("disconnect", (disconnectReason) => {
         this.handleClientDisconnected(clientSocket.socketIdentifier, disconnectReason)
      })
   }

   /**
    * Enforces rate limits and message validation before broadcasting a chat message to all clients.
    * Use-case: Prevents spam flooding and invalid payloads from propagating across connected chat views.
    *
    * @param {{ socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void }} clientSocket - Emitting client socket abstraction.
    * @param {unknown} rawPayload - Untrusted message payload from the client.
    * @returns {void}
    */
   handleIncomingChatMessage(clientSocket, rawPayload) {
      const rateLimitResult = this.rateLimiter.consumeEvent(clientSocket.socketIdentifier)
      if (!rateLimitResult.isAllowed) {
         this.loggerPort.logWarning("Chat message rejected due to rate limit", {
            socketIdentifier: clientSocket.socketIdentifier,
         })
         clientSocket.emitEvent(
            "chat error",
            "Rate limit exceeded. Please wait before sending more messages.",
         )
         return
      }

      const validationResult = this.messageValidator.validateMessage(rawPayload)
      if (!validationResult.isValid) {
         this.loggerPort.logWarning("Chat message rejected due to validation failure", {
            socketIdentifier: clientSocket.socketIdentifier,
            rejectionReason: validationResult.rejectionReason,
         })
         clientSocket.emitEvent("chat error", validationResult.rejectionReason)
         return
      }

      this.transportPort.broadcastEvent("chat message", validationResult.sanitizedMessage)
   }

   /**
    * Cleans up rate-limit state and logs disconnection when a chat client leaves.
    * Use-case: Releases per-socket memory and records safe lifecycle telemetry on disconnect.
    *
    * @param {string} socketIdentifier - Unique identifier of the disconnected socket.
    * @param {unknown} [disconnectReason] - Reason supplied by the underlying transport.
    * @returns {void}
    */
   handleClientDisconnected(socketIdentifier, disconnectReason) {
      this.rateLimiter.clearClient(socketIdentifier)
      this.loggerPort.logInformation("User disconnected from chat", {
         socketIdentifier,
         disconnectReason: disconnectReason ?? "unknown",
      })
   }
}
