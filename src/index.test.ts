import { describe, expect, mock, test } from "bun:test";
import type { TestCase, TestResult } from "@playwright/test/reporter";

const create = mock(async () => ({
  updateRun: mock(async () => undefined),
  uploadAllResults: mock(async () => undefined),
  teardown: mock(async () => undefined),
}));

mock.module("./plugin.ts", () => ({
  TestRailPlugin: {
    getAllCaseIdsFromAnnotations: (
      annotations: Array<{ type: string; description?: string }>,
    ) => {
      const ids: number[] = [];
      for (const a of annotations) {
        if (a.type === "test_id" && a.description?.startsWith("C")) {
          ids.push(Number(a.description.slice(1)));
        }
      }
      return ids;
    },
    create,
  },
}));

const TestRailReporter = (await import("./index.ts")).default;

function caseAnnotations(id: number) {
  return [{ type: "test_id", description: `C${id}` }];
}

describe("TestRailReporter", () => {
  test("skips TestRail when no annotations collected", async () => {
    const reporter = new TestRailReporter();
    await reporter.onEnd();
    expect(create).not.toHaveBeenCalled();
  });

  test("uploads when case annotations exist", async () => {
    create.mockClear();
    const reporter = new TestRailReporter();
    const testCase = {
      annotations: caseAnnotations(1),
    } as TestCase;
    const result = { status: "passed" } as TestResult;
    await reporter.onTestEnd(testCase, result);
    await reporter.onEnd();
    expect(create).toHaveBeenCalled();
  });
});
