# Merge Conflicts
part: Work side by side
> Two people changed the same line. What Git is asking you, and how to answer.
---
## Why it happens
The word CONFLICT in capital letters looks like a car crash. It's nothing like that. It's a **question**: two of you changed the same place, and Git won't guess who's right.

::: class
Asha and Ravi both have a copy of the class timetable. Asha writes "Monday: Maths" in the first row, Ravi writes "Monday: Computer". The monitor puts the two sheets together. All other rows are easy. At Monday he stops and asks. He could toss a coin, but then nobody would trust him any more.
:::

Git asks only then. Different files, or places far apart in one file, are put together without a word.

```run
echo "<h1>My site</h1>" > index.html; git init --quiet; git add .; git commit --quiet -m "Start"; git switch --quiet -c title; echo "<h1>Learn to code</h1>" > index.html; git commit --quiet -am "Say what we do"; git switch --quiet main; echo "<h1>Welcome to Indore</h1>" > index.html; git commit --quiet -am "Say where we are"
%%
git merge title
git status
```

Read it again: *fix conflicts and run "git commit"*, and right below, *use "git merge --abort"*. Git tells you the way forward and the way out.

## Reading the marks
Git wrote both versions into the file, with three marks around them:

```run
echo "<h1>My site</h1>" > index.html; git init --quiet; git add .; git commit --quiet -m "Start"; git switch --quiet -c title; echo "<h1>Learn to code</h1>" > index.html; git commit --quiet -am "Say what we do"; git switch --quiet main; echo "<h1>Welcome to Indore</h1>" > index.html; git commit --quiet -am "Say where we are"; git merge title
%%
cat index.html
```

| Mark | Meaning |
|---|---|
| `<<<<<<< HEAD` | From here: **yours**, the branch you're standing on |
| `=======` | The fence between the two |
| `>>>>>>> title` | Up to here: **theirs**, what's coming in |

These are ordinary letters in your file. Nothing is broken. But a browser would show them, so they have to go.

**One setting makes this much easier.** With `zdiff3`, Git also shows what was there *before* you both changed it, and then it's often clear at once what each of you wanted:

```run
git config --global merge.conflictStyle zdiff3; echo "<h1>My site</h1>" > index.html; git init --quiet; git add .; git commit --quiet -m "Start"; git switch --quiet -c title; echo "<h1>Learn to code</h1>" > index.html; git commit --quiet -am "Say what we do"; git switch --quiet main; echo "<h1>Welcome to Indore</h1>" > index.html; git commit --quiet -am "Say where we are"; git merge title
%%
cat index.html
```

Switch it on once and for all: `git config --global merge.conflictStyle zdiff3`.

## Solving it, step by step
@art flow
{"items":[["1. Open the file","git status lists them under both modified"],["2. Decide","Yours, theirs, or something new made of both"],["3. Remove all three marks","Search for <<<<<<< to be sure"],["4. Run the app","Git checks text, not whether it works"],["5. git add","This file is solved"],["6. git commit","The merge is finished"]]}
Nearly always the right answer is a bit of both.
@end

```run
echo "<h1>My site</h1>" > index.html; git init --quiet; git add .; git commit --quiet -m "Start"; git switch --quiet -c title; echo "<h1>Learn to code</h1>" > index.html; git commit --quiet -am "Say what we do"; git switch --quiet main; echo "<h1>Welcome to Indore</h1>" > index.html; git commit --quiet -am "Say where we are"; git merge title
%%
echo "<h1>Learn to code in Indore</h1>" > index.html
git add index.html
git commit -m "Merge both titles"
git log --oneline --graph
```

Both ideas are in one title, and both people are happy.

### In VS Code
Open the file, and above each conflict you see small links:

| Link | What it does |
|---|---|
| **Accept Current Change** | Keeps yours (HEAD) |
| **Accept Incoming Change** | Keeps theirs |
| **Accept Both Changes** | Puts both, one below the other |
| **Resolve in Merge Editor** | Three windows: theirs, yours and the result |

"Accept both" is tempting, and often wrong: now the page has two headings. Read the result.

### When one side is simply right
Take the whole file from one side:

```bash
git checkout --ours package-lock.json
git checkout --theirs index.html
git add .
```

### I want out
```bash
git merge --abort
```
Everything is as it was before the merge. Drink some water and try again.

::: mistake
Deleting your colleague's part because you don't understand it. The merge goes through, and a week later their feature is gone, without any error. If you aren't sure, *ask the person*. `git log --merge` shows which commits are fighting.
:::

## No conflict, and still broken
Git only compares text. Asha renames a function from `total()` to `sum()`. Ravi, on his branch, adds a new line that calls `total()`. Different places, so no conflict. And the app crashes.

That's why the tests run after every merge, and why chapter 7 lets a machine do it.

## How to have fewer of them
- **Short branches.** Two days, not two months.
- **Bring `main` into your branch often.** Ten small conflicts are easier than one giant.
- **One formatter for everyone**, such as Prettier. Otherwise you fight about spaces.
- **Say it.** "I'm rebuilding the header today" saves an hour.
- For `package-lock.json`, never solve it by hand. Take one side, run `npm install`, and add the result.

Does the same conflict come back again and again? `git config --global rerere.enabled true`. Git remembers your answer, and gives it by itself the next time.

## Pocket card
| I want to | Command |
|---|---|
| See what's open | `git status` |
| Say: solved | `git add file` |
| Finish | `git commit` |
| Cancel | `git merge --abort` |
| Take mine, take theirs | `git checkout --ours file`, `--theirs file` |
| Any marks left? | `git diff --check` |

### A "stupid" question: did I do something wrong if there's a conflict?
No. It means that two people cared about the same line. Git is being polite and asks instead of guessing. *Jhagda nahi, sawaal hai.*

## Check yourself
::: ask Two people change different lines, far apart, in the same file. Conflict?
No. Git puts both in. Only the same place, or lines right next to each other, lead to a question.
:::
::: ask Between <<<<<<< HEAD and ======= stands whose version?
Yours, from the branch you're on. Below the fence stands the incoming one.
:::
::: ask You committed, and now >>>>>>> title is on your website. What happened?
You ran `git add` without removing the marks. Git believes you. Fix the file and commit again, and next time run `git diff --check` before.
:::
::: ask Interview: how do you solve a merge conflict?
I look at `git status`, open each file, understand what both sides wanted, write the right version, remove the marks, run the tests, then `git add` and `git commit`. If I'm not sure about the other side, I ask its author.
:::
::: try Make a conflict on purpose, all alone, and solve it.
Commit a file. Make a branch and change line 1. Go back to main, change line 1 differently, and merge. After three rounds you won't be afraid any more.
:::

::: remember
A conflict is a question, not an error. Read both sides, write what's right, remove the marks, run it, add, commit. And `--abort` is always there.
:::
