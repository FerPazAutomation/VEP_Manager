import { describe, expect, it } from "vitest";
import { generateSessionToken, hashSessionToken } from "./token.js";

describe("session tokens", () => {
  it("genera tokens de 256 bits, distintos en cada llamada", () => {
    const a = generateSessionToken();
    expect(Buffer.from(a, "base64url")).toHaveLength(32);
    expect(a).not.toBe(generateSessionToken());
  });

  it("el hash es determinístico y no contiene el token", () => {
    const token = generateSessionToken();
    const hash = hashSessionToken(token);
    expect(hash).toBe(hashSessionToken(token));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain(token);
  });
});
