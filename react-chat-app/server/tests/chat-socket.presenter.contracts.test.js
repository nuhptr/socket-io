import { describe, expect, test } from "bun:test"
import { ChatSocketPresenter } from "../presenters/chat-socket.presenter.js"
import { createPresenterTestHarness } from "./helpers/presenter-harness.helper.js"

describe("ChatSocketPresenter contracts", () => {
   test("validates injected port contracts on construction", () => {
      expect(() => new ChatSocketPresenter(null)).toThrow(
         "ChatSocketPresenter requires a dependencies object.",
      )
      expect(() => new ChatSocketPresenter({})).toThrow(
         "Missing required broadcastPort dependency.",
      )
   })

   test("rejects invalid client socket adapters on connection", () => {
      const harness = createPresenterTestHarness()

      expect(() => harness.presenter.handleConnection(null)).toThrow(
         "Missing required clientSocket dependency.",
      )
      expect(() =>
         harness.presenter.handleConnection({
            identifier: "   ",
            onMessage: () => {},
            onDisconnect: () => {},
            emitError: () => {},
         }),
      ).toThrow("Invalid clientSocket: expected a non-empty string identifier.")
   })
})
