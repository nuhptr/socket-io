import { IncomingMessage, ServerResponse } from "node:http"
import { Socket } from "node:net"
import { describe, expect, test } from "bun:test"
import { createChatServer } from "../index.js"

describe("Server composition root", () => {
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

   test("applies security headers and strict CORS on Express HTTP responses", async () => {
      const { expressApplication, socketServer } = createChatServer({
         CLIENT_ORIGIN: "https://chat.example.org",
      })
      const mockSocket = new Socket()
      const mockHttpRequest = new IncomingMessage(mockSocket)
      mockHttpRequest.method = "GET"
      mockHttpRequest.url = "/health"
      mockHttpRequest.headers = { origin: "https://chat.example.org" }

      const mockHttpResponse = new ServerResponse(mockHttpRequest)
      const responseChunks = []
      mockHttpResponse.write = (responseChunk) => {
         responseChunks.push(Buffer.from(responseChunk))
         return true
      }

      try {
         await new Promise((resolveResponse) => {
            mockHttpResponse.end = (responseChunk) => {
               if (responseChunk) {
                  responseChunks.push(Buffer.from(responseChunk))
               }
               resolveResponse()
            }
            expressApplication(mockHttpRequest, mockHttpResponse)
         })

         const responseHeaders = mockHttpResponse.getHeaders()
         const responseBody = JSON.parse(Buffer.concat(responseChunks).toString())

         expect(mockHttpResponse.statusCode).toBe(200)
         expect(responseBody).toEqual({ status: "ok" })
         expect(responseHeaders["x-powered-by"]).toBeUndefined()
         expect(responseHeaders["content-security-policy"]).toBe(
            "default-src 'none'; frame-ancestors 'none'",
         )
         expect(responseHeaders["x-content-type-options"]).toBe("nosniff")
         expect(responseHeaders["x-frame-options"]).toBe("DENY")
         expect(responseHeaders["referrer-policy"]).toBe("no-referrer")
         expect(responseHeaders["cross-origin-resource-policy"]).toBe("same-origin")
         expect(responseHeaders["access-control-allow-origin"]).toBe("https://chat.example.org")
      } finally {
         socketServer.close()
         mockSocket.destroy()
      }
   })
})
