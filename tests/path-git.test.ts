import { expect, test } from "vitest";
import { empty, headId, layout, reached, type, type Repo } from "@/lib/path/git";

const go = (lines: string[], from: Repo = empty()) => lines.reduce((r, l) => { const x = type(r, l); if (x.bad) throw new Error(`${l}: ${x.out}`); return x.repo; }, from);
const first = ["git init", 'echo "one" > a.txt', "git add .", 'git commit -m "First"'];

test("a change goes from the folder to the stage to the history", () => {
  let r = go(["git init", "touch a.txt"]); expect(reached(r, ["unstaged:a.txt"])).toBe(true); expect(type(r, 'git commit -m "x"').bad).toBe(true);
  r = go(["git add a.txt"], r); expect(reached(r, ["staged:a.txt"])).toBe(true); r = go(['git commit -m "First"'], r); expect(reached(r, ["exactly:1", "clean", "file:a.txt"])).toBe(true);
  expect(type(empty(), "git status").out).toContain("not a git repository");
});
test("branches fast-forward, merge with two parents, and clash only where both sides changed the same file", () => {
  const b = go([...first, "git switch -c blue", 'echo "b" > b.txt', "git add .", 'git commit -m "Blue"', "git switch main"]); expect(b.files["b.txt"]).toBeUndefined();
  expect(type(b, "git merge blue").out).toContain("Fast-forward");
  const two = go(['echo "c" > c.txt', "git add .", 'git commit -m "Main"', "git merge blue"], b); expect(reached(two, ["joined", "clean", "exactly:4", "file:b.txt", "file:c.txt"])).toBe(true);
  const c = go([...first, "git switch -c blue", 'echo "blue" > a.txt', 'git commit -am "Blue"', "git switch main", 'echo "red" > a.txt', 'git commit -am "Red"']), clash = type(c, "git merge blue"); expect(clash.out).toContain("CONFLICT");
  expect(type(clash.repo, 'git commit -m "x"').bad).toBe(true); const half = go(['echo "both" > a.txt'], clash.repo); expect(type(half, 'git commit -m "x"').bad).toBe(true);
  expect(reached(go(["git add a.txt", 'git commit -m "Solved"'], half), ["joined", "clean"])).toBe(true); expect(reached(go(["git merge --abort"], clash.repo), ["clean", "exactly:2"])).toBe(true);
});
test("rebase copies commits, reset moves the pointer, revert adds the opposite", () => {
  const b = go([...first, "git switch -c blue", 'echo "b" > b.txt', "git add .", 'git commit -m "Blue"', "git switch main", 'echo "c" > c.txt', "git add .", 'git commit -m "Main"', "git switch blue"]), old = headId(b), r = go(["git rebase main"], b);
  expect(headId(r)).not.toBe(old); expect(reached(r, ["straight", "exactly:3", "clean"])).toBe(true); expect(layout(r).list.find((c) => c.id === old)!.alive).toBe(false);
  expect(reached(go(["git reset --hard HEAD~1"], r), ["exactly:2", "nofile:b.txt"])).toBe(true); expect(reached(go(["git reset --soft HEAD~1"], r), ["staged:b.txt"])).toBe(true); expect(reached(go(["git reset HEAD~1"], r), ["unstaged:b.txt"])).toBe(true);
  expect(reached(go(["git revert HEAD"], r), ["exactly:4", "nofile:b.txt", "file:c.txt", "clean"])).toBe(true);
});
test("a push is refused when origin has work we don't", () => {
  const r = go([...first, "git remote add origin git@x", "git push -u origin main", "teammate b.txt hello", 'echo "c" > c.txt', "git add .", 'git commit -m "Mine"']);
  expect(type(r, "git push").out).toContain("rejected"); expect(reached(go(["git pull", "git push"], r), ["pushed:main", "joined", "file:b.txt"])).toBe(true); expect(reached(go(["git pull --rebase", "git push"], r), ["pushed:main", "straight"])).toBe(true);
});
test("stash, ignore, amend, cherry-pick, tag", () => {
  let r = go([...first, 'echo "two" > a.txt', "git stash"]); expect(reached(r, ["clean", "stashed"])).toBe(true); r = go(["git stash pop"], r); expect(reached(r, ["unstaged:a.txt", "unstashed"])).toBe(true);
  r = go(['echo "secret" > .env', 'echo ".env" > .gitignore', "git add .", 'git commit -m "Ignore"'], r); expect(reached(r, ["ignored:.env", "file:.gitignore"])).toBe(true); expect(type(r, "git add .env").bad).toBe(true);
  r = go(['git commit --amend -m "Better"', "git tag v1"], r); expect(reached(r, ["has:Better", "hasnt:Ignore", "exactly:2", "tag:v1"])).toBe(true);
});
test("show, blame and bisect find who changed what, and a branch can start at an older commit", () => {
  const say = (n: number, text: string, msg: string) => [`echo "${text}" > pay.js`, `echo "${n}" > step.txt`, "git add .", `git commit -m "${msg}"`];
  const r = go(["git init", ...say(1, "a = 1\\nb = 1", "One"), "git tag v1", ...say(2, "a = 1\\nb = 2", "Two"), ...say(3, "a = 1\\nb = 2", "Three"), ...say(4, "a = 9\\nb = 2", "Four"), ...say(5, "a = 9\\nb = 2", "Five")]);
  expect(type(r, "git blame pay.js").out.split("\n").map((l) => l.match(/\((\w+)\)/)![1])).toEqual(["Four", "Two"]); expect(type(r, "git show HEAD~1").out).toContain("- a = 1\n+ a = 9"); expect(type(r, "git blame no.js").bad).toBe(true);
  let b = go(["git bisect start", "git bisect bad", "git bisect good v1"], r); expect([reached(b, ["searching"]), b.files["step.txt"]]).toEqual([true, "3"]);
  for (let i = 0; i < 5 && !b.first; i++) b = go([b.files["pay.js"]!.startsWith("a = 9") ? "git bisect bad" : "git bisect good"], b);
  expect(reached(b, ["found:Four"])).toBe(true); b = go(["git bisect reset"], b); expect([reached(b, ["on:main", "exactly:5", "clean", "found:Four"]), reached(b, ["searching"])]).toEqual([true, false]);
  expect(type(r, "git bisect good").bad).toBe(true); expect(type(go(["git bisect start", "git bisect bad v1"], r), "git bisect good HEAD").bad).toBe(true);
  expect(reached(go(["git switch -c fix v1"], r), ["on:fix", "exactly:1", "clean"])).toBe(true); expect(reached(go(["git tag here HEAD~1"], r), ["tagged:here=Four"])).toBe(true);
});
