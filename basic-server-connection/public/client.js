const statusElement = document.getElementById("connection-status")
const socketClient = window.io()

/**
 * Updates the passive DOM status banner safely using textContent.
 * Use-case: Displays the active connection state without exposing HTML injection sinks.
 *
 * @param {string} statusText - Human-readable connection state text.
 * @returns {void}
 */
function renderConnectionStatus(statusText) {
   if (statusElement) {
      statusElement.textContent = statusText
   }
}

/**
 * Handles the Socket.IO connect event on the client.
 * Use-case: Confirms an active connection using only the safe socket identifier.
 *
 * @returns {void}
 */
function handleSocketConnect() {
   renderConnectionStatus(`Connected (socket id: ${socketClient.id})`)
}

/**
 * Handles the Socket.IO disconnect event on the client.
 * Use-case: Updates the passive view when the server connection closes.
 *
 * @returns {void}
 */
function handleSocketDisconnect() {
   renderConnectionStatus("Disconnected from server")
}

socketClient.on("connect", handleSocketConnect)
socketClient.on("disconnect", handleSocketDisconnect)
