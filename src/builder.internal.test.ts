import { describe, expect, mock, test } from "bun:test";
import TestRail from "@dlenroc/testrail";
import { exposeTestClientForCoverage } from "./builder.ts";

describe("testClient", () => {
  test("wraps authentication failures", async () => {
    const getCurrentUser = mock(() => Promise.reject(new Error("denied")));
    const client = {
      getCurrentUser,
    } as unknown as TestRail;
    await expect(exposeTestClientForCoverage(client)).rejects.toThrow(
      "authentication failed",
    );
  });
});
