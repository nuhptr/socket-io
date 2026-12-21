import { extractServerErrorMessage } from "./socket-error.js"

/**
 * Attaches a listener for incoming `"message"` events on a Socket.IO client instance.
 *
 * @param {import("socket.io-client").Socket} socketInstance Active Socket.IO client instance.
 * @param {(incomingMessage: unknown) => void} messageListener Message callback.
 * @returns {() => void} Cleanup function that detaches the registered listener.
 */
export function subscribeToSocketMessages(socketInstance, messageListener) {
   socketInstance.on("message", messageListener)

   return () => {
      socketInstance.off("message", messageListener)
   }
}

/**
 * Attaches Socket.IO connection lifecycle listeners and maps events to view statuses.
 *
 * @param {import("socket.io-client").Socket} socketInstance Active Socket.IO client instance.
 * @param {(connectionStatus: string) => void} connectionListener Status callback.
 * @returns {() => void} Cleanup function that detaches all lifecycle listeners.
 */
export function subscribeToSocketConnectionChange(socketInstance, connectionListener) {
   /** Updates view status when socket connects. */
   const handleConnect = () => connectionListener("connected")
   /** Updates view status when socket disconnects. */
   const handleDisconnect = () => connectionListener("disconnected")
   /** Updates view status when transport connection fails. */
   const handleConnectError = () => connectionListener("error")

   socketInstance.on("connect", handleConnect)
   socketInstance.on("disconnect", handleDisconnect)
   socketInstance.on("connect_error", handleConnectError)

   return () => {
      socketInstance.off("connect", handleConnect)
      socketInstance.off("disconnect", handleDisconnect)
      socketInstance.off("connect_error", handleConnectError)
   }
}

/**
 * Attaches a listener for application-level `"error_message"` events from the server.
 *
 * @param {import("socket.io-client").Socket} socketInstance Active Socket.IO client instance.
 * @param {(errorReason: string) => void} errorListener Callback receiving normalized errors.
 * @returns {() => void} Cleanup function that detaches the error listener.
 */
export function subscribeToSocketServerErrors(socketInstance, errorListener) {
   /** Normalizes incoming server error payloads before forwarding to the presenter. */
   const handleServerError = (serverErrorPayload) => {
      errorListener(extractServerErrorMessage(serverErrorPayload))
   }

   socketInstance.on("error_message", handleServerError)

   return () => {
      socketInstance.off("error_message", handleServerError)
   }
}
