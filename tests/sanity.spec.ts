import test, { expect } from "@playwright/test";

test("C1 - sanity", async () => {
  expect(true).toBeTruthy();
});

// C2 - C9
for (let i = 2; i < 10; i++) {
  test(`C${i} - test ${i} pass if even`, async () => {
    if (i % 2 !== 0) {
      test.fail();
    }
    expect(i % 2 === 0).toBeTruthy();
  });
}

// eslint-disable-next-line no-empty-pattern
test("C10 - test 10 flaky", async ({}, testInfo) => {
  if (testInfo.retry === 0) {
    test.fail();
  }
  expect(testInfo.retry).toEqual(1);
});
