/**
 * Creates a deterministic in-memory transport double for testing `ChatPresenter` without Socket.IO.
 *
 * @returns {{
 *   transport: object,
 *   emitIncomingMessage: (payload: unknown) => void,
 *   emitConnectionChange: (status: string) => void,
 *   emitServerError: (reason: string) => void,
 *   sentMessages: string[],
 *   metrics: object,
 * }} Mock transport instance and simulation helpers.
 */
export function createMockTransport() {
   const sentMessages = []
   const messageListeners = new Set()
   const connectionListeners = new Set()
   const errorListeners = new Set()
   const metrics = {
      connectCalls: 0,
      disconnectCalls: 0,
      messageSubscriptions: 0,
      connectionSubscriptions: 0,
      errorSubscriptions: 0,
      unsubscribedCount: 0,
   }

   const transport = {
      /** @returns {void} Records transport connection call. */
      connect() {
         metrics.connectCalls += 1
      },
      /** @returns {void} Records transport disconnection call. */
      disconnect() {
         metrics.disconnectCalls += 1
      },
      /** @param {string} messageText Sent message payload. */
      sendMessage(messageText) {
         sentMessages.push(messageText)
      },
      /** @param {(incomingMessage: unknown) => void} messageListener Message callback. */
      subscribeToMessages(messageListener) {
         metrics.messageSubscriptions += 1
         messageListeners.add(messageListener)
         return () => {
            messageListeners.delete(messageListener)
            metrics.unsubscribedCount += 1
         }
      },
      /** @param {(connectionStatus: string) => void} connectionListener Status callback. */
      subscribeToConnectionChange(connectionListener) {
         metrics.connectionSubscriptions += 1
         connectionListeners.add(connectionListener)
         return () => {
            connectionListeners.delete(connectionListener)
            metrics.unsubscribedCount += 1
         }
      },
      /** @param {(errorReason: string) => void} errorListener Error callback. */
      subscribeToServerErrors(errorListener) {
         metrics.errorSubscriptions += 1
         errorListeners.add(errorListener)
         return () => {
            errorListeners.delete(errorListener)
            metrics.unsubscribedCount += 1
         }
      },
   }

   return {
      transport,
      sentMessages,
      metrics,
      /** @param {unknown} payload Simulated incoming message payload. */
      emitIncomingMessage(payload) {
         for (const listener of messageListeners) listener(payload)
      },
      /** @param {string} status Simulated connection lifecycle status. */
      emitConnectionChange(status) {
         for (const listener of connectionListeners) listener(status)
      },
      /** @param {string} reason Simulated server error reason. */
      emitServerError(reason) {
         for (const listener of errorListeners) listener(reason)
      },
   }
}
