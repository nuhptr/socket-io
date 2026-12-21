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

describe("createServerConfiguration", () => {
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

   test("rejects wildcard or malformed CLIENT_ORIGIN values", () => {
      expect(() => createServerConfiguration({ CLIENT_ORIGIN: "*" })).toThrow(
         "Invalid CLIENT_ORIGIN",
      )
      expect(() => createServerConfiguration({ CLIENT_ORIGIN: "not-a-url" })).toThrow(
         "Invalid CLIENT_ORIGIN",
      )
      expect(() => createServerConfiguration({ CLIENT_ORIGIN: "ws://localhost:5173" })).toThrow(
         "Invalid CLIENT_ORIGIN",
      )
      expect(() =>
         createServerConfiguration({ CLIENT_ORIGIN: "http://localhost:5173/chat" }),
      ).toThrow("Invalid CLIENT_ORIGIN")
   })

   test("rejects invalid port numbers and non-integer numeric limits", () => {
      expect(() => createServerConfiguration({ REACT_CHAT_SERVER_PORT: "0" })).toThrow(
         "Invalid REACT_CHAT_SERVER_PORT",
      )
      expect(() => createServerConfiguration({ REACT_CHAT_SERVER_PORT: "65536" })).toThrow(
         "Invalid REACT_CHAT_SERVER_PORT",
      )
      expect(() => createServerConfiguration({ REACT_CHAT_SERVER_PORT: "5000abc" })).toThrow(
         "Invalid REACT_CHAT_SERVER_PORT",
      )
      expect(() => createServerConfiguration({ SOCKET_MAX_HTTP_BUFFER_SIZE: "-1" })).toThrow(
         "Invalid SOCKET_MAX_HTTP_BUFFER_SIZE",
      )
      expect(() => createServerConfiguration({ MAX_MESSAGE_LENGTH: "0" })).toThrow(
         "Invalid MAX_MESSAGE_LENGTH",
      )
      expect(() => createServerConfiguration({ SOCKET_RATE_LIMIT_MAX_EVENTS: "1.5" })).toThrow(
         "Invalid SOCKET_RATE_LIMIT_MAX_EVENTS",
      )
      expect(() => createServerConfiguration({ SOCKET_RATE_LIMIT_WINDOW_MS: "ten" })).toThrow(
         "Invalid SOCKET_RATE_LIMIT_WINDOW_MS",
      )
   })
})
