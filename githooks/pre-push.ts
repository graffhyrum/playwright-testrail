if (import.meta.main) {
  process.exit(main());
}

function main(): number {
  const top = Bun.spawnSync(["git", "rev-parse", "--show-toplevel"], {
    stdout: "pipe",
    stderr: "pipe",
  });
  if ((top.exitCode ?? 1) !== 0) {
    return top.exitCode ?? 1;
  }
  const root = new TextDecoder().decode(top.stdout).trim();
  const vet = Bun.spawnSync(["bun", "run", "vet"], {
    cwd: root,
    stdin: "inherit",
    stdout: "inherit",
    stderr: "inherit",
  });
  return vet.exitCode ?? 1;
}
