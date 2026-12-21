const statusElement = document.getElementById("connection-status")
const eventLogList = document.getElementById("event-log")
const socketClient = window.io()

/**
 * Updates the passive connection status element safely via textContent.
 * Use-case: Reflects live transport state without introducing HTML injection vectors.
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
 * Appends a received server event payload to the passive DOM list using textContent.
 * Use-case: Displays custom events emitted by the server safely in the browser.
 *
 * @param {string} serverMessage - Payload emitted on the 'message' channel.
 * @returns {void}
 */
function appendServerMessage(serverMessage) {
   if (!eventLogList) {
      return
   }

   const listItem = document.createElement("li")
   listItem.textContent = String(serverMessage)
   eventLogList.appendChild(listItem)
}

/**
 * Handles the Socket.IO connect event on the client.
 * Use-case: Marks the client view as connected using the safe socket identifier.
 *
 * @returns {void}
 */
function handleSocketConnect() {
   renderConnectionStatus(`Connected to server (socket id: ${socketClient.id})`)
}

/**
 * Handles custom 'message' events sent from the Socket.IO server.
 * Use-case: Renders the welcome message emitted by EventEmissionPresenter.
 *
 * @param {string} serverMessage - Text payload emitted by the server.
 * @returns {void}
 */
function handleServerMessage(serverMessage) {
   appendServerMessage(serverMessage)
}

/**
 * Handles the Socket.IO disconnect event on the client.
 * Use-case: Updates the passive view when the connection closes.
 *
 * @param {string} disconnectReason - Disconnect reason emitted by Socket.IO client.
 * @returns {void}
 */
function handleSocketDisconnect(disconnectReason) {
   renderConnectionStatus(`Disconnected from server (${disconnectReason})`)
}

socketClient.on("connect", handleSocketConnect)
socketClient.on("message", handleServerMessage)
socketClient.on("disconnect", handleSocketDisconnect)
