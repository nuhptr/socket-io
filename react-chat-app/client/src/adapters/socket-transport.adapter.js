import { io as createSocketClient } from "socket.io-client"

/**
 * Extracts a human-readable error message from a server `"error_message"` payload.
 *
 * @param {unknown} serverErrorPayload Raw error payload sent by the Socket.IO server.
 * @returns {string} Safe error description suitable for display in the view.
 */
function extractServerErrorMessage(serverErrorPayload) {
   if (typeof serverErrorPayload === "string" && serverErrorPayload.trim().length > 0) {
      return serverErrorPayload.trim()
   }

   if (
      typeof serverErrorPayload === "object" &&
      serverErrorPayload !== null &&
      typeof serverErrorPayload.message === "string" &&
      serverErrorPayload.message.trim().length > 0
   ) {
      return serverErrorPayload.message.trim()
   }

   return "Unable to process chat message."
}

/**
 * Wraps `socket.io-client` behind a narrow transport abstraction for the MVP presenter.
 * Isolates real-time transport mechanics from presentation logic in accordance with Dependency Inversion.
 *
 * @param {{ serverAddress: string, socketFactory?: typeof createSocketClient }} options Adapter construction options.
 * @returns {{
 *   connect: () => void,
 *   disconnect: () => void,
 *   sendMessage: (messageText: string) => void,
 *   subscribeToMessages: (messageListener: (incomingMessage: unknown) => void) => () => void,
 *   subscribeToConnectionChange: (connectionListener: (connectionStatus: string) => void) => () => void,
 *   subscribeToServerErrors: (errorListener: (errorReason: string) => void) => () => void,
 * }} Narrow chat transport interface.
 */
export function createSocketTransport({ serverAddress, socketFactory = createSocketClient }) {
   const socketInstance = socketFactory(serverAddress, {
      autoConnect: false,
   })

   return {
      /**
       * Opens the underlying Socket.IO connection to the configured server.
       *
       * @returns {void}
       */
      connect() {
         socketInstance.connect()
      },

      /**
       * Closes the underlying Socket.IO connection during presenter teardown.
       *
       * @returns {void}
       */
      disconnect() {
         socketInstance.disconnect()
      },

      /**
       * Emits a validated chat message to the server on the `"message"` channel.
       *
       * @param {string} messageText Sanitized chat message ready for transmission.
       * @returns {void}
       */
      sendMessage(messageText) {
         socketInstance.emit("message", messageText)
      },

      /**
       * Subscribes to incoming chat messages from the server and returns an unsubscribe handler.
       *
       * @param {(incomingMessage: unknown) => void} messageListener Callback invoked for each incoming message.
       * @returns {() => void} Cleanup function that detaches the registered listener.
       */
      subscribeToMessages(messageListener) {
         socketInstance.on("message", messageListener)

         return () => {
            socketInstance.off("message", messageListener)
         }
      },

      /**
       * Subscribes to Socket.IO connection lifecycle events and maps them to view connection states.
       *
       * @param {(connectionStatus: string) => void} connectionListener Callback invoked with `"connected"`, `"disconnected"`, or `"error"`.
       * @returns {() => void} Cleanup function that detaches all connection lifecycle listeners.
       */
      subscribeToConnectionChange(connectionListener) {
         /**
          * Notifies the subscriber when the socket establishes a live connection.
          *
          * @returns {void}
          */
         const handleConnect = () => {
            connectionListener("connected")
         }

         /**
          * Notifies the subscriber when the socket disconnects from the server.
          *
          * @returns {void}
          */
         const handleDisconnect = () => {
            connectionListener("disconnected")
         }

         /**
          * Notifies the subscriber when a transport-level connection error occurs.
          *
          * @returns {void}
          */
         const handleConnectError = () => {
            connectionListener("error")
         }

         socketInstance.on("connect", handleConnect)
         socketInstance.on("disconnect", handleDisconnect)
         socketInstance.on("connect_error", handleConnectError)

         return () => {
            socketInstance.off("connect", handleConnect)
            socketInstance.off("disconnect", handleDisconnect)
            socketInstance.off("connect_error", handleConnectError)
         }
      },

      /**
       * Subscribes to application-level `"error_message"` events emitted by the chat server.
       *
       * @param {(errorReason: string) => void} errorListener Callback invoked with a normalized error message.
       * @returns {() => void} Cleanup function that detaches the server error listener.
       */
      subscribeToServerErrors(errorListener) {
         /**
          * Normalizes incoming server error payloads before forwarding to the presenter.
          *
          * @param {unknown} serverErrorPayload Raw error event payload.
          * @returns {void}
          */
         const handleServerError = (serverErrorPayload) => {
            errorListener(extractServerErrorMessage(serverErrorPayload))
         }

         socketInstance.on("error_message", handleServerError)

         return () => {
            socketInstance.off("error_message", handleServerError)
         }
      },
   }
}
