import { describe, expect, test } from "bun:test"
import { createMockClientSocket } from "./helpers/mock-client-socket.helper.js"
import { createPresenterTestHarness } from "./helpers/presenter-harness.helper.js"

describe("ChatSocketPresenter messaging", () => {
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
})
