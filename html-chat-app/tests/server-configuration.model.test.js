import { describe, expect, it } from "bun:test"
import {
   createServerConfiguration,
   parseAllowedOrigin,
   parseBoundedInteger,
} from "../models/server-configuration.model.js"

describe("server-configuration.model (html-chat-app)", () => {
   /**
    * Verifies default configuration values for server, message validation, and rate limits.
    * Use-case: Guarantees secure defaults when environment variables are omitted.
    */
   it("returns safe defaults when environment variables are unset", () => {
      const configuration = createServerConfiguration({})

      expect(configuration).toEqual({
         port: 3000,
         allowedClientOrigin: "http://localhost:3000",
         maxHttpBufferSize: 16384,
         maxMessageLength: 500,
         rateLimitMaxEvents: 20,
         rateLimitWindowMs: 10000,
      })
      expect(Object.isFrozen(configuration)).toBe(true)
   })

   /**
    * Verifies custom environment overrides for chat validation and rate limiting are parsed.
    * Use-case: Allows tuning chat quotas and message length caps via environment variables.
    */
   it("parses valid custom chat configuration overrides", () => {
      const configuration = createServerConfiguration({
         PORT: "4200",
         STANDALONE_CLIENT_ORIGIN: "https://chat.internal.test/",
         SOCKET_MAX_HTTP_BUFFER_SIZE: "32768",
         MAX_MESSAGE_LENGTH: "280",
         SOCKET_RATE_LIMIT_MAX_EVENTS: "10",
         SOCKET_RATE_LIMIT_WINDOW_MS: "5000",
      })

      expect(configuration).toEqual({
         port: 4200,
         allowedClientOrigin: "https://chat.internal.test",
         maxHttpBufferSize: 32768,
         maxMessageLength: 280,
         rateLimitMaxEvents: 10,
         rateLimitWindowMs: 5000,
      })
   })

   /**
    * Verifies invalid CORS origins, credentialed URLs, and out-of-range chat policy values are rejected.
    * Use-case: Prevents unsafe configuration from starting the chat server.
    */
   it("rejects unsafe CORS origins, credentialed URLs, and out-of-range chat limits", () => {
      expect(() => parseAllowedOrigin("*", "http://localhost:3000")).toThrow(TypeError)
      expect(() =>
         parseAllowedOrigin("http://user:pass@localhost:3000", "http://localhost:3000"),
      ).toThrow(TypeError)
      expect(() => parseBoundedInteger("3000", 500, 1, 2000, "MAX_MESSAGE_LENGTH")).toThrow(
         RangeError,
      )
      expect(() =>
         parseBoundedInteger("500", 10000, 1000, 60000, "SOCKET_RATE_LIMIT_WINDOW_MS"),
      ).toThrow(RangeError)
   })
})
