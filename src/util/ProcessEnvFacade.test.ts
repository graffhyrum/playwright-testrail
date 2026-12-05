import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import ProcessEnvFacade from "./ProcessEnvFacade.ts";

let envSnapshot: Record<string, string | undefined>;

beforeEach(() => {
  envSnapshot = { ...process.env };
});

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(envSnapshot)) {
    if (value !== undefined) process.env[key] = value;
  }
});

describe("ProcessEnvFacade", () => {
  test("getValueOrThrow returns set values", () => {
    process.env.TESTRAIL_HOST = "https://example.testrail.io";
    expect(ProcessEnvFacade.getValueOrThrow("TESTRAIL_HOST")).toBe(
      "https://example.testrail.io",
    );
  });

  test("getValueOrThrow throws when missing", () => {
    delete process.env.TESTRAIL_USERNAME;
    expect(() => ProcessEnvFacade.getValueOrThrow("TESTRAIL_USERNAME")).toThrow(
      "TESTRAIL_USERNAME",
    );
  });

  test("getValue and setValue round-trip", () => {
    ProcessEnvFacade.setValue("TESTRAIL_RUN_BASE_NAME", "prefix");
    expect(ProcessEnvFacade.getValue("TESTRAIL_RUN_BASE_NAME")).toBe("prefix");
  });
});
