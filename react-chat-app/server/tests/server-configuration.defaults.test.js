import { describe, expect, test } from "bun:test"
import {
   DEFAULT_CLIENT_ORIGIN,
   DEFAULT_MAX_MESSAGE_LENGTH,
   DEFAULT_SERVER_PORT,
   DEFAULT_SOCKET_MAX_HTTP_BUFFER_SIZE,
   DEFAULT_SOCKET_RATE_LIMIT_MAX_EVENTS,
   DEFAULT_SOCKET_RATE_LIMIT_WINDOW_MILLISECONDS,
   createServerConfiguration,
} from "../models/server-configuration.model.js"

describe("createServerConfiguration defaults and overrides", () => {
   test("returns expected defaults when environment variables are omitted", () => {
      const configuration = createServerConfiguration({})

      expect(configuration).toEqual({
         port: DEFAULT_SERVER_PORT,
         clientOrigin: DEFAULT_CLIENT_ORIGIN,
         maxHttpBufferSize: DEFAULT_SOCKET_MAX_HTTP_BUFFER_SIZE,
         maxMessageLength: DEFAULT_MAX_MESSAGE_LENGTH,
         rateLimitMaxEvents: DEFAULT_SOCKET_RATE_LIMIT_MAX_EVENTS,
         rateLimitWindowMilliseconds: DEFAULT_SOCKET_RATE_LIMIT_WINDOW_MILLISECONDS,
      })
      expect(Object.isFrozen(configuration)).toBe(true)
   })

   test("parses valid custom environment variables", () => {
      const configuration = createServerConfiguration({
         REACT_CHAT_SERVER_PORT: "8080",
         CLIENT_ORIGIN: "https://chat.example.com",
         SOCKET_MAX_HTTP_BUFFER_SIZE: "32768",
         MAX_MESSAGE_LENGTH: "1000",
         SOCKET_RATE_LIMIT_MAX_EVENTS: "50",
         SOCKET_RATE_LIMIT_WINDOW_MS: "60000",
      })

      expect(configuration).toEqual({
         port: 8080,
         clientOrigin: "https://chat.example.com",
         maxHttpBufferSize: 32768,
         maxMessageLength: 1000,
         rateLimitMaxEvents: 50,
         rateLimitWindowMilliseconds: 60000,
      })
   })

   test("falls back to defaults when environment variables are blank strings", () => {
      const configuration = createServerConfiguration({
         REACT_CHAT_SERVER_PORT: "   ",
         CLIENT_ORIGIN: "   ",
         SOCKET_MAX_HTTP_BUFFER_SIZE: "",
      })

      expect(configuration.port).toBe(DEFAULT_SERVER_PORT)
      expect(configuration.clientOrigin).toBe(DEFAULT_CLIENT_ORIGIN)
      expect(configuration.maxHttpBufferSize).toBe(DEFAULT_SOCKET_MAX_HTTP_BUFFER_SIZE)
   })
})
