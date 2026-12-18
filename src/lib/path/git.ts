/** A small Git that runs in the page. It keeps real rules (three places, parents, pointers, merges), and leaves out everything a beginner never meets. */
type Tree = Record<string, string>;
export interface Commit { id: string; msg: string; parents: string[]; tree: Tree; n: number }
export interface Repo {
  ready: boolean; files: Tree; index: Tree; commits: Record<string, Commit>; branches: Record<string, string>; head: { on: string } | { at: string }; tags: Record<string, string>;
  /** What the other computer, "origin", has. Null until one is connected. `seen` is what we last heard of it. */
  remote: Record<string, string> | null; seen: Record<string, string>; merging: string | null; stash: Tree[]; moves: string[]; n: number;
  /** A search for the commit that broke something. `first` is the answer, and it stays after `git bisect reset`. */
  bisect?: { on: string | null; from: string; bad?: string; good: string[]; over?: boolean }; first?: string;
}
export const empty = (): Repo => ({ ready: false, files: {}, index: {}, commits: {}, branches: {}, head: { on: "main" }, tags: {}, remote: null, seen: {}, merging: null, stash: [], moves: [], n: 0 });

const hash = (s: string) => { let a = 0x811c9dc5, b = 0x1234567; for (const c of s) { a = Math.imul(a ^ c.charCodeAt(0), 0x01000193) >>> 0; b = Math.imul(b ^ a, 0x5bd1e995) >>> 0; } return ((a.toString(16) + b.toString(16)).padStart(12, "0")).slice(0, 7); };
export const headId = (r: Repo): string | undefined => ("on" in r.head ? r.branches[r.head.on] : r.head.at);
export const branchOf = (r: Repo) => ("on" in r.head ? r.head.on : null);
const treeOf = (r: Repo, id?: string): Tree => (id ? r.commits[id]!.tree : {});
const same = (a: Tree, b: Tree) => { const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((f) => a[f] === b[f]); };
/** Every commit that can be reached from here, itself included. */
export function past(r: Repo, id?: string) { const out = new Set<string>(), todo = id ? [id] : []; while (todo.length) { const c = todo.pop()!; if (out.has(c)) continue; out.add(c); todo.push(...r.commits[c]!.parents); } return out; }
const byAge = (r: Repo, ids: Iterable<string>) => [...ids].map((i) => r.commits[i]!).sort((a, b) => b.n - a.n);
/** The newest commit both sides have. */
const base = (r: Repo, a: string, b: string) => { const of = past(r, a); return byAge(r, [...past(r, b)].filter((x) => of.has(x)))[0]?.id; };
const ignored = (r: Repo, f: string) => (r.files[".gitignore"] ?? "").split("\n").map((l) => l.trim()).filter(Boolean).some((p) => p === f || (p.endsWith("/") && f.startsWith(p)) || (p.startsWith("*") && f.endsWith(p.slice(1))));

export interface FileState { name: string; staged: "new" | "changed" | "deleted" | null; work: "new" | "changed" | "deleted" | null; clash: boolean }
export function status(r: Repo): FileState[] {
  const h = treeOf(r, headId(r)), names = [...new Set([...Object.keys(h), ...Object.keys(r.index), ...Object.keys(r.files)])].sort();
  const diff = (a?: string, b?: string) => (a === b ? null : a === undefined ? "new" as const : b === undefined ? "deleted" as const : "changed" as const);
  return names.filter((f) => !(f in h) && !(f in r.index) ? !ignored(r, f) : true).map((f) => ({ name: f, staged: diff(h[f], r.index[f]), work: diff(r.index[f], r.files[f]), clash: Boolean(r.merging) && (r.files[f] ?? "").includes("<<<<<<<") }));
}
const dirty = (r: Repo) => status(r).some((f) => f.staged || (f.work && f.work !== "new"));

export class GitError extends Error {}
const no = (s: string): never => { throw new GitError(s); };
function find(r: Repo, ref = "HEAD"): string {
  const log = /^HEAD@\{(\d+)\}$/.exec(ref);
  if (log) return r.moves[Number(log[1])]?.slice(0, 7) ?? no(`fatal: log for 'HEAD' only has ${r.moves.length} entries`);
  const m = ref.match(/^(.+?)(\^+|~\d*)?$/)!, back = !m[2] ? 0 : m[2].startsWith("^") ? m[2].length : Number(m[2].slice(1) || 1), name = m[1]!;
  let id = name === "HEAD" ? headId(r) : (r.branches[name] ?? r.tags[name] ?? (name.startsWith("origin/") ? r.seen[name.slice(7)] : undefined) ?? (name.length > 3 ? Object.keys(r.commits).find((c) => c.startsWith(name)) : undefined));
  for (let i = 0; i < back && id; i++) id = r.commits[id]!.parents[0];
  return id ?? no(`fatal: '${ref}' is not a commit, branch or tag here`);
}
function move(r: Repo, id: string, why: string) { if ("on" in r.head) r.branches[r.head.on] = id; else r.head = { at: id }; r.moves.unshift(`${id} ${why}`); }
function save(r: Repo, msg: string, parents: string[], tree: Tree) { const n = r.n++, id = hash(`${n}${msg}${parents.join()}${JSON.stringify(tree)}`); r.commits[id] = { id, msg, parents, tree: { ...tree }, n }; return id; }
const show = (r: Repo, id: string) => { r.files = { ...Object.fromEntries(Object.entries(r.files).filter(([f]) => !(f in r.index))), ...treeOf(r, id) }; r.index = { ...treeOf(r, id) }; };

/** Takes two sides and the point where they parted. A file that only one side changed is easy. One that both changed differently is a conflict. */
function join(b: Tree, ours: Tree, theirs: Tree, name: string) {
  const tree: Tree = {}, clash: string[] = [];
  for (const f of new Set([...Object.keys(ours), ...Object.keys(theirs)])) {
    const o = ours[f], t = theirs[f], was = b[f], take = o === t || t === was ? o : o === was ? t : undefined;
    if (o === t || t === was || o === was) { if (take !== undefined) tree[f] = take; } else { tree[f] = `<<<<<<< HEAD\n${o ?? ""}\n=======\n${t ?? ""}\n>>>>>>> ${name}`; clash.push(f); }
  }
  return { tree, clash };
}
function merge(r: Repo, ref: string) {
  const theirs = find(r, ref), ours = headId(r) ?? no("fatal: nothing to merge into yet");
  if (r.merging) no("error: You are in the middle of a merge. Finish it with git commit."); if (dirty(r)) no("error: Your local changes would be overwritten by merge. Commit or stash them first.");
  if (past(r, ours).has(theirs)) return "Already up to date.";
  if (past(r, theirs).has(ours)) { show(r, theirs); move(r, theirs, `merge ${ref}: Fast-forward`); return `Updating ${ours}..${theirs}\nFast-forward`; }
  const b = base(r, ours, theirs), { tree, clash } = join(treeOf(r, b), treeOf(r, ours), treeOf(r, theirs), ref);
  r.files = { ...r.files, ...tree };
  if (clash.length) { for (const f of Object.keys(tree)) if (!clash.includes(f)) r.index[f] = tree[f]!; r.merging = theirs; return `${clash.map((f) => `CONFLICT (content): Merge conflict in ${f}`).join("\n")}\nAutomatic merge failed; fix conflicts and then commit the result.`; }
  r.index = { ...tree }; move(r, save(r, `Merge branch '${ref}'`, [ours, theirs], tree), `merge ${ref}`); return "Merge made by the 'ort' strategy.";
}
/** Puts the change one commit made on top of where we are. */
function copy(r: Repo, c: Commit, msg = c.msg) {
  const { tree, clash } = join(treeOf(r, c.parents[0]), treeOf(r, headId(r)), c.tree, c.id);
  if (clash.length) no(`error: could not apply ${c.id}... ${c.msg}\nBoth sides changed ${clash.join(", ")}. This small Git stops here, so nothing was changed.`);
  const id = save(r, msg, [headId(r)!], tree); show(r, id); return id;
}
function undoOf(r: Repo, c: Commit) {
  const { tree, clash } = join(c.tree, treeOf(r, headId(r)), treeOf(r, c.parents[0]), `parent of ${c.id}`);
  for (const f of Object.keys(c.tree)) if (!(f in treeOf(r, c.parents[0])) && treeOf(r, headId(r))[f] === c.tree[f]) delete tree[f];
  if (clash.length) no(`error: could not revert ${c.id}... ${c.msg}`);
  return tree;
}
const words = (s: string) => [...s.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]!);
export const COMMANDS = "init, status, add, commit, log, diff, show, blame, restore, branch, switch, merge, rebase, cherry-pick, reset, revert, stash, tag, reflog, bisect, remote, push, fetch, pull";

/** Runs one line. The repository given is never changed; the new one comes back with what Git would print. */
export function type(repo: Repo, line: string): { repo: Repo; out: string; bad?: boolean } {
  const r = structuredClone(repo);
  try { return { repo: r, out: run(r, line.trim().replace(/[“”]/g, '"').replace(/[‘’]/g, "'")) }; } catch (e) { if (e instanceof GitError) return { repo, out: e.message, bad: true }; throw e; }
}
function run(r: Repo, line: string): string {
  const write = line.match(/^echo\s+(?:"([^"]*)"|'([^']*)'|(.*?))\s*(>>?)\s*(\S+)$/);
  if (write) { const text = (write[1] ?? write[2] ?? write[3]!).replaceAll("\\n", "\n"), f = write[5]!; r.files[f] = write[4] === ">>" && r.files[f] ? `${r.files[f]}\n${text}` : text; return ""; }
  const [cmd = "", sub = "", ...a] = words(line), all = [sub, ...a], has = (...f: string[]) => f.some((x) => a.includes(x)), rest = a.filter((x) => !x.startsWith("-"));
  if (cmd === "ls") return Object.keys(r.files).sort().join("  ");
  if (cmd === "cat") return r.files[sub] ?? no(`cat: ${sub}: No such file or directory`);
  if (cmd === "touch") { for (const f of all.filter(Boolean)) r.files[f] ??= ""; return ""; }
  if (cmd === "rm") { if (!(sub in r.files)) no(`rm: ${sub}: No such file or directory`); delete r.files[sub]; return ""; }
  // Not a real command: somebody else on the team sends work to origin.
  if (cmd === "teammate") return teammate(r, sub, a.join(" "));
  if (cmd !== "git") return no(cmd ? `command not found: ${cmd}. Here you can use git, ls, cat, touch, rm and echo "text" > file` : "");
  if (sub === "init") { if (r.ready) return "Reinitialized existing Git repository"; r.ready = true; return "Initialized empty Git repository in project/.git/"; }
  if (!sub || sub === "help" || sub === "--help") return `This small Git knows: ${COMMANDS}.`;
  if (!r.ready) no("fatal: not a git repository. Start one with git init");
  const here = headId(r), on = branchOf(r);
  switch (sub) {
    case "status": {
      const s = status(r), staged = s.filter((f) => f.staged && !f.clash), work = s.filter((f) => f.work && f.work !== "new" && !f.clash), fresh = s.filter((f) => f.work === "new" && !f.clash), clash = s.filter((f) => f.clash), w = { new: "new file:   ", changed: "modified:   ", deleted: "deleted:    " };
      const up = on ? r.seen[on] : undefined, ahead = up && here ? [...past(r, here)].filter((c) => !past(r, up).has(c)).length : 0, behind = up && here ? [...past(r, up)].filter((c) => !past(r, here).has(c)).length : 0;
      return [on ? `On branch ${on}` : `HEAD detached at ${here}`, up && (ahead && behind ? `Your branch and 'origin/${on}' have diverged.` : ahead ? `Your branch is ahead of 'origin/${on}' by ${ahead} commit${ahead > 1 ? "s" : ""}.` : behind ? `Your branch is behind 'origin/${on}' by ${behind} commit${behind > 1 ? "s" : ""}.` : `Your branch is up to date with 'origin/${on}'.`), !here && "No commits yet", r.merging && (clash.length ? "You have unmerged paths." : "All conflicts fixed but you are still merging."),
        clash.length && `Unmerged paths:\n${clash.map((f) => `  both modified:   ${f.name}`).join("\n")}`, staged.length && `Changes to be committed:\n${staged.map((f) => `  ${w[f.staged!]}${f.name}`).join("\n")}`, work.length && `Changes not staged for commit:\n${work.map((f) => `  ${w[f.work!]}${f.name}`).join("\n")}`, fresh.length && `Untracked files:\n${fresh.map((f) => `  ${f.name}`).join("\n")}`,
        !staged.length && !work.length && !fresh.length && !clash.length && "nothing to commit, working tree clean"].filter(Boolean).join("\n");
    }
    case "add": {
      if (!a.length) no("Nothing specified, nothing added.\nMaybe you wanted to say 'git add .'?");
      const every = has(".", "-A", "--all"), names = every ? status(r).filter((f) => f.work).map((f) => f.name) : rest;
      for (const f of names) { if (f in r.files) { if (!(f in r.index) && ignored(r, f)) no(`The following paths are ignored by one of your .gitignore files:\n${f}`); r.index[f] = r.files[f]!; } else if (f in r.index) delete r.index[f]; else no(`fatal: pathspec '${f}' did not match any files`); }
      return "";
    }
    case "commit": {
      const flag = a.find((x) => /^-[a-z]*m$/.test(x)), msg = flag ? a[a.indexOf(flag) + 1] : undefined, amend = has("--amend"), old = here ? r.commits[here]! : null;
      if (flag?.includes("a") || has("-a")) for (const f of status(r)) if (f.work === "changed") r.index[f.name] = r.files[f.name]!; else if (f.work === "deleted") delete r.index[f.name];
      if (!msg && !(amend && has("--no-edit")) && !r.merging) no('Write a message: git commit -m "What this change does"');
      if (r.merging) { const left = Object.entries(r.index).concat(Object.entries(r.files)).filter(([f, t]) => t.includes("<<<<<<<") || (r.files[f]?.includes("<<<<<<<"))); if (left.length) no(`error: Committing is not possible because you have unmerged files: ${[...new Set(left.map((l) => l[0]))].join(", ")}`); if (status(r).some((f) => f.work && f.work !== "new")) no("error: Mark the conflict as solved first: git add <file>"); }
      else if (!amend && same(r.index, treeOf(r, here))) no(status(r).some((f) => f.work) ? 'no changes added to commit (use "git add")' : "nothing to commit, working tree clean");
      if (amend && !old) no("fatal: You have nothing to amend.");
      const id = save(r, msg ?? (amend ? old!.msg : `Merge commit '${r.merging}'`), amend ? old!.parents : [here, r.merging].filter((x): x is string => Boolean(x)), r.index);
      r.merging = null; move(r, id, `commit${amend ? " (amend)" : ""}: ${r.commits[id]!.msg}`); if (on && !(on in r.branches)) r.branches[on] = id;
      return `[${on ?? "detached HEAD"}${old ? "" : " (root-commit)"} ${id}] ${r.commits[id]!.msg}`;
    }
    case "log": {
      if (!here) no(`fatal: your current branch '${on}' does not have any commits yet`);
      const names = (id: string) => { const n = [...(here === id ? [on ? `HEAD -> ${on}` : "HEAD"] : []), ...Object.keys(r.branches).filter((b) => b !== on && r.branches[b] === id), ...Object.keys(r.seen).filter((b) => r.seen[b] === id).map((b) => `origin/${b}`), ...Object.keys(r.tags).filter((t) => r.tags[t] === id).map((t) => `tag: ${t}`)]; return n.length ? ` (${n.join(", ")})` : ""; };
      return byAge(r, past(r, here)).map((c) => has("--oneline") ? `${c.id}${names(c.id)} ${c.msg}` : `commit ${c.id}${names(c.id)}\n    ${c.msg}`).join("\n");
    }
    case "diff": { const st = has("--staged", "--cached"), from = st ? treeOf(r, here) : r.index, to = st ? r.index : r.files; return Object.keys({ ...from, ...(st ? to : {}) }).filter((f) => from[f] !== to[f]).map((f) => `--- ${f}\n${[...(from[f]?.split("\n").filter((l) => !to[f]?.split("\n").includes(l)).map((l) => `- ${l}`) ?? []), ...(to[f]?.split("\n").filter((l) => !from[f]?.split("\n").includes(l)).map((l) => `+ ${l}`) ?? [])].join("\n")}`).join("\n"); }
    case "show": { const c = r.commits[find(r, rest[0])]!, was = treeOf(r, c.parents[0]); return [`commit ${c.id}`, `    ${c.msg}`, ...Object.keys({ ...was, ...c.tree }).filter((f) => was[f] !== c.tree[f]).sort().map((f) => { const a = was[f]?.split("\n") ?? [], b = c.tree[f]?.split("\n") ?? []; return [`--- ${f}`, ...a.filter((l) => !b.includes(l)).map((l) => `- ${l}`), ...b.filter((l) => !a.includes(l)).map((l) => `+ ${l}`)].join("\n"); })].join("\n"); }
    case "blame": {
      const f = rest[0] ?? no("Which file? git blame <file>"), text = treeOf(r, here)[f] ?? no(`fatal: no such path '${f}' in HEAD`);
      // A line belongs to the oldest commit from which it has been there without a break.
      return text.split("\n").map((l, i) => { let id = here!; for (let p = r.commits[id]!.parents.find((x) => treeOf(r, x)[f]?.split("\n").includes(l)); p; p = r.commits[id]!.parents.find((x) => treeOf(r, x)[f]?.split("\n").includes(l))) id = p; return `${id} (${r.commits[id]!.msg}) ${i + 1}) ${l}`; }).join("\n");
    }
    case "bisect": return bisect(r, rest[0], rest.slice(1));
    case "restore": { if (!rest.length) no("fatal: you must specify path(s) to restore"); const h = treeOf(r, here); for (const f of rest[0] === "." ? Object.keys(r.index) : rest) { if (has("--staged")) { if (f in h) r.index[f] = h[f]!; else delete r.index[f]; } else if (f in r.index) r.files[f] = r.index[f]!; else no(`error: pathspec '${f}' did not match any file(s) known to git`); } return ""; }
    case "branch": {
      const kill = a.find((x) => /^-d$/i.test(x));
      if (kill) { const b = rest[0] ?? no("fatal: branch name required"); if (!r.branches[b]) no(`error: branch '${b}' not found`); if (b === on) no(`error: cannot delete branch '${b}' used by worktree`); if (kill === "-d" && !past(r, here).has(r.branches[b]!)) no(`error: the branch '${b}' is not fully merged`); delete r.branches[b]; return `Deleted branch ${b}.`; }
      if (!rest.length) return Object.keys(r.branches).sort().map((b) => `${b === on ? "*" : " "} ${b}`).join("\n");
      if (!here) no("fatal: not a valid object name: 'main'"); if (r.branches[rest[0]!]) no(`fatal: a branch named '${rest[0]}' already exists`); r.branches[rest[0]!] = rest[1] ? find(r, rest[1]) : here!; return "";
    }
    case "switch": case "checkout": {
      const make = has("-c", "-b"), b = rest[0] ?? no("fatal: missing branch name");
      if (make) { if (r.branches[b]) no(`fatal: a branch named '${b}' already exists`); if (rest[1]) { if (dirty(r)) no("error: Your local changes would be overwritten. Commit or stash them first."); const to = find(r, rest[1]); show(r, to); r.branches[b] = to; } else if (here) r.branches[b] = here; r.head = { on: b }; return `Switched to a new branch '${b}'`; }
      if (b === on) return `Already on '${b}'`;
      if (!r.branches[b] && r.seen[b]) r.branches[b] = r.seen[b]!;
      if (!r.branches[b] && sub === "switch" && !has("--detach")) no(`fatal: invalid reference: ${b}`);
      if (dirty(r)) no("error: Your local changes would be overwritten. Commit or stash them first.");
      const to = find(r, b); show(r, to); r.head = r.branches[b] ? { on: b } : { at: to }; r.moves.unshift(`${to} switch: moving to ${b}`); return r.branches[b] ? `Switched to branch '${b}'` : `HEAD is now at ${to}. You are on no branch.`;
    }
    case "merge": if (has("--abort")) { if (!r.merging) no("fatal: There is no merge to abort"); r.merging = null; show(r, here!); return ""; } return merge(r, rest[0] ?? no("Which branch? git merge <branch>"));
    case "rebase": {
      const onto = find(r, rest[0] ?? no("Onto which branch? git rebase <branch>")); if (dirty(r)) no("error: cannot rebase: You have unstaged changes."); if (past(r, here).has(onto)) return `Current branch ${on} is up to date.`;
      const mine = byAge(r, [...past(r, here)].filter((c) => !past(r, onto).has(c))).reverse().filter((c) => c.parents.length < 2);
      if (on) r.branches[on] = onto; else r.head = { at: onto }; show(r, onto); for (const c of mine) move(r, copy(r, c), `rebase: ${c.msg}`); return `Successfully rebased and updated refs/heads/${on}.`;
    }
    case "cherry-pick": { if (dirty(r)) no("error: your local changes would be overwritten by cherry-pick."); const c = r.commits[find(r, rest[0] ?? no("Which commit?"))]!, id = copy(r, c); move(r, id, `cherry-pick: ${c.msg}`); return `[${on} ${id}] ${c.msg}`; }
    case "reset": {
      if (rest.length && rest[0]! in r.index && !r.branches[rest[0]!]) return run(r, `git restore --staged ${rest.join(" ")}`);
      const to = find(r, rest[0]); move(r, to, `reset: moving to ${rest[0] ?? "HEAD"}`); r.merging = null; if (has("--soft")) return ""; if (has("--hard")) { show(r, to); return `HEAD is now at ${to} ${r.commits[to]!.msg}`; } r.index = { ...treeOf(r, to) }; return "Unstaged changes after reset";
    }
    case "revert": { if (dirty(r)) no("error: your local changes would be overwritten by revert."); const c = r.commits[find(r, rest[0] ?? no("Which commit?"))]!, id = save(r, `Revert "${c.msg}"`, [here!], undoOf(r, c)); show(r, id); move(r, id, `revert: ${c.msg}`); return `[${on} ${id}] Revert "${c.msg}"`; }
    case "stash": {
      if (rest[0] === "pop") { const s = r.stash.shift() ?? no("No stash entries found."); r.files = { ...r.files, ...s }; return "Dropped refs/stash@{0}"; }
      if (rest[0] === "list") return r.stash.map((_, i) => `stash@{${i}}: WIP on ${on}`).join("\n");
      if (!dirty(r)) return "No local changes to save"; r.stash.unshift(Object.fromEntries(status(r).filter((f) => (f.staged || f.work !== "new") && f.name in r.files && (f.staged || f.work)).map((f) => [f.name, r.files[f.name]!]))); show(r, here!); return `Saved working directory and index state WIP on ${on}`;
    }
    case "tag": if (!rest.length) return Object.keys(r.tags).join("\n"); r.tags[rest[0]!] = find(r, has("-m") ? "HEAD" : rest[1]); return "";
    case "reflog": return r.moves.map((m, i) => `${m.slice(0, 7)} HEAD@{${i}}: ${m.slice(8)}`).join("\n");
    case "remote": if (rest[0] === "add") { if (r.remote) no("error: remote origin already exists."); r.remote = {}; return ""; } return r.remote ? "origin  git@github.com:you/project.git" : "";
    case "push": {
      if (!r.remote) no("fatal: No configured push destination.\nConnect one first: git remote add origin <address>"); const b = rest[1] ?? on ?? no("fatal: You are not currently on a branch."), id = r.branches[b] ?? no(`error: src refspec ${b} does not match any`), there = r.remote![b];
      if (!r.seen[b] && !has("-u", "--set-upstream") && !rest[1]) no(`fatal: The current branch ${b} has no upstream branch.\nUse: git push -u origin ${b}`);
      if (there === id) return "Everything up-to-date"; if (there && !past(r, id).has(there) && !has("--force", "--force-with-lease", "-f")) no(`! [rejected]        ${b} -> ${b} (fetch first)\nerror: failed to push some refs. The remote contains work that you do not have.`);
      r.remote![b] = id; r.seen[b] = id; return `To github.com:you/project.git\n   ${b} -> ${b}`;
    }
    case "fetch": if (!r.remote) no("fatal: no remote repository specified"); { const news = Object.keys(r.remote!).filter((b) => r.seen[b] !== r.remote![b]); r.seen = { ...r.remote! }; return news.map((b) => `   ${b} -> origin/${b}`).join("\n"); }
    case "pull": { run(r, "git fetch"); const b = on ?? no("fatal: You are not currently on a branch."); if (!r.seen[b]) no(`There is no branch ${b} on origin.`); return has("--rebase") ? run(r, `git rebase origin/${b}`) : merge(r, `origin/${b}`); }
    default: return no(`git: '${sub}' is not known here. This small Git knows: ${COMMANDS}.`);
  }
}
/** Always looks at the one in the middle, so half of what is left falls away each time. */
function bisect(r: Repo, what = "", refs: string[] = []): string {
  const go = (id: string) => { show(r, id); r.head = { at: id }; };
  if (what === "start") { if (dirty(r)) no("error: Commit or stash your changes first."); r.bisect = { on: branchOf(r), from: headId(r) ?? no("fatal: no commits yet"), good: [] }; return "status: waiting for both good and bad commits"; }
  const b = r.bisect ?? no("Start with git bisect start");
  if (what === "reset") { go(b.from); if (b.on) r.head = { on: b.on }; delete r.bisect; return b.on ? `Switched to branch '${b.on}'` : ""; }
  if (what !== "good" && what !== "bad") no("Say git bisect good, git bisect bad, or git bisect reset");
  if (b.over) return "Found already. Go back with git bisect reset";
  const id = find(r, refs[0]); if (what === "bad") b.bad = id; else b.good.push(id);
  if (!b.bad || !b.good.length) return `status: waiting for ${b.bad ? "a good" : "a bad"} commit`;
  const fine = new Set(b.good.flatMap((g) => [...past(r, g)])), left = byAge(r, [...past(r, b.bad)].filter((c) => !fine.has(c))).reverse();
  if (!left.length) no("That can't be: the bad commit is older than the good one. Begin again with git bisect reset");
  if (left.length === 1) { b.over = true; r.first = left[0]!.id; return `${left[0]!.id} is the first bad commit\n    ${left[0]!.msg}`; }
  const next = left[Math.floor((left.length - 1) / 2)]!; go(next.id); return `Bisecting: ${left.length - 1} commit${left.length > 2 ? "s" : ""} left to look at\n[${next.id}] ${next.msg}`;
}
function teammate(r: Repo, file: string, text: string) {
  if (!r.remote) no("Connect origin first."); const at = r.remote!.main ?? no("Push main first."), id = save(r, `Update ${file}`, [at], { ...r.commits[at]!.tree, [file]: text }); r.remote!.main = id; return "";
}

/** Whether a task is done. Each condition is a few words, so a lesson can be written as plain data. */
export const reached = (r: Repo, goal: string[]) => goal.every((g) => {
  const [what = "", ...v] = g.split(":"), val = v.join(":"), here = headId(r), mine = here ? byAge(r, past(r, here)) : [], s = status(r);
  switch (what) {
    case "ready": return r.ready; case "commits": return mine.length >= Number(val); case "exactly": return mine.length === Number(val);
    case "staged": return s.some((f) => f.name === val && f.staged && !f.work); case "unstaged": return s.some((f) => f.name === val && !f.staged && f.work);
    case "clean": return r.ready && !r.merging && s.every((f) => !f.staged && !f.work); case "on": return branchOf(r) === val; case "branch": return val in r.branches; case "gone": return !(val in r.branches);
    case "has": return mine.some((c) => c.msg.includes(val)); case "hasnt": return !mine.some((c) => c.msg.includes(val)); case "joined": return Boolean(here && mine[0]!.parents.length === 2); case "straight": return mine.every((c) => c.parents.length < 2);
    case "file": return val in treeOf(r, here); case "nofile": return !(val in treeOf(r, here)); case "ignored": return val in r.files && ignored(r, val) && !(val in treeOf(r, here));
    case "pushed": return Boolean(r.remote && here && r.remote[val] === r.branches[val]); case "tag": return val in r.tags; case "tagged": { const [t = "", m] = val.split("="); return t in r.tags && r.commits[r.tags[t]!]!.msg === m; } case "found": return Boolean(r.first && r.commits[r.first]!.msg === val); case "searching": return Boolean(r.bisect); case "stashed": return r.stash.length > 0; case "unstashed": return r.stash.length === 0; case "merging": return Boolean(r.merging); case "remote": return Boolean(r.remote);
    default: throw new Error(`Unknown goal ${g}`);
  }
});

/** Where each commit is drawn: one step to the right for each, and a new row whenever the history splits. What only origin has stays hidden until it is fetched. */
export function layout(r: Repo) {
  const row: Record<string, number> = {}, taken = new Set<string>(); let rows = 0;
  const alive = new Set([headId(r), ...Object.values(r.branches), ...Object.values(r.tags), ...Object.values(r.seen)].flatMap((id) => [...past(r, id)])), there = new Set(Object.values(r.remote ?? {}).flatMap((id) => [...past(r, id)]));
  const list = Object.values(r.commits).filter((c) => alive.has(c.id) || !there.has(c.id)).sort((a, b) => a.n - b.n);
  return { list: list.map((c, i) => { const p = c.parents[0]; if (p && !taken.has(p)) { row[c.id] = row[p]!; taken.add(p); } else row[c.id] = rows++; return { ...c, x: i, y: row[c.id]!, alive: alive.has(c.id) }; }), rows };
}
