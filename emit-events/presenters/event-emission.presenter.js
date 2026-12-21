const DEFAULT_WELCOME_MESSAGE = "Welcome to the server!"

/**
 * Orchestrates server-to-client welcome event emission in the MVP presenter layer.
 * Use-case: Emits custom events to newly connected clients while keeping presentation decoupled from Socket.IO internals.
 */
export class EventEmissionPresenter {
   /**
    * Creates an EventEmissionPresenter with injected transport, logger, and welcome message policy.
    * Use-case: Supports open/closed greeting customization and full dependency inversion for testing.
    *
    * @param {object} dependencies - Injected presenter ports and options.
    * @param {{ onConnection: (handler: (clientSocket: { socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void, onEvent: (eventName: string, handler: (reason?: string) => void) => void }) => void) => void }} dependencies.transportPort - Transport port for connection subscriptions.
    * @param {{ logInformation: (messageText: string, metadata?: Record<string, unknown>) => void }} dependencies.loggerPort - Structured logger port.
    * @param {string} [dependencies.welcomeMessage="Welcome to the server!"] - Greeting message emitted upon connection.
    */
   constructor({ transportPort, loggerPort, welcomeMessage = DEFAULT_WELCOME_MESSAGE }) {
      if (!transportPort || typeof transportPort.onConnection !== "function") {
         throw new TypeError("transportPort with an onConnection method is required")
      }
      if (!loggerPort || typeof loggerPort.logInformation !== "function") {
         throw new TypeError("loggerPort with a logInformation method is required")
      }
      if (typeof welcomeMessage !== "string" || welcomeMessage.trim() === "") {
         throw new TypeError("welcomeMessage must be a non-empty string")
      }

      this.transportPort = transportPort
      this.loggerPort = loggerPort
      this.welcomeMessage = welcomeMessage
   }

   /**
    * Subscribes to client connections and wires welcome emission plus disconnect logging.
    * Use-case: Initializes event emission handlers when the Socket.IO server starts listening.
    *
    * @returns {void}
    */
   registerHandlers() {
      this.transportPort.onConnection((clientSocket) => {
         this.handleClientConnected(clientSocket)
      })
   }

   /**
    * Handles a newly connected client by logging its safe identifier, emitting a greeting, and listening for disconnect.
    * Use-case: Demonstrates direct server-to-client custom event delivery on connection.
    *
    * @param {{ socketIdentifier: string, emitEvent: (eventName: string, payload: unknown) => void, onEvent: (eventName: string, handler: (reason?: string) => void) => void }} clientSocket - Connected client socket abstraction.
    * @returns {void}
    */
   handleClientConnected(clientSocket) {
      this.loggerPort.logInformation("User connected to server", {
         socketIdentifier: clientSocket.socketIdentifier,
      })

      clientSocket.emitEvent("message", this.welcomeMessage)

      clientSocket.onEvent("disconnect", (disconnectReason) => {
         this.handleClientDisconnected(clientSocket.socketIdentifier, disconnectReason)
      })
   }

   /**
    * Logs client disconnection with safe socket identifier metadata.
    * Use-case: Provides clean disconnect audit logs without exposing raw socket state.
    *
    * @param {string} socketIdentifier - Unique identifier of the disconnected socket.
    * @param {string} [disconnectReason] - Reason supplied by the underlying transport.
    * @returns {void}
    */
   handleClientDisconnected(socketIdentifier, disconnectReason) {
      this.loggerPort.logInformation("User disconnected from server", {
         socketIdentifier,
         disconnectReason: disconnectReason ?? "unknown",
      })
   }
}
