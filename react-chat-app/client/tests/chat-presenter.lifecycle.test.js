import { describe, expect, test } from "bun:test"
import { MAX_MESSAGE_LENGTH } from "../src/models/chat-configuration.model.js"
import { createChatMessageValidator } from "../src/models/chat-message.model.js"
import { ChatPresenter } from "../src/presenters/chat.presenter.js"
import { createMockTransport } from "./mock-transport.js"
import { createMockView } from "./mock-view.js"

describe("ChatPresenter lifecycle", () => {
   test("throws TypeError when required dependencies are missing", () => {
      expect(() => new ChatPresenter({})).toThrow(TypeError)
   })

   test("subscribes once on initialize, connects transport, and avoids stale listeners", () => {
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
