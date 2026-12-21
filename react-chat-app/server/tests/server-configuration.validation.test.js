import { describe, expect, test } from "bun:test"
import { createServerConfiguration } from "../models/server-configuration.model.js"

describe("createServerConfiguration validation", () => {
   test("rejects wildcard, credentialed, or malformed CLIENT_ORIGIN values", () => {
      const invalidOrigins = [
         "*",
         "not-a-url",
         "ws://localhost:5173",
         "http://localhost:5173/chat",
         "https://user:secret@localhost:5173",
         "https://user@localhost:5173",
      ]

      for (const candidateOrigin of invalidOrigins) {
         expect(() => createServerConfiguration({ CLIENT_ORIGIN: candidateOrigin })).toThrow(
            "Invalid CLIENT_ORIGIN",
         )
      }
   })

   test("rejects out-of-bounds and non-integer numeric configuration values", () => {
      const invalidNumericCases = [
         ["REACT_CHAT_SERVER_PORT", "0"],
         ["REACT_CHAT_SERVER_PORT", "65536"],
         ["REACT_CHAT_SERVER_PORT", "5000abc"],
         ["SOCKET_MAX_HTTP_BUFFER_SIZE", "1023"],
         ["SOCKET_MAX_HTTP_BUFFER_SIZE", "1048577"],
         ["MAX_MESSAGE_LENGTH", "0"],
         ["MAX_MESSAGE_LENGTH", "2001"],
         ["SOCKET_RATE_LIMIT_MAX_EVENTS", "0"],
         ["SOCKET_RATE_LIMIT_MAX_EVENTS", "501"],
         ["SOCKET_RATE_LIMIT_MAX_EVENTS", "1.5"],
         ["SOCKET_RATE_LIMIT_WINDOW_MS", "999"],
         ["SOCKET_RATE_LIMIT_WINDOW_MS", "60001"],
         ["SOCKET_RATE_LIMIT_WINDOW_MS", "ten"],
      ]

      for (const [variableName, rawValue] of invalidNumericCases) {
         expect(() => createServerConfiguration({ [variableName]: rawValue })).toThrow(
            `Invalid ${variableName}`,
         )
      }
   })
})
