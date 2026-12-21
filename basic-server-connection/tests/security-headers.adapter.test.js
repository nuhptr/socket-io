import { describe, expect, it } from "bun:test"
import { createSecurityHeadersMiddleware } from "../adapters/express-socket-server.adapter.js"

describe("createSecurityHeadersMiddleware (basic-server-connection)", () => {
   /**
    * Verifies CSP omits unsafe-inline and scopes connect-src strictly to the configured WebSocket origin.
    * Use-case: Guards against inline script execution and wildcard WebSocket connections.
    */
   it("sets strict security headers and derived WebSocket origin", () => {
      const recordedHeaders = {}
      let nextCalled = false
      const middleware = createSecurityHeadersMiddleware("https://example.com:8443")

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
         "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self' wss://example.com:8443",
      )
      expect(recordedHeaders["X-Content-Type-Options"]).toBe("nosniff")
      expect(recordedHeaders["X-Frame-Options"]).toBe("DENY")
   })
})
