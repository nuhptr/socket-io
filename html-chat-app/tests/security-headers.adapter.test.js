import { describe, expect, it } from "bun:test"
import { createSecurityHeadersMiddleware } from "../adapters/chat-server.adapter.js"

describe("createSecurityHeadersMiddleware (html-chat-app)", () => {
   /**
    * Verifies CSP omits unsafe-inline and scopes connect-src strictly to the configured WebSocket origin.
    * Use-case: Guards against inline script execution and wildcard WebSocket connections.
    */
   it("sets strict security headers and derived WebSocket origin", () => {
      const recordedHeaders = {}
      let nextCalled = false
      const middleware = createSecurityHeadersMiddleware("https://chat.example.com")

      middleware(
         {},
         {
            setHeader(headerName, headerValue) {
               recordedHeaders[headerName] = headerValue
            },
         },
         () => {
            nextCalled = true
         },
      )

      expect(nextCalled).toBe(true)
      expect(recordedHeaders["Content-Security-Policy"]).toBe(
         "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' wss://chat.example.com",
      )
   })
})
