/**
 * Creates an in-memory client socket test double implementing the presenter socket port.
 *
 * Use-case: Simulates `"message"` and `"disconnect"` events and captures private
 * `"error_message"` emissions without opening real network connections.
 *
 * @param {string} socketIdentifier - Unique identifier assigned to the mock socket.
 * @returns {{
 *   socketPort: Record<string, unknown>,
 *   emittedErrors: Array<{ reason: string }>,
 *   triggerMessage: (rawMessagePayload: unknown) => void,
 *   triggerDisconnect: () => void,
 * }} Mock socket harness for presenter unit tests.
 */
export function createMockClientSocket(socketIdentifier) {
   let registeredMessageHandler = null
   let registeredDisconnectHandler = null
   const emittedErrors = []

   const socketPort = {
      identifier: socketIdentifier,
      /**
       * Stores the presenter message callback for later test invocation.
       *
       * Use-case: Connects simulated incoming `"message"` events to the presenter.
       *
       * @param {(rawMessagePayload: unknown) => void} messageHandler - Presenter callback.
       * @returns {void}
       */
      onMessage(messageHandler) {
         registeredMessageHandler = messageHandler
      },
      /**
       * Stores the presenter disconnect callback for later test invocation.
       *
       * Use-case: Connects simulated client disconnection events to the presenter.
       *
       * @param {() => void} disconnectHandler - Presenter callback.
       * @returns {void}
       */
      onDisconnect(disconnectHandler) {
         registeredDisconnectHandler = disconnectHandler
      },
      /**
       * Records private error payloads emitted back to the sender socket.
       *
       * Use-case: Enables unit tests to assert private rejection notifications.
       *
       * @param {{ reason: string }} errorPayload - Rejection reason payload.
       * @returns {void}
       */
      emitError(errorPayload) {
         emittedErrors.push(errorPayload)
      },
   }

   return {
      socketPort,
      emittedErrors,
      triggerMessage: (rawMessagePayload) => registeredMessageHandler(rawMessagePayload),
      triggerDisconnect: () => registeredDisconnectHandler(),
   }
}
