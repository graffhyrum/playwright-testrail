import { describe, expect, test } from "bun:test";
import {
  assertIsArray,
  assertIsArrayType,
  assertIsDefined,
  assertIsNumber,
  assertIsType,
  assertString,
  isArray,
  isType,
} from "./assertions.ts";

type Person = { name: string; job: string };

describe("isType", () => {
  test("returns true when keys exist", () => {
    expect(isType<Person>({ name: "a", job: "b" }, ["name", "job"])).toBe(true);
  });

  test("returns false when a key is missing", () => {
    expect(isType<Person>({ name: "a" }, ["name", "job"])).toBe(false);
  });
});

describe("assertIsType", () => {
  test("narrows when valid", () => {
    const value: unknown = { name: "a", job: "b" };
    assertIsType<Person>(value, ["name", "job"]);
    expect(value.name).toBe("a");
  });

  test("throws when invalid", () => {
    const bad = { name: "a" };
    expect(() => assertIsType<Person>(bad, ["name", "job"])).toThrow(
      '"name": "a"',
    );
  });
});

describe("array assertions", () => {
  test("isArray and assertIsArray", () => {
    expect(isArray([1])).toBe(true);
    expect(isArray({})).toBe(false);
    assertIsArray([]);
  });

  test("assertIsArrayType", () => {
    assertIsArrayType<Person>([{ name: "a", job: "b" }], ["name", "job"]);
    expect(() =>
      assertIsArrayType<Person>([{ name: "a" }], ["name", "job"]),
    ).toThrow('"name": "a"');
  });
});

describe("assertIsDefined", () => {
  test("accepts defined values", () => {
    assertIsDefined(0, "zero");
    assertIsDefined("", "empty");
  });

  test("rejects null and undefined", () => {
    expect(() => assertIsDefined(undefined)).toThrow("not defined");
    expect(() => assertIsDefined(null)).toThrow();
  });
});

describe("scalar assertions", () => {
  test("assertIsNumber", () => {
    assertIsNumber(1);
    expect(() => assertIsNumber("1")).toThrow();
  });

  test("assertString", () => {
    assertString("ok");
    expect(() => assertString(1)).toThrow();
    expect(() => assertString(1, "custom")).toThrow("custom");
  });
});
