/**
 * Coordinates incoming Socket.IO client connections in the MVP presenter layer.
 * Use-case: Decouples connection handling and safe identifier logging from Express and Socket.IO internals.
 */
export class ConnectionPresenter {
   /**
    * Creates a ConnectionPresenter with injected transport and logger abstractions.
    * Use-case: Enforces dependency inversion so presenter behavior can be unit-tested with mock ports.
    *
    * @param {object} dependencies - Injected presenter ports.
    * @param {{ onConnection: (handler: (clientSocket: { socketIdentifier: string }) => void) => void }} dependencies.transportPort - Transport port for connection subscriptions.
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
    * Registers the transport connection listener to record newly connected socket identifiers.
    * Use-case: Logs only the safe socket identifier on connection instead of dumping raw socket objects containing headers or cookies.
    *
    * @returns {void}
    */
   registerHandlers() {
      this.transportPort.onConnection((clientSocket) => {
         this.handleClientConnected(clientSocket)
      })
   }

   /**
    * Handles a newly connected client socket by logging only its safe identifier.
    * Use-case: Ensures sensitive handshake metadata never reaches server logs.
    *
    * @param {{ socketIdentifier: string }} clientSocket - Connected client socket abstraction.
    * @returns {void}
    */
   handleClientConnected(clientSocket) {
      this.loggerPort.logInformation("Client connected to server", {
         socketIdentifier: clientSocket.socketIdentifier,
      })
   }
}
