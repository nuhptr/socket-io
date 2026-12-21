import { describe, expect, test } from "bun:test"
import { ChatMessageValidator } from "../models/chat-message.model.js"
import { SlidingWindowRateLimiter } from "../models/sliding-window-rate-limiter.model.js"
import { ChatSocketPresenter } from "../presenters/chat-socket.presenter.js"

/**
 * Creates a deterministic in-memory client socket test double implementing the presenter port.
 *
 * Use-case: Simulates connected socket events (`message`, `disconnect`) and captures
 * private `"error_message"` emissions without opening real network sockets.
 *
 * @param {string} socketIdentifier - Unique socket identifier assigned to the mock socket.
 * @returns {{
 *   socketPort: {
 *     identifier: string,
 *     onMessage: (handler: (rawMessagePayload: unknown) => void) => void,
 *     onDisconnect: (handler: () => void) => void,
 *     emitError: (errorPayload: { reason: string }) => void,
 *   },
 *   emittedErrors: Array<{ reason: string }>,
 *   triggerMessage: (rawMessagePayload: unknown) => void,
 *   triggerDisconnect: () => void,
 * }} Mock socket harness for presenter tests.
 */
function createMockClientSocket(socketIdentifier) {
   let registeredMessageHandler = null
   let registeredDisconnectHandler = null
   const emittedErrors = []

   return {
      socketPort: {
         identifier: socketIdentifier,
         /**
          * Stores the message handler registered by the presenter.
          *
          * Use-case: Enables the test harness to simulate incoming client `"message"` events.
          *
          * @param {(rawMessagePayload: unknown) => void} messageHandler - Presenter callback.
          * @returns {void}
          */
         onMessage(messageHandler) {
            registeredMessageHandler = messageHandler
         },
         /**
          * Stores the disconnect handler registered by the presenter.
          *
          * Use-case: Enables the test harness to simulate client socket disconnection.
          *
          * @param {() => void} disconnectHandler - Presenter callback.
          * @returns {void}
          */
         onDisconnect(disconnectHandler) {
            registeredDisconnectHandler = disconnectHandler
         },
         /**
          * Records private error payloads emitted to the sender socket.
          *
          * Use-case: Allows assertions on error reasons sent back to offending clients.
          *
          * @param {{ reason: string }} errorPayload - Rejection reason payload.
          * @returns {void}
          */
         emitError(errorPayload) {
            emittedErrors.push(errorPayload)
         },
      },
      emittedErrors,
      /**
       * Simulates receiving a `"message"` event from the client.
       *
       * Use-case: Exercises presenter message handling inside unit tests.
       *
       * @param {unknown} rawMessagePayload - Payload to pass to the registered handler.
       * @returns {void}
       */
      triggerMessage(rawMessagePayload) {
         registeredMessageHandler(rawMessagePayload)
      },
      /**
       * Simulates a `"disconnect"` event from the client.
       *
       * Use-case: Exercises presenter cleanup behavior inside unit tests.
       *
       * @returns {void}
       */
      triggerDisconnect() {
         registeredDisconnectHandler()
      },
   }
}

/**
 * Creates injected mock ports and domain models for ChatSocketPresenter unit tests.
 *
 * Use-case: Isolates presenter tests from Express, Socket.IO, and console I/O.
 *
 * @param {{ maximumEvents?: number, maxMessageLength?: number }} [options={}] - Test configuration.
 * @returns {{
 *   presenter: ChatSocketPresenter,
 *   broadcastMessages: string[],
 *   infoLogs: Array<{ message: string, metadata: Record<string, unknown> }>,
 *   warningLogs: Array<{ message: string, metadata: Record<string, unknown> }>,
 *   rateLimiter: SlidingWindowRateLimiter,
 * }} Test fixture bundle containing the presenter and spy records.
 */
function createPresenterTestHarness(options = {}) {
   const { maximumEvents = 20, maxMessageLength = 500 } = options
   const broadcastMessages = []
   const infoLogs = []
   const warningLogs = []

   const broadcastPort = {
      /**
       * Captures broadcast messages in memory for assertion.
       *
       * Use-case: Replaces Socket.IO broadcasting during unit tests.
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
       * Captures informational log calls for assertion.
       *
       * Use-case: Verifies safe identifier-only logging in unit tests.
       *
       * @param {string} logMessage - Log message.
       * @param {Record<string, unknown>} metadata - Log metadata.
       * @returns {void}
       */
      info(logMessage, metadata = {}) {
         infoLogs.push({ message: logMessage, metadata })
      },
      /**
       * Captures warning log calls for assertion.
       *
       * Use-case: Verifies warning logs on rate-limit or validation failures.
       *
       * @param {string} logMessage - Warning message.
       * @param {Record<string, unknown>} metadata - Warning metadata.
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

   return {
      presenter,
      broadcastMessages,
      infoLogs,
      warningLogs,
      rateLimiter,
   }
}

describe("ChatSocketPresenter", () => {
   test("validates injected port contracts on construction", () => {
      expect(() => new ChatSocketPresenter(null)).toThrow(
         "ChatSocketPresenter requires a dependencies object.",
      )
      expect(() => new ChatSocketPresenter({})).toThrow(
         "Missing required broadcastPort dependency.",
      )
   })

   test("logs safe connection identifier and broadcasts sanitized messages", () => {
      const harness = createPresenterTestHarness()
      const mockClient = createMockClientSocket("socket-123")

      harness.presenter.handleConnection(mockClient.socketPort)
      mockClient.triggerMessage("  Hello world!  ")

      expect(harness.broadcastMessages).toEqual(["Hello world!"])
      expect(mockClient.emittedErrors).toEqual([])
      expect(harness.infoLogs[0]).toEqual({
         message: "Client connected",
         metadata: { socketIdentifier: "socket-123" },
      })
   })

   test("rejects invalid messages and notifies only the sender", () => {
      const harness = createPresenterTestHarness({ maxMessageLength: 10 })
      const mockClient = createMockClientSocket("socket-456")

      harness.presenter.handleConnection(mockClient.socketPort)
      mockClient.triggerMessage("   ")
      mockClient.triggerMessage("Message that is definitely too long")
      mockClient.triggerMessage({ malicious: true })

      expect(harness.broadcastMessages).toEqual([])
      expect(mockClient.emittedErrors).toEqual([
         { reason: "Message cannot be empty." },
         { reason: "Message exceeds maximum allowed length of 10 characters." },
         { reason: "Message payload must be a string." },
      ])
      expect(harness.warningLogs.length).toBe(3)
   })

   test("rejects messages exceeding the rate limit and cleans up state on disconnect", () => {
      const harness = createPresenterTestHarness({ maximumEvents: 2 })
      const mockClient = createMockClientSocket("socket-789")

      harness.presenter.handleConnection(mockClient.socketPort)
      mockClient.triggerMessage("first")
      mockClient.triggerMessage("second")
      mockClient.triggerMessage("third")

      expect(harness.broadcastMessages).toEqual(["first", "second"])
      expect(mockClient.emittedErrors).toEqual([
         { reason: "Rate limit exceeded. Please wait before sending more messages." },
      ])

      mockClient.triggerDisconnect()

      expect(harness.infoLogs.at(-1)).toEqual({
         message: "Client disconnected",
         metadata: { socketIdentifier: "socket-789" },
      })
      expect(harness.rateLimiter.isAllowed("socket-789", 1001)).toBe(true)
   })
})
