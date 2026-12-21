import { describe, expect, it } from "bun:test"
import { ConnectionLifecyclePresenter } from "../presenters/connection-lifecycle.presenter.js"

describe("ConnectionLifecyclePresenter", () => {
   /**
    * Verifies constructor validation rejects missing transport or logger ports.
    * Use-case: Guarantees presenter dependencies are supplied before wiring event handlers.
    */
   it("throws when injected ports are missing", () => {
      expect(() => new ConnectionLifecyclePresenter({})).toThrow(TypeError)
      expect(
         () =>
            new ConnectionLifecyclePresenter({
               transportPort: { onConnection() {} },
            }),
      ).toThrow(TypeError)
   })

   /**
    * Verifies connect and disconnect lifecycle logging with safe metadata.
    * Use-case: Confirms socket identifiers and disconnect reasons are recorded cleanly via mock ports.
    */
   it("logs connection and disconnection events for each client socket", () => {
      let registeredConnectionHandler = null
      const socketEventListeners = new Map()
      const loggedEntries = []

      const mockTransportPort = {
         onConnection(connectionHandler) {
            registeredConnectionHandler = connectionHandler
         },
      }
      const mockLoggerPort = {
         logInformation(messageText, metadata) {
            loggedEntries.push({ messageText, metadata })
         },
      }

      const lifecyclePresenter = new ConnectionLifecyclePresenter({
         transportPort: mockTransportPort,
         loggerPort: mockLoggerPort,
      })
      lifecyclePresenter.registerHandlers()

      registeredConnectionHandler({
         socketIdentifier: "socket-lifecycle-1",
         onEvent(eventName, eventHandler) {
            socketEventListeners.set(eventName, eventHandler)
         },
      })

      const disconnectHandler = socketEventListeners.get("disconnect")
      expect(typeof disconnectHandler).toBe("function")

      disconnectHandler("client namespace disconnect")

      expect(loggedEntries).toEqual([
         {
            messageText: "User connected to server",
            metadata: { socketIdentifier: "socket-lifecycle-1" },
         },
         {
            messageText: "User disconnected from server",
            metadata: {
               socketIdentifier: "socket-lifecycle-1",
               disconnectReason: "client namespace disconnect",
            },
         },
      ])
   })
})
