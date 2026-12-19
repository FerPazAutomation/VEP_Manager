import { describe, expect, it } from "vitest";
import { Prisma } from "@prisma/client";

describe("Organization model (schema contract)", () => {
  it("exposes organizations as a Prisma model name", () => {
    expect(Prisma.ModelName.Organization).toBe("Organization");
  });
});
