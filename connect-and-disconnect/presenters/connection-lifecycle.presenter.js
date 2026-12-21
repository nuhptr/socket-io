/**
 * Orchestrates client connection and disconnection lifecycle events in the MVP presenter layer.
 * Use-case: Tracks socket lifecycle transitions without coupling business logic to Express or Socket.IO APIs.
 */
export class ConnectionLifecyclePresenter {
   /**
    * Creates a ConnectionLifecyclePresenter with injected transport and logger abstractions.
    * Use-case: Applies dependency inversion so lifecycle handlers can be verified in isolation.
    *
    * @param {object} dependencies - Injected presenter ports.
    * @param {{ onConnection: (handler: (clientSocket: { socketIdentifier: string, onEvent: (eventName: string, handler: (reason?: string) => void) => void }) => void) => void }} dependencies.transportPort - Transport port for connection subscriptions.
    * @param {{ logInformation: (messageText: string, metadata?: Record<string, unknown>) => void }} dependencies.loggerPort - Structured logger port.
    */
   constructor({ transportPort, loggerPort }) {
      if (!transportPort || typeof transportPort.onConnection !== "function") {
         throw new TypeError("transportPort with an onConnection method is required")
      }
      if (!loggerPort || typeof loggerPort.logInformation !== "function") {
         throw new TypeError("loggerPort with a logInformation method is required")
      }

      this.transportPort = transportPort
      this.loggerPort = loggerPort
   }

   /**
    * Subscribes to incoming connections and wires lifecycle event handlers for each socket.
    * Use-case: Registers connect and disconnect tracking when the server starts accepting clients.
    *
    * @returns {void}
    */
   registerHandlers() {
      this.transportPort.onConnection((clientSocket) => {
         this.handleClientConnected(clientSocket)
      })
   }

   /**
    * Logs a newly connected socket identifier and registers its disconnect listener.
    * Use-case: Records the start and end of a client session using safe identifiers only.
    *
    * @param {{ socketIdentifier: string, onEvent: (eventName: string, handler: (reason?: string) => void) => void }} clientSocket - Connected client socket abstraction.
    * @returns {void}
    */
   handleClientConnected(clientSocket) {
      this.loggerPort.logInformation("User connected to server", {
         socketIdentifier: clientSocket.socketIdentifier,
      })

      clientSocket.onEvent("disconnect", (disconnectReason) => {
         this.handleClientDisconnected(clientSocket.socketIdentifier, disconnectReason)
      })
   }

   /**
    * Logs a client disconnection event with its safe identifier and disconnect reason.
    * Use-case: Provides observable disconnect diagnostics without inspecting sensitive socket internals.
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
