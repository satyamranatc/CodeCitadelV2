/** Runs the terminal examples of the Git and DevOps notes on this computer, each in its own empty folder. What is shown is a real terminal: every command, and what it answered. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";

/** Everything above a line with only `%%` gets the folder ready, and isn't shown. */
export const splitSetup = (text: string): [setup: string, shown: string] => { const at = `\n${text}`.indexOf("\n%%\n"); return at < 0 ? ["", text] : [text.slice(0, Math.max(0, at - 1)), text.slice(at + 3)]; };

/** One entry for each whole command. A loop, or a line that ends in a backslash, belongs together. */
export function commandsOf(text: string): string[] {
  const out: string[] = []; let now: string[] = [];
  for (const l of text.split("\n")) {
    now.push(l); const all = now.join("\n"), doc = /<<-?\s*'?"?(\w+)/.exec(all);
    if (/\\$/.test(l) || (doc && !now.slice(1).some((x) => x.trim() === doc[1])) || spawnSync("bash", ["-n"], { input: all }).status !== 0) continue;
    if (all.trim()) out.push(all); now = [];
  }
  if (now.length) throw new Error(`This command never ends: ${now.join(" / ")}`);
  return out;
}

const MARK = "\u0001";
export function runShell(text: string, files: Record<string, string>): { out: string; error: string } {
  const [setup, shown] = splitSetup(text), dir = realpathSync(mkdtempSync(join(tmpdir(), "notes-"))), home = join(dir, "home"), work = join(home, "project");
  try {
    mkdirSync(work, { recursive: true });
    for (const [f, t] of Object.entries(files)) { mkdirSync(dirname(join(work, f)), { recursive: true }); writeFileSync(join(work, f), t); }
    // A clock that moves one minute with each commit, so the same commits get the same ids every time.
    writeFileSync(join(home, "start.sh"), `tick=1767240000\ngit() { tick=$((tick+60)); GIT_AUTHOR_DATE="$tick +0530" GIT_COMMITTER_DATE="$tick +0530" command git "$@"; }\n# Between two commands, without losing the $? of the first.\nsaid() { local s=$?; printf '${MARK}%s${MARK}' "$1"; return $s; }\n`);
    writeFileSync(join(home, ".gitconfig"), `[user]\n name = Asha Verma\n email = asha@example.com\n[init]\n defaultBranch = main\n[advice]\n detachedHead = false\n skippedCherryPicks = false\n[core]\n pager = cat\n editor = true\n[protocol "file"]\n allow = always\n`);
    // Docker looks for its Compose part in the home folder, and here that's an empty one.
    const compose = join(homedir(), ".docker/cli-plugins/docker-compose");
    if (existsSync(compose)) { mkdirSync(join(home, ".docker/cli-plugins"), { recursive: true }); symlinkSync(realpathSync(compose), join(home, ".docker/cli-plugins/docker-compose")); }
    const cmds = commandsOf(shown), program = [`. ${home}/start.sh`, setup && `{ ${setup}\n} >/dev/null 2>&1`, ...cmds.map((c, i) => `said ${i}\n${c}`)].filter(Boolean).join("\n");
    const r = spawnSync("bash", ["-c", `exec 2>&1\n${program}`], { cwd: work, encoding: "utf8", timeout: 20_000, env: { NODE_ENV: "production", HOME: home, PATH: process.env.PATH, LANG: "en_US.UTF-8", TZ: "Asia/Kolkata", GIT_CONFIG_NOSYSTEM: "1", TERM: "dumb" } });
    const parts = r.stdout.split(MARK), said = new Map<number, string>(); for (let i = 1; i < parts.length; i += 2) said.set(Number(parts[i]), parts[i + 1] ?? "");
    const lines = cmds.filter((_, i) => said.has(i)).map((c, i) => [...c.split("\n").map((l, k) => (l.startsWith("#") && !k ? l : `${k ? "> " : "$ "}${l}`)), ...(said.get(i)!.trimEnd() ? [said.get(i)!.trimEnd()] : [])].join("\n"));
    // Nothing from the computer the notes were made on.
    return { out: lines.join("\n").replaceAll(work, "/home/asha/project").replaceAll(home, "/home/asha").replace(/bash: line \d+: /g, "bash: "), error: r.error ? String(r.error) : "" };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
