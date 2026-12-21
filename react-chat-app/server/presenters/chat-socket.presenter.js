/**
 * Validates that a required dependency object exposes all expected method signatures.
 *
 * Use-case: Enforces Dependency Inversion and Interface Segregation boundaries at runtime
 * when constructing the presenter with injected ports.
 *
 * @param {unknown} portInstance - Candidate dependency instance.
 * @param {string} portName - Human-readable port name for error reporting.
 * @param {string[]} requiredMethods - Method names that must exist as functions on the port.
 * @returns {void}
 */
function assertPortContract(portInstance, portName, requiredMethods) {
   if (!portInstance || typeof portInstance !== "object") {
      throw new TypeError(`Missing required ${portName} dependency.`)
   }

   for (const methodName of requiredMethods) {
      if (typeof portInstance[methodName] !== "function") {
         throw new TypeError(`Invalid ${portName}: missing required method '${methodName}'.`)
      }
   }
}

/**
 * Coordinates real-time chat socket lifecycle, rate limiting, validation, and broadcasting.
 *
 * Use-case: Acts as the MVP Presenter mediating between client socket events and domain
 * models while remaining completely decoupled from Express and Socket.IO concrete servers.
 */
export class ChatSocketPresenter {
   /**
    * Constructs a ChatSocketPresenter with injected infrastructure and domain ports.
    *
    * Use-case: Binds narrow, testable abstractions for broadcasting, logging, message
    * validation, and rate limiting via Dependency Inversion.
    *
    * @param {{
    *   broadcastPort: { broadcastMessage: (sanitizedMessage: string) => void },
    *   loggerPort: {
    *     info: (message: string, metadata?: Record<string, unknown>) => void,
    *     warn: (message: string, metadata?: Record<string, unknown>) => void,
    *   },
    *   messageValidator: {
    *     validate: (rawMessagePayload: unknown) => {
    *       valid: boolean,
    *       sanitizedMessage: string,
    *       rejectionReason: string | null,
    *     },
    *   },
    *   rateLimiter: {
    *     isAllowed: (socketIdentifier: string, currentTimestamp?: number) => boolean,
    *     clear: (socketIdentifier: string) => void,
    *   },
    * }} dependencies - Injected ports and domain services.
    */
   constructor(dependencies) {
      if (!dependencies || typeof dependencies !== "object") {
         throw new TypeError("ChatSocketPresenter requires a dependencies object.")
      }

      const { broadcastPort, loggerPort, messageValidator, rateLimiter } = dependencies

      assertPortContract(broadcastPort, "broadcastPort", ["broadcastMessage"])
      assertPortContract(loggerPort, "loggerPort", ["info", "warn"])
      assertPortContract(messageValidator, "messageValidator", ["validate"])
      assertPortContract(rateLimiter, "rateLimiter", ["isAllowed", "clear"])

      this.broadcastPort = broadcastPort
      this.loggerPort = loggerPort
      this.messageValidator = messageValidator
      this.rateLimiter = rateLimiter
   }

   /**
    * Registers message and disconnect event handlers for a newly connected client socket.
    *
    * Use-case: Called whenever the transport layer accepts a new socket connection, wiring
    * lifecycle events to presenter handlers and logging a safe connection identifier.
    *
    * @param {{
    *   identifier: string,
    *   onMessage: (handler: (rawMessagePayload: unknown) => void) => void,
    *   onDisconnect: (handler: () => void) => void,
    *   emitError: (errorPayload: { reason: string }) => void,
    * }} clientSocket - Narrow client socket adapter exposing only required socket operations.
    * @returns {void}
    */
   handleConnection(clientSocket) {
      assertPortContract(clientSocket, "clientSocket", ["onMessage", "onDisconnect", "emitError"])

      if (
         typeof clientSocket.identifier !== "string" ||
         clientSocket.identifier.trim().length === 0
      ) {
         throw new TypeError("Invalid clientSocket: expected a non-empty string identifier.")
      }

      this.loggerPort.info("Client connected", { socketIdentifier: clientSocket.identifier })

      clientSocket.onMessage((rawMessagePayload) => {
         this.handleMessage(clientSocket, rawMessagePayload)
      })

      clientSocket.onDisconnect(() => {
         this.handleDisconnect(clientSocket)
      })
   }

   /**
    * Processes an incoming chat message through rate limiting, validation, and broadcast.
    *
    * Use-case: Ensures only rate-compliant, valid, trimmed messages are broadcast to all
    * clients while sending private `"error_message"` feedback solely to offending senders.
    *
    * @param {{
    *   identifier: string,
    *   emitError: (errorPayload: { reason: string }) => void,
    * }} clientSocket - Sender socket port used for identification and error feedback.
    * @param {unknown} rawMessagePayload - Untrusted payload received on the `"message"` event.
    * @returns {void}
    */
   handleMessage(clientSocket, rawMessagePayload) {
      if (!this.rateLimiter.isAllowed(clientSocket.identifier)) {
         const rateLimitReason = "Rate limit exceeded. Please wait before sending more messages."
         this.loggerPort.warn("Message rejected due to rate limit", {
            socketIdentifier: clientSocket.identifier,
         })
         clientSocket.emitError({ reason: rateLimitReason })
         return
      }

      const validationResult = this.messageValidator.validate(rawMessagePayload)
      if (!validationResult.valid) {
         const validationReason = validationResult.rejectionReason ?? "Invalid message payload."
         this.loggerPort.warn("Message rejected due to validation failure", {
            socketIdentifier: clientSocket.identifier,
            reason: validationReason,
         })
         clientSocket.emitError({ reason: validationReason })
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
    *
    * Use-case: Invoked when a client disconnects so memory allocated to that socket's
    * rate-limit window is released promptly.
    *
    * @param {{ identifier: string }} clientSocket - Disconnected client socket descriptor.
    * @returns {void}
    */
   handleDisconnect(clientSocket) {
      this.rateLimiter.clear(clientSocket.identifier)
      this.loggerPort.info("Client disconnected", { socketIdentifier: clientSocket.identifier })
   }
}
