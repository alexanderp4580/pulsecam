import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const read = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const remote = read("remote", "get-url", "origin");
const revision = read("rev-parse", "--short", "HEAD");
if (read("status", "--porcelain")) throw new Error("Commit your changes before you publish.");

const site = mkdtempSync(join(tmpdir(), "pulsecam-site-"));
const git = (...args) => execFileSync("git", ["-C", site, ...args], { stdio: "inherit" });
try {
  cpSync("dist", site, { recursive: true });
  writeFileSync(join(site, ".nojekyll"), "");
  git("init", "-q", "-b", "gh-pages");
  git("config", "user.name", read("config", "user.name"));
  git("config", "user.email", read("config", "user.email"));
  git("config", "credential.helper", "!gh auth git-credential");
  git("add", "-A");
  git("commit", "-q", "-m", `Publish ${revision}`);
  git("push", "--force", remote, "gh-pages");
} finally {
  rmSync(site, { recursive: true, force: true });
}
