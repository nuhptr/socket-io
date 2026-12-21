import { ChatMessageValidator } from "../../models/chat-message.model.js"
import { SlidingWindowRateLimiter } from "../../models/sliding-window-rate-limiter.model.js"
import { ChatSocketPresenter } from "../../presenters/chat-socket.presenter.js"

/**
 * Creates injected mock ports and domain models for ChatSocketPresenter unit tests.
 *
 * Use-case: Isolates presenter unit tests from Express, Socket.IO, and console I/O.
 *
 * @param {{ maximumEvents?: number, maxMessageLength?: number }} [options={}] - Fixture options.
 * @returns {{
 *   presenter: ChatSocketPresenter,
 *   broadcastMessages: string[],
 *   infoLogs: Array<{ message: string, metadata: Record<string, unknown> }>,
 *   warningLogs: Array<{ message: string, metadata: Record<string, unknown> }>,
 *   rateLimiter: SlidingWindowRateLimiter,
 * }} Test fixture bundle containing the presenter and spy collections.
 */
export function createPresenterTestHarness(options = {}) {
   const { maximumEvents = 20, maxMessageLength = 500 } = options
   const broadcastMessages = []
   const infoLogs = []
   const warningLogs = []

   const broadcastPort = {
      /**
       * Captures broadcast messages in memory for test assertion.
       *
       * Use-case: Substitutes for Socket.IO broadcasting inside isolated unit tests.
       *
       * @param {string} sanitizedMessage - Validated message broadcast by the presenter.
       * @returns {void}
       */
      broadcastMessage(sanitizedMessage) {
         broadcastMessages.push(sanitizedMessage)
      },
   }

   const loggerPort = {
      /**
       * Captures informational log entries for assertion.
       *
       * Use-case: Verifies safe identifier-only connection and broadcast logs.
       *
       * @param {string} logMessage - Log message.
       * @param {Record<string, unknown>} [metadata={}] - Log metadata.
       * @returns {void}
       */
      info(logMessage, metadata = {}) {
         infoLogs.push({ message: logMessage, metadata })
      },
      /**
       * Captures warning log entries for assertion.
       *
       * Use-case: Verifies rejection logging on rate-limit or validation failures.
       *
       * @param {string} logMessage - Warning message.
       * @param {Record<string, unknown>} [metadata={}] - Warning metadata.
       * @returns {void}
       */
      warn(logMessage, metadata = {}) {
         warningLogs.push({ message: logMessage, metadata })
      },
   }

   const messageValidator = new ChatMessageValidator({ maxMessageLength })
   let currentTimestamp = 1000
   const rateLimiter = new SlidingWindowRateLimiter({
      maximumEvents,
      windowMilliseconds: 10000,
      timestampProvider: () => currentTimestamp,
   })

   const presenter = new ChatSocketPresenter({
      broadcastPort,
      loggerPort,
      messageValidator,
      rateLimiter,
   })

   return { presenter, broadcastMessages, infoLogs, warningLogs, rateLimiter }
}
