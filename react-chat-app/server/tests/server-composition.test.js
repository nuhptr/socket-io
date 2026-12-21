import { describe, expect, test } from "bun:test"
import {
   applySecurityHeadersMiddleware,
   createChatServer,
   handleHealthCheckRequest,
} from "../index.js"

describe("Server composition root", () => {
   test("sets defensive security headers in middleware", () => {
      const recordedHeaders = {}
      let nextWasCalled = false

      const mockHttpResponse = {
         /**
          * Records header assignments made by Express middleware.
          *
          * Use-case: Verifies security header names and values without starting an HTTP listener.
          *
          * @param {string} headerName - HTTP response header name.
          * @param {string} headerValue - HTTP response header value.
          * @returns {void}
          */
         setHeader(headerName, headerValue) {
            recordedHeaders[headerName] = headerValue
         },
      }

      applySecurityHeadersMiddleware({}, mockHttpResponse, () => {
         nextWasCalled = true
      })

      expect(nextWasCalled).toBe(true)
      expect(recordedHeaders).toEqual({
         "X-Content-Type-Options": "nosniff",
         "X-Frame-Options": "DENY",
         "Referrer-Policy": "no-referrer",
         "Cross-Origin-Resource-Policy": "same-origin",
      })
   })

   test("returns ok status payload from health check handler", () => {
      let responseStatusCode = null
      let responseJsonBody = null

      const mockHttpResponse = {
         /**
          * Captures the HTTP status code and returns the chainable response mock.
          *
          * Use-case: Tests Express health-check handler behavior in isolation.
          *
          * @param {number} statusCode - HTTP status code.
          * @returns {typeof mockHttpResponse} Chainable response object.
          */
         status(statusCode) {
            responseStatusCode = statusCode
            return this
         },
         /**
          * Captures the JSON body sent by the health-check handler.
          *
          * Use-case: Verifies the serialized JSON payload returned on `/health`.
          *
          * @param {Record<string, unknown>} payload - JSON body payload.
          * @returns {void}
          */
         json(payload) {
            responseJsonBody = payload
         },
      }

      handleHealthCheckRequest({}, mockHttpResponse)

      expect(responseStatusCode).toBe(200)
      expect(responseJsonBody).toEqual({ status: "ok" })
   })

   test("disables x-powered-by and applies strict Socket.IO origin and buffer limits", () => {
      const { expressApplication, socketServer, configuration } = createChatServer({
         CLIENT_ORIGIN: "https://chat.example.org",
         SOCKET_MAX_HTTP_BUFFER_SIZE: "8192",
      })

      expect(expressApplication.get("x-powered-by")).toBe(false)
      expect(configuration.clientOrigin).toBe("https://chat.example.org")
      expect(socketServer.opts.cors).toEqual({
         origin: "https://chat.example.org",
         methods: ["GET", "POST"],
      })
      expect(socketServer.opts.maxHttpBufferSize).toBe(8192)

      socketServer.close()
   })
})
