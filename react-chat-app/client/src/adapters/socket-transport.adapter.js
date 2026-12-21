import { io as createSocketClient } from "socket.io-client"
import {
   subscribeToSocketConnectionChange,
   subscribeToSocketMessages,
   subscribeToSocketServerErrors,
} from "./socket-subscriptions.js"

/**
 * Wraps `socket.io-client` behind a narrow transport abstraction for the MVP presenter.
 * Isolates real-time transport mechanics from presentation logic in accordance with DIP.
 *
 * @param {{ serverAddress: string, socketFactory?: typeof createSocketClient }} options Adapter options.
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
       * Subscribes to incoming chat messages and returns an unsubscribe handler.
       *
       * @param {(incomingMessage: unknown) => void} messageListener Callback for incoming messages.
       * @returns {() => void} Cleanup function that detaches the registered listener.
       */
      subscribeToMessages(messageListener) {
         return subscribeToSocketMessages(socketInstance, messageListener)
      },

      /**
       * Subscribes to Socket.IO connection lifecycle events and maps them to view statuses.
       *
       * @param {(connectionStatus: string) => void} connectionListener Callback for connection updates.
       * @returns {() => void} Cleanup function that detaches all connection lifecycle listeners.
       */
      subscribeToConnectionChange(connectionListener) {
         return subscribeToSocketConnectionChange(socketInstance, connectionListener)
      },

      /**
       * Subscribes to application-level `"error_message"` events emitted by the chat server.
       *
       * @param {(errorReason: string) => void} errorListener Callback receiving normalized errors.
       * @returns {() => void} Cleanup function that detaches the server error listener.
       */
      subscribeToServerErrors(errorListener) {
         return subscribeToSocketServerErrors(socketInstance, errorListener)
      },
   }
}
