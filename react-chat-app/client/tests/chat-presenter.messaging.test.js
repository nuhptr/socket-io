import { describe, expect, test } from "bun:test"
import { createChatMessageValidator } from "../src/models/chat-message.model.js"
import { ChatPresenter } from "../src/presenters/chat.presenter.js"
import { createMockTransport } from "./mock-transport.js"
import { createMockView } from "./mock-view.js"

describe("ChatPresenter messaging", () => {
   test("rejects empty messages and preserves draft without emitting", () => {
      const { view, state } = createMockView()
      const { transport, sentMessages } = createMockTransport()
      const presenter = new ChatPresenter({
         view,
         transport,
         messageValidator: createChatMessageValidator(20),
      })

      presenter.initialize()
      presenter.handleDraftChange("   ")

      const emptySendResult = presenter.handleSendMessage()
      expect(emptySendResult).toBe(false)
      expect(state.errorMessage).toBe("Message cannot be empty.")
      expect(state.draftMessage).toBe("   ")
      expect(sentMessages).toEqual([])
   })

   test("clears prior errors on valid input, emits trimmed message, and resets draft", () => {
      const { view, state } = createMockView()
      const { transport, sentMessages } = createMockTransport()
      const presenter = new ChatPresenter({
         view,
         transport,
         messageValidator: createChatMessageValidator(20),
      })

      presenter.initialize()
      presenter.handleSendMessage()
      expect(state.errorMessage).toBe("Message cannot be empty.")

      presenter.handleDraftChange("  Hello world  ")
      expect(state.draftMessage).toBe("  Hello world  ")
      expect(state.errorMessage).toBe("")

      const validSendResult = presenter.handleSendMessage()
      expect(validSendResult).toBe(true)
      expect(sentMessages).toEqual(["Hello world"])
      expect(state.draftMessage).toBe("")
      expect(state.errorMessage).toBe("")
   })

   test("surfaces length violations during draft editing and blocks oversized submission", () => {
      const { view, state } = createMockView()
      const { transport, sentMessages } = createMockTransport()
      const presenter = new ChatPresenter({
         view,
         transport,
         messageValidator: createChatMessageValidator(20),
      })

      presenter.initialize()
      presenter.handleDraftChange("This message is strictly longer than twenty chars")
      expect(state.errorMessage).toBe("Message cannot exceed 20 characters.")

      const oversizedSendResult = presenter.handleSendMessage()
      expect(oversizedSendResult).toBe(false)
      expect(sentMessages).toEqual([])

      presenter.handleDraftChange("")
      expect(state.errorMessage).toBe("")
   })
})
