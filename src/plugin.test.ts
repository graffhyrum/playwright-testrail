import {
  afterEach,
  beforeEach,
  describe,
  expect,
  mock,
  spyOn,
  test,
} from "bun:test";
import TestRailReporter from "./index.ts";
import type { TestCase, TestResult } from "@playwright/test/reporter";
import fs from "node:fs";
import path from "node:path";

const getCurrentUser = mock(() =>
  Promise.resolve({ id: 1, name: "u", email: "e@example.com" }),
);
const getRun = mock(() =>
  Promise.resolve({ id: 5, name: "run", url: "https://tr/r/5" }),
);
const addRun = mock(() =>
  Promise.resolve({ id: 5, name: "run", url: "https://tr/r/5" }),
);

let updateRunCalls: Array<{ runId: number; payload: { case_ids: number[] } }> =
  [];
let invalidOn: number[] = [];
let closeRunCalls: number[] = [];

const updateRun = mock(
  async (runId: number, payload: { case_ids: number[] }) => {
    updateRunCalls.push({ runId, payload });
    const bad = payload.case_ids.some((id) => invalidOn.includes(id));
    if (bad) throw new Error("invalid case");
  },
);

const getTests = mock(async () => [{ case_id: 1 }]);
const addResultsForCases = mock(async () => [{ id: 10, case_id: 2 }]);
const addAttachmentToResult = mock(async () => undefined);
const closeRun = mock(async (runId: number) => {
  closeRunCalls.push(runId);
});

mock.module("@dlenroc/testrail", () => ({
  default: class TestRail {
    constructor(_opts: unknown) {}
    getCurrentUser = getCurrentUser;
    getRun = getRun;
    addRun = addRun;
    updateRun = updateRun;
    getTests = getTests;
    addResultsForCases = addResultsForCases;
    addAttachmentToResult = addAttachmentToResult;
    closeRun = closeRun;
  },
}));

const { TestRailPlugin } = await import("./plugin.ts");
const { testrailBuilder } = await import("./builder.ts");

function testCase(overrides: Partial<TestCase> = {}): TestCase {
  return {
    title: "title",
    annotations: [annotation("C2")],
    expectedStatus: "passed",
    titlePath: () => ["file", "env", "title"],
    ...overrides,
  } as TestCase;
}

function testResult(overrides: Partial<TestResult> = {}): TestResult {
  return {
    status: "passed",
    errors: [],
    stderr: "",
    stdout: "",
    retry: 0,
    attachments: [],
    ...overrides,
  } as TestResult;
}

function annotation(caseRef: string) {
  return { type: "test_id", description: caseRef };
}

let envSnapshot: Record<string, string | undefined>;

beforeEach(() => {
  envSnapshot = { ...process.env };
  process.env.TESTRAIL_HOST = "https://example.testrail.io";
  process.env.TESTRAIL_USERNAME = "user";
  process.env.TESTRAIL_PASSWORD = "key";
  process.env.TESTRAIL_PROJECT_ID = "1";
  delete process.env.TESTRAIL_RUN_ID;
  updateRunCalls = [];
  invalidOn = [];
  closeRunCalls = [];
  updateRun.mockClear();
  addResultsForCases.mockClear();
  addAttachmentToResult.mockClear();
  getRun.mockClear();
  addRun.mockClear();
  getCurrentUser.mockImplementation(() =>
    Promise.resolve({ id: 1, name: "u", email: "e@example.com" }),
  );
});

afterEach(() => {
  for (const key of Object.keys(process.env)) delete process.env[key];
  for (const [key, value] of Object.entries(envSnapshot)) {
    if (value !== undefined) process.env[key] = value;
  }
});

describe("testrailBuilder", () => {
  test("initializeRun creates a run without TESTRAIL_RUN_ID", async () => {
    const builder = testrailBuilder();
    const client = builder.initializeClient();
    await Promise.resolve();
    const run = await builder.initializeRun(client);
    expect(addRun).toHaveBeenCalled();
    expect(run.id).toBe(5);
  });

  test("initializeRun loads an existing run when TESTRAIL_RUN_ID is set", async () => {
    process.env.TESTRAIL_RUN_ID = "5";
    const builder = testrailBuilder();
    const client = builder.initializeClient();
    const run = await builder.initializeRun(client);
    expect(getRun).toHaveBeenCalled();
    expect(run.url).toBe("https://tr/r/5");
  });

  test("uses TESTRAIL_RUN_BASE_NAME when creating a run", async () => {
    delete process.env.TESTRAIL_RUN_ID;
    process.env.TESTRAIL_RUN_BASE_NAME = "Custom prefix";
    const builder = testrailBuilder();
    const client = builder.initializeClient();
    await builder.initializeRun(client);
    expect(addRun).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        name: expect.stringContaining("Custom prefix"),
      }),
    );
  });
});

describe("TestRailPlugin.getAllCaseIdsFromAnnotations", () => {
  test("parses C-prefixed ids", () => {
    expect(
      TestRailPlugin.getAllCaseIdsFromAnnotations([
        annotation("C42"),
        { type: "other", description: "x" },
      ]),
    ).toEqual([42]);
  });

  test("ignores invalid numbers", () => {
    expect(
      TestRailPlugin.getAllCaseIdsFromAnnotations([
        { type: "test_id", description: "Cx" },
      ]),
    ).toEqual([]);
  });
});

describe("TestRailPlugin integration", () => {
  test("updateRun strips invalid case ids recursively", async () => {
    invalidOn = [99];
    const plugin = await TestRailPlugin.create();
    await plugin.updateRun([2, 99]);
    const last = updateRunCalls.at(-1);
    expect(last?.payload.case_ids).not.toContain(99);
  });

  test("findInvalidCases returns empty input unchanged", async () => {
    const plugin = await TestRailPlugin.create();
    const finder = plugin as unknown as {
      findInvalidCases(caseIds: number[]): Promise<number[]>;
    };
    await expect(finder.findInvalidCases([])).resolves.toEqual([]);
  });

  test("uploadAllResults maps status and uploads attachments on failure", async () => {
    const dir = fs.mkdtempSync(path.join(process.cwd(), "tr-attach-"));
    const file = path.join(dir, "shot.png");
    fs.writeFileSync(file, "bytes");
    const plugin = await TestRailPlugin.create();
    await plugin.updateRun([2]);
    await plugin.uploadAllResults([
      {
        testCase: testCase(),
        testResult: testResult({
          status: "failed",
          attachments: [{ name: "shot", contentType: "image/png", path: file }],
        }),
      },
    ]);
    expect(addResultsForCases).toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(addAttachmentToResult).toHaveBeenCalled();
    fs.rmSync(dir, { force: true, recursive: true });
  });

  test("covers additional result statuses", async () => {
    const plugin = await TestRailPlugin.create();
    await plugin.updateRun([2, 3]);
    await plugin.uploadAllResults([
      {
        testCase: testCase({
          annotations: [annotation("C3")],
          expectedStatus: "passed",
        }),
        testResult: testResult({ status: "passed" }),
      },
      {
        testCase: testCase({
          annotations: [annotation("C31")],
          expectedStatus: "failed",
        }),
        testResult: testResult({ status: "passed" }),
      },
      {
        testCase: testCase({
          annotations: [annotation("C4")],
          expectedStatus: "passed",
        }),
        testResult: testResult({ status: "failed", error: { message: "x" } }),
      },
      {
        testCase: testCase({ annotations: [annotation("C5")] }),
        testResult: testResult({ status: "skipped" }),
      },
      {
        testCase: testCase({ annotations: [annotation("C6")] }),
        testResult: testResult({ status: "timedOut" }),
      },
      {
        testCase: testCase({ annotations: [annotation("C7")] }),
        testResult: testResult({ status: "interrupted" }),
      },
    ]);
    expect(addResultsForCases).toHaveBeenCalled();
  });

  test("teardown closes run when CI is true", async () => {
    process.env.CI = "true";
    const plugin = await TestRailPlugin.create();
    await plugin.teardown();
    expect(closeRunCalls).toEqual([5]);
  });

  test("closeRun delegates to client", async () => {
    const plugin = await TestRailPlugin.create();
    await plugin.closeRun(77);
    expect(closeRunCalls).toContain(77);
  });

  test("skips attachment upload when results are missing", async () => {
    addResultsForCases.mockImplementationOnce(
      async () =>
        undefined as unknown as Awaited<ReturnType<typeof addResultsForCases>>,
    );
    const plugin = await TestRailPlugin.create();
    await plugin.uploadAllResults([
      {
        testCase: testCase(),
        testResult: testResult({ status: "failed" }),
      },
    ]);
    expect(addAttachmentToResult).not.toHaveBeenCalled();
  });

  test("handles missing attachment paths and upload retries", async () => {
    let uploadAttempts = 0;
    addAttachmentToResult.mockImplementation(async () => {
      uploadAttempts += 1;
      if (uploadAttempts === 1) throw new Error("transient");
    });
    const dir = fs.mkdtempSync(path.join(process.cwd(), "tr-attach-"));
    const file = path.join(dir, "retry.png");
    fs.writeFileSync(file, "bytes");
    const plugin = await TestRailPlugin.create();
    await plugin.uploadAllResults([
      {
        testCase: testCase(),
        testResult: testResult({
          status: "failed",
          errors: [{ message: String.raw`\u001b[31mfail\u001b[m` }],
          attachments: [
            { name: "missing", contentType: "text/plain" },
            { name: "retry", contentType: "image/png", path: file },
          ],
        }),
      },
    ]);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(uploadAttempts).toBe(2);
    fs.rmSync(dir, { force: true, recursive: true });
  });

  test("maps expected failure to failed status", async () => {
    const plugin = await TestRailPlugin.create();
    await plugin.uploadAllResults([
      {
        testCase: testCase({
          annotations: [annotation("C8")],
          expectedStatus: "failed",
        }),
        testResult: testResult({ status: "failed" }),
      },
    ]);
    expect(addResultsForCases).toHaveBeenCalledWith(
      5,
      expect.objectContaining({
        results: expect.arrayContaining([
          expect.objectContaining({ status_id: 5 }),
        ]),
      }),
    );
  });

  test("logs when attachment upload exhausts retries", async () => {
    addAttachmentToResult.mockImplementation(async () => {
      throw new Error("permanent");
    });
    const dir = fs.mkdtempSync(path.join(process.cwd(), "tr-attach-"));
    const file = path.join(dir, "fail.png");
    fs.writeFileSync(file, "bytes");
    const plugin = await TestRailPlugin.create();
    await plugin.uploadAllResults([
      {
        testCase: testCase(),
        testResult: testResult({
          status: "failed",
          attachments: [{ name: "fail", contentType: "image/png", path: file }],
        }),
      },
    ]);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(addAttachmentToResult).toHaveBeenCalled();
    fs.rmSync(dir, { force: true, recursive: true });
  });
});

describe("TestRailReporter", () => {
  test("skips TestRail when no annotations collected", async () => {
    const createSpy = spyOn(TestRailPlugin, "create");
    const reporter = new TestRailReporter();
    await reporter.onEnd();
    expect(createSpy).not.toHaveBeenCalled();
    createSpy.mockRestore();
  });

  test("uploads when case annotations exist", async () => {
    const createSpy = spyOn(TestRailPlugin, "create").mockResolvedValue({
      updateRun: mock(async () => undefined),
      uploadAllResults: mock(async () => undefined),
      teardown: mock(async () => undefined),
    } as unknown as Awaited<ReturnType<typeof TestRailPlugin.create>>);
    const reporter = new TestRailReporter();
    await reporter.onTestEnd(
      testCase({ annotations: [annotation("C1")] }),
      testResult(),
    );
    await reporter.onEnd();
    expect(createSpy).toHaveBeenCalled();
    createSpy.mockRestore();
  });
});
