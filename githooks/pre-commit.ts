const tsPattern = /\.(?:[cm]?[jt]s|tsx)$/;

if (import.meta.main) {
  process.exit(main());
}

function main(): number {
  const top = git(["rev-parse", "--show-toplevel"]);
  if (top.code !== 0) {
    return top.code;
  }
  const root = top.out.trim();
  if (root === "") {
    return 1;
  }
  const staged = listStaged(root);
  const tsFiles = staged.filter((file) => tsPattern.test(file));
  if (tsFiles.length > 0) {
    const lint = run(root, [
      "bun",
      "./node_modules/oxlint/bin/oxlint",
      ...tsFiles,
    ]);
    if (lint !== 0) {
      return lint;
    }
    const fmt = run(root, ["bun", "fmt", "--no-script", "--check", ...tsFiles]);
    if (fmt !== 0) {
      return fmt;
    }
  }
  const check = run(root, ["bun", "check"]);
  if (check !== 0) {
    return check;
  }
  return run(root, ["bun", "test", "--parallel=1", "src", "scripts"]);
}

function listStaged(root: string): string[] {
  const diff = git(
    ["diff", "--cached", "--name-only", "--diff-filter=ACMR"],
    root,
  );
  if (diff.code !== 0) {
    return [];
  }
  return diff.out
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

function git(args: string[], cwd?: string): { code: number; out: string } {
  const run = Bun.spawnSync(["git", ...args], {
    cwd,
    stdout: "pipe",
    stderr: "pipe",
  });
  const out = new TextDecoder().decode(run.stdout);
  return { code: run.exitCode ?? 1, out };
}

function run(cwd: string, command: string[]): number {
  const proc = Bun.spawnSync(command, {
    cwd,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  return proc.exitCode ?? 1;
}
