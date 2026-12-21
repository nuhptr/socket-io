import { describe, expect, test } from "bun:test"
import { createSocketTransport } from "../src/adapters/socket-transport.adapter.js"
import { createFakeSocketHarness } from "./fake-socket-harness.js"

describe("socket-transport.adapter", () => {
   test("configures autoConnect false and delegates connect, disconnect, and sendMessage", () => {
      const { socketFactory, state } = createFakeSocketHarness()
      const transport = createSocketTransport({
         serverAddress: "http://localhost:5000",
         socketFactory,
      })

      expect(state.serverAddress).toBe("http://localhost:5000")
      expect(state.socketOptions).toEqual({ autoConnect: false })

      transport.connect()
      transport.sendMessage("Hello team")
      transport.disconnect()

      expect(state.connectCalls).toBe(1)
      expect(state.disconnectCalls).toBe(1)
      expect(state.emittedEvents).toEqual([{ eventName: "message", payload: "Hello team" }])
   })

   test("maps server events including { reason } error_message payloads and unsubscribes", () => {
      const { socketFactory, triggerServerEvent } = createFakeSocketHarness()
      const transport = createSocketTransport({
         serverAddress: "http://localhost:5000",
         socketFactory,
      })
      const receivedMessages = []
      const connectionStatuses = []
      const serverErrors = []

      const unsubscribeMessages = transport.subscribeToMessages((incomingMessage) => {
         receivedMessages.push(incomingMessage)
      })
      const unsubscribeConnection = transport.subscribeToConnectionChange((status) => {
         connectionStatuses.push(status)
      })
      const unsubscribeErrors = transport.subscribeToServerErrors((errorReason) => {
         serverErrors.push(errorReason)
      })

      triggerServerEvent("connect")
      triggerServerEvent("message", "Welcome")
      triggerServerEvent("error_message", { reason: "Message exceeds limit." })
      triggerServerEvent("connect_error")
      triggerServerEvent("disconnect")

      expect(receivedMessages).toEqual(["Welcome"])
      expect(connectionStatuses).toEqual(["connected", "error", "disconnected"])
      expect(serverErrors).toEqual(["Message exceeds limit."])

      unsubscribeMessages()
      unsubscribeConnection()
      unsubscribeErrors()

      triggerServerEvent("message", "Ignored after unsubscribe")
      triggerServerEvent("connect")
      triggerServerEvent("error_message", { reason: "Ignored error" })

      expect(receivedMessages).toEqual(["Welcome"])
      expect(connectionStatuses).toEqual(["connected", "error", "disconnected"])
      expect(serverErrors).toEqual(["Message exceeds limit."])
   })
})
