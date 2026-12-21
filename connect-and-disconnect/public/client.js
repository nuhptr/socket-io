const AUTO_DISCONNECT_DELAY_MS = 5000
const lifecycleStatusElement = document.getElementById("lifecycle-status")
const socketClient = window.io()
let disconnectTimeoutIdentifier = null

/**
 * Renders a lifecycle message safely in the passive DOM view using textContent.
 * Use-case: Displays connect and disconnect state transitions without HTML injection risk.
 *
 * @param {string} statusText - Human-readable lifecycle state message.
 * @returns {void}
 */
function renderLifecycleStatus(statusText) {
   if (lifecycleStatusElement) {
      lifecycleStatusElement.textContent = statusText
   }
}

/**
 * Clears any pending scheduled disconnect timer before creating or replacing one.
 * Use-case: Prevents overlapping timers if the client reconnects multiple times.
 *
 * @returns {void}
 */
function clearScheduledDisconnect() {
   if (disconnectTimeoutIdentifier !== null) {
      window.clearTimeout(disconnectTimeoutIdentifier)
      disconnectTimeoutIdentifier = null
   }
}

/**
 * Triggers a scheduled client disconnect to demonstrate lifecycle cleanup.
 * Use-case: Automatically closes the Socket.IO connection after the demonstration window elapses.
 *
 * @returns {void}
 */
function scheduleDemoDisconnect() {
   clearScheduledDisconnect()
   disconnectTimeoutIdentifier = window.setTimeout(() => {
      disconnectTimeoutIdentifier = null
      socketClient.disconnect()
   }, AUTO_DISCONNECT_DELAY_MS)
}

/**
 * Handles the Socket.IO connect event on the client.
 * Use-case: Updates status display and schedules the automatic disconnect demonstration.
 *
 * @returns {void}
 */
function handleSocketConnect() {
   renderLifecycleStatus(`Connected to server (socket id: ${socketClient.id})`)
   scheduleDemoDisconnect()
}

/**
 * Handles the Socket.IO disconnect event on the client.
 * Use-case: Cancels pending disconnect timers and updates the passive DOM status.
 *
 * @param {string} disconnectReason - Disconnect reason emitted by Socket.IO client.
 * @returns {void}
 */
function handleSocketDisconnect(disconnectReason) {
   clearScheduledDisconnect()
   renderLifecycleStatus(`Disconnected from server (${disconnectReason})`)
}

socketClient.on("connect", handleSocketConnect)
socketClient.on("disconnect", handleSocketDisconnect)
