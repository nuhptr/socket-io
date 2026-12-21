import { describe, expect, test } from "bun:test"
import {
   createChatConfiguration,
   DEFAULT_SOCKET_SERVER_ADDRESS,
   MAX_MESSAGE_LENGTH,
} from "../src/models/chat-configuration.model.js"
import {
   createChatMessageValidator,
   normalizeIncomingMessage,
   validateOutgoingMessage,
} from "../src/models/chat-message.model.js"
import { ChatPresenter } from "../src/presenters/chat.presenter.js"

/**
 * Creates an in-memory mock passive view that records all presenter-driven updates.
 *
 * @returns {{
 *   view: {
 *     appendMessage: (incomingMessage: string) => void,
 *     setDraftMessage: (nextDraft: string) => void,
 *     setConnectionStatus: (connectionStatus: string) => void,
 *     setErrorMessage: (errorMessage: string) => void,
 *   },
 *   state: {
 *     messages: string[],
 *     draftMessage: string,
 *     connectionStatus: string,
 *     errorMessage: string,
 *     errorHistory: string[],
 *   },
 * }} Mock view contract and observable state snapshot.
 */
function createMockView() {
   const state = {
      messages: [],
      draftMessage: "",
      connectionStatus: "disconnected",
      errorMessage: "",
      errorHistory: [],
   }

   const view = {
      /**
       * Appends an incoming message to the recorded message list.
       *
       * @param {string} incomingMessage Normalized message string.
       * @returns {void}
       */
      appendMessage(incomingMessage) {
         state.messages.push(incomingMessage)
      },

      /**
       * Records updates to the controlled draft input value.
       *
       * @param {string} nextDraft Updated draft string.
       * @returns {void}
       */
      setDraftMessage(nextDraft) {
         state.draftMessage = nextDraft
      },

      /**
       * Records updates to the transport connection state.
       *
       * @param {string} nextConnectionStatus Current connection status.
       * @returns {void}
       */
      setConnectionStatus(nextConnectionStatus) {
         state.connectionStatus = nextConnectionStatus
      },

      /**
       * Records validation and server error messages displayed to the user.
       *
       * @param {string} nextErrorMessage Active error text or empty string.
       * @returns {void}
       */
      setErrorMessage(nextErrorMessage) {
         state.errorMessage = nextErrorMessage
         state.errorHistory.push(nextErrorMessage)
      },
   }

   return { view, state }
}

/**
 * Creates a deterministic in-memory transport double for testing `ChatPresenter` without Socket.IO.
 *
 * @returns {{
 *   transport: object,
 *   emitIncomingMessage: (payload: unknown) => void,
 *   emitConnectionChange: (status: string) => void,
 *   emitServerError: (reason: string) => void,
 *   sentMessages: string[],
 *   metrics: {
 *     connectCalls: number,
 *     disconnectCalls: number,
 *     messageSubscriptions: number,
 *     connectionSubscriptions: number,
 *     errorSubscriptions: number,
 *     unsubscribedCount: number,
 *   },
 * }} Mock transport instance and simulation helpers.
 */
function createMockTransport() {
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
      /**
       * Records connection initiation calls.
       *
       * @returns {void}
       */
      connect() {
         metrics.connectCalls += 1
      },

      /**
       * Records disconnection calls.
       *
       * @returns {void}
       */
      disconnect() {
         metrics.disconnectCalls += 1
      },

      /**
       * Records emitted outgoing messages.
       *
       * @param {string} messageText Sanitized outgoing message.
       * @returns {void}
       */
      sendMessage(messageText) {
         sentMessages.push(messageText)
      },

      /**
       * Registers an incoming message listener and returns its unsubscribe handle.
       *
       * @param {(incomingMessage: unknown) => void} messageListener Listener callback.
       * @returns {() => void} Unsubscribe callback.
       */
      subscribeToMessages(messageListener) {
         metrics.messageSubscriptions += 1
         messageListeners.add(messageListener)
         return () => {
            messageListeners.delete(messageListener)
            metrics.unsubscribedCount += 1
         }
      },

      /**
       * Registers a connection lifecycle listener and returns its unsubscribe handle.
       *
       * @param {(connectionStatus: string) => void} connectionListener Listener callback.
       * @returns {() => void} Unsubscribe callback.
       */
      subscribeToConnectionChange(connectionListener) {
         metrics.connectionSubscriptions += 1
         connectionListeners.add(connectionListener)
         return () => {
            connectionListeners.delete(connectionListener)
            metrics.unsubscribedCount += 1
         }
      },

      /**
       * Registers a server error listener and returns its unsubscribe handle.
       *
       * @param {(errorReason: string) => void} errorListener Listener callback.
       * @returns {() => void} Unsubscribe callback.
       */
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
      /**
       * Simulates an incoming `"message"` event from the server.
       *
       * @param {unknown} payload Incoming server payload.
       * @returns {void}
       */
      emitIncomingMessage(payload) {
         for (const listener of messageListeners) {
            listener(payload)
         }
      },
      /**
       * Simulates a transport connection status change.
       *
       * @param {string} status Next connection status string.
       * @returns {void}
       */
      emitConnectionChange(status) {
         for (const listener of connectionListeners) {
            listener(status)
         }
      },
      /**
       * Simulates a server `"error_message"` event.
       *
       * @param {string} reason Error description from server.
       * @returns {void}
       */
      emitServerError(reason) {
         for (const listener of errorListeners) {
            listener(reason)
         }
      },
   }
}

describe("chat-configuration.model", () => {
   test("falls back to default localhost address when environment is missing or invalid", () => {
      const missingEnvironmentConfig = createChatConfiguration(undefined)
      expect(missingEnvironmentConfig.socketServerAddress).toBe(DEFAULT_SOCKET_SERVER_ADDRESS)
      expect(missingEnvironmentConfig.maximumMessageLength).toBe(MAX_MESSAGE_LENGTH)

      const invalidProtocolConfig = createChatConfiguration({
         VITE_SOCKET_SERVER_URL: "javascript:alert(1)",
      })
      expect(invalidProtocolConfig.socketServerAddress).toBe(DEFAULT_SOCKET_SERVER_ADDRESS)

      const validEnvironmentConfig = createChatConfiguration({
         VITE_SOCKET_SERVER_URL: "https://chat.example.com",
      })
      expect(validEnvironmentConfig.socketServerAddress).toBe("https://chat.example.com")
   })
})

describe("chat-message.model", () => {
   test("rejects non-string, empty, and whitespace-only outgoing messages", () => {
      expect(validateOutgoingMessage(null)).toEqual({
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message must be valid text.",
      })

      expect(validateOutgoingMessage("   \t\n  ")).toEqual({
         valid: false,
         sanitizedMessage: "",
         rejectionReason: "Message cannot be empty.",
      })
   })

   test("rejects outgoing messages exceeding maximum length", () => {
      const oversizedMessage = "a".repeat(MAX_MESSAGE_LENGTH + 1)
      const validationResult = validateOutgoingMessage(oversizedMessage)

      expect(validationResult.valid).toBe(false)
      expect(validationResult.sanitizedMessage).toBe("")
      expect(validationResult.rejectionReason).toBe(
         `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.`,
      )
   })

   test("trims and accepts valid outgoing messages", () => {
      const validationResult = validateOutgoingMessage("   Hello Socket.IO   ", 100)

      expect(validationResult).toEqual({
         valid: true,
         sanitizedMessage: "Hello Socket.IO",
         rejectionReason: "",
      })
   })

   test("normalizes incoming messages by trimming, ignoring blanks, and enforcing bounds", () => {
      expect(normalizeIncomingMessage(42)).toBeNull()
      expect(normalizeIncomingMessage("   ")).toBeNull()
      expect(normalizeIncomingMessage("  Welcome  ", 20)).toBe("Welcome")
      expect(normalizeIncomingMessage("abcdef", 4)).toBe("abcd")
   })
})

describe("ChatPresenter", () => {
   test("throws TypeError when required dependencies are missing", () => {
      expect(() => new ChatPresenter({})).toThrow(TypeError)
   })

   test("subscribes once on initialize, connects transport, and avoids stale message listeners", () => {
      const { view, state } = createMockView()
      const { transport, metrics, emitIncomingMessage, emitConnectionChange } =
         createMockTransport()
      const presenter = new ChatPresenter({
         view,
         transport,
         messageValidator: createChatMessageValidator(MAX_MESSAGE_LENGTH),
      })

      presenter.initialize()
      presenter.initialize()

      expect(state.connectionStatus).toBe("connecting")
      expect(metrics.connectCalls).toBe(1)
      expect(metrics.messageSubscriptions).toBe(1)
      expect(metrics.connectionSubscriptions).toBe(1)
      expect(metrics.errorSubscriptions).toBe(1)

      emitConnectionChange("connected")
      expect(state.connectionStatus).toBe("connected")

      emitIncomingMessage("  First message  ")
      emitIncomingMessage("Second message")
      emitIncomingMessage("   ")
      emitIncomingMessage(12345)

      expect(state.messages).toEqual(["First message", "Second message"])
      expect(metrics.messageSubscriptions).toBe(1)
   })

   test("validates outgoing messages, surfaces errors, and clears errors on valid input and send", () => {
      const { view, state } = createMockView()
      const { transport, sentMessages } = createMockTransport()
      const presenter = new ChatPresenter({
         view,
         transport,
         messageValidator: createChatMessageValidator(20),
      })

      presenter.initialize()

      const emptySendResult = presenter.handleSendMessage()
      expect(emptySendResult).toBe(false)
      expect(state.errorMessage).toBe("Message cannot be empty.")
      expect(sentMessages).toEqual([])

      presenter.handleDraftChange("  Hello world  ")
      expect(state.draftMessage).toBe("  Hello world  ")
      expect(state.errorMessage).toBe("")

      const validSendResult = presenter.handleSendMessage()
      expect(validSendResult).toBe(true)
      expect(sentMessages).toEqual(["Hello world"])
      expect(state.draftMessage).toBe("")
      expect(state.errorMessage).toBe("")

      presenter.handleDraftChange("This message is strictly longer than twenty chars")
      expect(state.errorMessage).toBe("Message cannot exceed 20 characters.")

      const oversizedSendResult = presenter.handleSendMessage()
      expect(oversizedSendResult).toBe(false)
      expect(sentMessages).toEqual(["Hello world"])
   })

   test("surfaces server error_message events and disposes all transport subscriptions", () => {
      const { view, state } = createMockView()
      const { transport, metrics, emitServerError, emitIncomingMessage } = createMockTransport()
      const presenter = new ChatPresenter({
         view,
         transport,
         messageValidator: createChatMessageValidator(MAX_MESSAGE_LENGTH),
      })

      presenter.initialize()
      emitServerError("Rate limit exceeded. Slow down.")
      expect(state.errorMessage).toBe("Rate limit exceeded. Slow down.")

      presenter.dispose()
      expect(metrics.unsubscribedCount).toBe(3)
      expect(metrics.disconnectCalls).toBe(1)

      emitIncomingMessage("Should not be delivered after dispose")
      expect(state.messages).toEqual([])
   })
})
