# Your First Commits
part: Save your work
> init, status, add, commit and log: the five commands of every day.
---
A photographer at a wedding. She doesn't press the button at every movement. She arranges the group: "You come in, you stay out", and then: click. Arranging is `git add`. Click is `git commit`.

## Starting a project
Make a folder, go inside, and wake Git up. From then on it watches this folder:

```run
echo "<h1>My site</h1>" > index.html
echo "body { margin: 0 }" > style.css
%%
git init
git status
```

Read the answer. It's the friendliest thing in Git: it tells you where you are, what's going on, and which command comes next. *Untracked* means: I can see these files, but you never asked me to look after them.

If the project is already on GitHub, you don't need `init`. You clone it, and everything is set up. That comes in chapter 6.

## The loop of every day
Nearly all your time with Git is this small circle:

@art flow
{"items":[["1. Work","Change a file, see that it works"],["2. git status","What has changed?"],["3. git add","Put it on the stage"],["4. git commit -m \"...\"","Take the photo"]],"back":"and again from the top"}
Four steps, perhaps ten times a day. After a week your fingers know them.
@end

```run
echo "<h1>My site</h1>" > index.html
echo "body { margin: 0 }" > style.css
git init --quiet
%%
git add index.html
git status --short
git commit -m "Add the home page"
git add style.css
git commit -m "Add a stylesheet"
git log --oneline
```

`git status --short` is the quick form. Two small letters in front of each name: `A` is on the stage, `??` is unknown to Git, `M` is changed.

## What has changed?
You come back from lunch. What was I doing? Ask `git diff`:

```run
printf '<h1>My site</h1>\n<p>Welcome</p>\n' > index.html
git init --quiet; git add .; git commit --quiet -m "Add the home page"
printf '<h1>Learn to code in Indore</h1>\n<p>Welcome</p>\n' > index.html
%%
git diff
```

A line with `-` was there before. A line with `+` is new. A changed line is always shown as *one gone, one new*.

| You want to compare | Command |
|---|---|
| Folder with stage: what haven't I added yet? | `git diff` |
| Stage with the last commit: what will I save? | `git diff --staged` |
| Now with two commits ago | `git diff HEAD~2` |
| Only names, no lines | `git diff --stat` |

::: class
Make it a habit: read `git diff --staged` before every commit, like you read an exam paper once more before you hand it in. Every third time you'll find a forgotten `console.log`.
:::

## Choosing what goes in
| Command | What goes on the stage |
|---|---|
| `git add index.html` | This file |
| `git add src/` | Everything in this folder |
| `git add .` | Everything from here down |
| `git add -p` | Git shows you each change and asks: this one too? |

`git add -p` is the secret of people with beautiful histories. You answer `y` for yes, `n` for no, `s` to split a change into smaller ones, and `q` to stop.

For files Git already knows there's a short way, `git commit -am "Fix the title"`. The `a` takes all *changed* files. New ones stay behind:

```run
echo "one" > index.html; git init --quiet; git add .; git commit --quiet -m "Start"
%%
echo "two" > index.html
echo "hello" > notes.txt
git commit -am "Change the title"
git status --short
```

`notes.txt` isn't in the commit. Git never takes a new file without being asked.

## Writing a message people understand
Finish this sentence in your head: *"If I take this commit, it will..."*

| Not so good | Better |
|---|---|
| `update` | `Show an error when the email is empty` |
| `changes` | `Fix the menu on small phones` |
| `final final` | `Remove the old payment page` |
| `asdf` | Take ten more seconds |

Short, in the present tense, one topic. If you need the word "and", it's perhaps two commits.

If *why* isn't clear from the code, write it below the first line. Just type `git commit` without `-m`, and an editor opens:

```text
Wait 30 seconds before asking the bank again

Some banks answer slowly on salary day. We asked three times
in five seconds, and they blocked us.
```

Many teams begin with a small word that says what kind of change it is: `feat: add dark mode`, `fix: stop double payments`, `docs: explain the setup`. This is called *Conventional Commits*. Tools can write a list of news from it.

## Files Git should not see: .gitignore
Some things don't belong in an album:

- **Secrets**: passwords, keys, `.env`.
- **What can be rebuilt**: `node_modules`, `dist`, `__pycache__`.
- **Things of your own computer**: `.DS_Store`, editor settings.

Write their names into a file called `.gitignore`, and commit that file:

```ignore
node_modules/
dist/
.env
*.log
.DS_Store
```

```run
mkdir node_modules; echo x > node_modules/big.js; echo "KEY=mango" > .env; echo "<h1>Hi</h1>" > index.html; printf 'node_modules/\n.env\n' > .gitignore; git init --quiet
%%
ls -A
git status --short
git check-ignore -v .env
```

The last command is handy when you wonder *why* a file is ignored: it names the line that does it.

::: mistake
Adding `.env` to `.gitignore` *after* it was committed. Git goes on watching it, because it already knows the file. Run `git rm --cached .env`, commit, and then **change the password**: it still stands in the older photos. If it was ever pushed, treat it as stolen.
:::

## Pocket card
| I want to | Command |
|---|---|
| Start here | `git init` |
| Know where I am | `git status` |
| See my changes | `git diff` |
| Choose | `git add file` or `git add -p` |
| Save | `git commit -m "Say what it does"` |
| Read the history | `git log --oneline` |
| See one commit | `git show a1b2c3d` |

### A "stupid" question: why two steps? Why isn't there just "save"?
Because in three hours you've changed five things, and only two belong together. In the first step you choose who's in the photo. If you'd like, you can take everybody, too.

## Check yourself
::: ask git status says "nothing to commit, working tree clean". What does that mean?
Your folder looks exactly like the last commit. Nothing is waiting, nothing is at risk.
:::
::: ask You add a file, change it again, and commit. Which version is saved?
The one from the moment of `git add`. The stage keeps a copy. Add again if you want the newer one.
:::
::: ask When should you commit?
Whenever a small thing works. Better ten small commits a day than one huge one on Friday.
:::
::: ask Interview: how do you commit only a part of the changes in a file?
With `git add -p`. Git goes through the changes piece by piece, and I choose which ones go on the stage.
:::
::: try Make a folder with a text file. Commit it, change it, look at git diff, commit again, and read the log.
`git init`, `git add .`, `git commit -m "Start"`, change the file, `git diff`, `git commit -am "Second version"`, `git log --oneline`. Two lines in the log, and you've done the loop.
:::

::: remember
Status, add, commit. Small steps, one topic each, and a message that says what it does. Secrets go into `.gitignore` before the first commit.
:::
