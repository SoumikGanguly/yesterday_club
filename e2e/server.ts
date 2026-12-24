import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
export default async function start() {
  const child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "-p",
      "3157",
      "-H",
      "127.0.0.1",
    ],
    { stdio: "inherit", windowsHide: true },
  );
  const stop = () => {
    child.kill();
  };
  for (let i = 0; i < 100; i++) {
    await delay(200);
    if (child.exitCode !== null) throw Error("Next server failed to start");
    if (
      await fetch("http://127.0.0.1:3157/account/bookshelf")
        .then((r) => r.ok)
        .catch(() => false)
    )
      return stop;
  }
  stop();
  throw Error("Next server timed out");
}
