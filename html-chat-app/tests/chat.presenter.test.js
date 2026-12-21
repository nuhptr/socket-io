import { describe, expect, it } from "bun:test"
import { ChatPresenter } from "../presenters/chat.presenter.js"
import { createChatPresenterHarness } from "./chat-presenter.harness.js"

describe("ChatPresenter", () => {
   /**
    * Verifies fail-fast dependency validation in the ChatPresenter constructor.
    * Use-case: Ensures missing transport, logger, validator, or rate limiter ports throw immediately.
    */
   it("throws when required injected dependencies are omitted", () => {
      expect(() => new ChatPresenter({})).toThrow(TypeError)
   })

   /**
    * Verifies valid chat messages are sanitized and broadcast to all connected clients.
    * Use-case: Confirms happy-path message delivery through ChatPresenter.
    */
   it("broadcasts sanitized valid chat messages", () => {
      const harness = createChatPresenterHarness()
      const clientHandle = harness.connectClient("socket-chat-1")

      clientHandle.triggerEvent("chat message", "  Hello team!  ")

      expect(harness.broadcastEvents).toEqual([
         { eventName: "chat message", payload: "Hello team!" },
      ])
      expect(clientHandle.emittedEvents).toEqual([])
   })

   /**
    * Verifies invalid messages are rejected without broadcasting and notify only the sender.
    * Use-case: Prevents blank or oversized payloads from disrupting the chat room.
    */
   it("rejects invalid messages and emits a targeted chat error", () => {
      const harness = createChatPresenterHarness({ maximumLength: 5 })
      const clientHandle = harness.connectClient("socket-chat-2")

      clientHandle.triggerEvent("chat message", "   ")
      clientHandle.triggerEvent("chat message", "123456")

      expect(harness.broadcastEvents).toEqual([])
      expect(clientHandle.emittedEvents).toEqual([
         { eventName: "chat error", payload: "Chat message cannot be empty" },
         {
            eventName: "chat error",
            payload: "Chat message exceeds maximum length of 5 characters",
         },
      ])
      expect(harness.warningLogs.length).toBe(2)
   })

   /**
    * Verifies rate-limited sockets are blocked and disconnecting clears their quota for reconnect.
    * Use-case: Protects broadcasts from spam bursts while resetting state cleanly after disconnect.
    */
   it("rejects rate-limited messages and restores quota after disconnect", () => {
      const harness = createChatPresenterHarness({ maximumEvents: 1 })
      const clientHandle = harness.connectClient("socket-chat-3")

      clientHandle.triggerEvent("chat message", "First message")
      clientHandle.triggerEvent("chat message", "Second message")

      expect(harness.broadcastEvents).toEqual([
         { eventName: "chat message", payload: "First message" },
      ])
      expect(clientHandle.emittedEvents).toEqual([
         {
            eventName: "chat error",
            payload: "Rate limit exceeded. Please wait before sending more messages.",
         },
      ])

      clientHandle.triggerEvent("disconnect", "client namespace disconnect")
      expect(harness.infoLogs[harness.infoLogs.length - 1]).toEqual({
         messageText: "User disconnected from chat",
         metadata: {
            socketIdentifier: "socket-chat-3",
            disconnectReason: "client namespace disconnect",
         },
      })

      const reconnectedHandle = harness.connectClient("socket-chat-3")
      reconnectedHandle.triggerEvent("chat message", "After reconnect")
      expect(harness.broadcastEvents).toEqual([
         { eventName: "chat message", payload: "First message" },
         { eventName: "chat message", payload: "After reconnect" },
      ])
   })
})
