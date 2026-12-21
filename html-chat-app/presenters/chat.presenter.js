import { processIncomingChatMessage } from "./chat-message-policy.js"
import { assertChatPresenterDependencies } from "./chat-presenter-dependencies.js"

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
    */
   constructor(dependencies) {
      assertChatPresenterDependencies(dependencies)
      this.transportPort = dependencies.transportPort
      this.loggerPort = dependencies.loggerPort
      this.messageValidator = dependencies.messageValidator
      this.rateLimiter = dependencies.rateLimiter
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
    * Delegates incoming chat payloads through rate limiting, validation, and broadcast policies.
    * Use-case: Ensures only compliant messages from non-throttled sockets reach connected clients.
    *
    * @param {{ socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void }} clientSocket - Emitting client socket abstraction.
    * @param {unknown} rawPayload - Untrusted message payload from the client.
    * @returns {void}
    */
   handleIncomingChatMessage(clientSocket, rawPayload) {
      processIncomingChatMessage({
         clientSocket,
         rawPayload,
         transportPort: this.transportPort,
         loggerPort: this.loggerPort,
         messageValidator: this.messageValidator,
         rateLimiter: this.rateLimiter,
      })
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
