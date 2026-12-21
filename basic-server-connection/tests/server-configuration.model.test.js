import { describe, expect, it } from "bun:test"
import {
   createServerConfiguration,
   parseAllowedOrigin,
   parseBoundedInteger,
} from "../models/server-configuration.model.js"

describe("server-configuration.model (basic-server-connection)", () => {
   /**
    * Verifies default configuration values when environment variables are omitted.
    * Use-case: Guarantees safe standalone startup without requiring manual environment setup.
    */
   it("returns safe defaults when environment variables are unset", () => {
      const configuration = createServerConfiguration({})

      expect(configuration).toEqual({
         port: 3000,
         allowedClientOrigin: "http://localhost:3000",
         maxHttpBufferSize: 16384,
      })
      expect(Object.isFrozen(configuration)).toBe(true)
   })

   /**
    * Verifies custom valid environment overrides are parsed and normalized.
    * Use-case: Supports custom ports, origins, and buffer caps configured via environment schema.
    */
   it("parses valid custom configuration overrides", () => {
      const configuration = createServerConfiguration({
         PORT: "4100",
         STANDALONE_CLIENT_ORIGIN: "https://example.com/",
         SOCKET_MAX_HTTP_BUFFER_SIZE: "32768",
      })

      expect(configuration).toEqual({
         port: 4100,
         allowedClientOrigin: "https://example.com",
         maxHttpBufferSize: 32768,
      })
   })

   /**
    * Verifies wildcard, credential-bearing, and unsafe origin protocols are rejected.
    * Use-case: Prevents overly permissive or credentialed CORS origins in Socket.IO server setup.
    */
   it("rejects wildcard, credentialed, or invalid CORS origins", () => {
      expect(() => parseAllowedOrigin("*", "http://localhost:3000")).toThrow(TypeError)
      expect(() =>
         parseAllowedOrigin("http://user:pass@localhost:3000", "http://localhost:3000"),
      ).toThrow(TypeError)
      expect(() => parseAllowedOrigin("ftp://localhost:3000", "http://localhost:3000")).toThrow(
         TypeError,
      )
      expect(() => parseAllowedOrigin("not-a-url", "http://localhost:3000")).toThrow(TypeError)
   })

   /**
    * Verifies numeric bounds enforcement for integer environment settings.
    * Use-case: Rejects out-of-range ports and oversized HTTP buffer limits at startup.
    */
   it("rejects non-integer or out-of-bounds numeric settings", () => {
      expect(() => parseBoundedInteger("abc", 3000, 1, 65535, "PORT")).toThrow(RangeError)
      expect(() => parseBoundedInteger("70000", 3000, 1, 65535, "PORT")).toThrow(RangeError)
      expect(() =>
         parseBoundedInteger("512", 16384, 1024, 1048576, "SOCKET_MAX_HTTP_BUFFER_SIZE"),
      ).toThrow(RangeError)
   })
})
