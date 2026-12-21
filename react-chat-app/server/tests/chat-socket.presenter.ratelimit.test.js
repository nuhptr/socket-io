import { describe, expect, test } from "bun:test"
import { createMockClientSocket } from "./helpers/mock-client-socket.helper.js"
import { createPresenterTestHarness } from "./helpers/presenter-harness.helper.js"

describe("ChatSocketPresenter rate limiting and disconnect cleanup", () => {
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
