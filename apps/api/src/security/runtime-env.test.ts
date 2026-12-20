import { describe, expect, it } from "vitest";
import { cookieSecureForEnv, resolveLoginRateLimit } from "./runtime-env.js";

describe("cookieSecureForEnv", () => {
  it.each([
    ["local", false],
    ["e2e", false],
    ["production", true],
    ["test", true],
    [undefined, true],
  ] as const)("APP_ENV=%s → Secure=%s", (appEnv, expected) => {
    expect(cookieSecureForEnv(appEnv)).toBe(expected);
  });
});

describe("resolveLoginRateLimit", () => {
  it("acepta el override solo en e2e y test", () => {
    expect(resolveLoginRateLimit("e2e", "1000")).toEqual({ max: 1000, timeWindow: 15 * 60 * 1000 });
    expect(resolveLoginRateLimit("test", "50")).toEqual({ max: 50, timeWindow: 15 * 60 * 1000 });
  });

  it.each(["production", "local", "staging", undefined])("ignora el override si APP_ENV=%s", (appEnv) => {
    expect(resolveLoginRateLimit(appEnv, "1000")).toBeUndefined();
  });

  it("ignora un máximo inválido", () => {
    expect(resolveLoginRateLimit("e2e", "0")).toBeUndefined();
    expect(resolveLoginRateLimit("e2e", "abc")).toBeUndefined();
  });
});
