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
})
