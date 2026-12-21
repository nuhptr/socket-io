import { describe, expect, test } from "bun:test"
import { createServerConfiguration } from "../models/server-configuration.model.js"

describe("createServerConfiguration validation", () => {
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
