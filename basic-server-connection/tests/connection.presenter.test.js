import { describe, expect, it } from "bun:test"
import { ConnectionPresenter } from "../presenters/connection.presenter.js"

describe("ConnectionPresenter", () => {
   /**
    * Verifies constructor validation for required injected ports.
    * Use-case: Ensures dependency inversion fails fast when ports are missing.
    */
   it("throws when required ports are omitted", () => {
      expect(() => new ConnectionPresenter({})).toThrow(TypeError)
      expect(
         () =>
            new ConnectionPresenter({
               transportPort: { onConnection() {} },
            }),
      ).toThrow(TypeError)
   })

   /**
    * Verifies connection handling logs only the socket identifier and never raw socket state.
    * Use-case: Prevents accidental header or cookie leakage into application logs.
    */
   it("logs only the socket identifier when a client connects", () => {
      let registeredConnectionHandler = null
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

      const connectionPresenter = new ConnectionPresenter({
         transportPort: mockTransportPort,
         loggerPort: mockLoggerPort,
      })
      connectionPresenter.registerHandlers()

      expect(typeof registeredConnectionHandler).toBe("function")

      registeredConnectionHandler({
         socketIdentifier: "socket-abc-123",
         handshakeHeaders: { cookie: "secret-session-cookie" },
      })

      expect(loggedEntries).toEqual([
         {
            messageText: "Client connected to server",
            metadata: { socketIdentifier: "socket-abc-123" },
         },
      ])
   })
})
