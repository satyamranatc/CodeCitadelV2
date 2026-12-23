# Undoing Things Without Fear
part: Save your work
> Wrong file, wrong message, wrong commit: the calm way back for each of them.
---
## First ask: how far did it get?
There's no single undo in Git, and that frightens people. But there's only one question: *how far has the change already travelled?* Each place has its own way back.

@art flow
{"items":[["Only in your folder","git restore file"],["On the stage","git restore --staged file"],["Committed, not pushed","git commit --amend, or git reset"],["Pushed, others have it","git revert"]]}
The further down, the more careful you are. Nothing on this page needs courage, only this picture.
@end

::: class
You write a letter. A wrong word on the draft: cross it out. Already in the envelope: take it out again. Envelope closed but still on your desk: write a new one. Already posted? Then you can't tear it up any more. You send a second letter that corrects the first. That last one is `git revert`.
:::

## Not added yet
You tried something, the page is broken, and you want the file as it was:

```run
echo "<h1>My site</h1>" > index.html; git init --quiet; git add .; git commit --quiet -m "Add the home page"
%%
echo "oh no" > index.html
git restore index.html
cat index.html
```

::: mistake
`git restore` throws away work that was **never saved anywhere**. There's no bin to fetch it from. It's one of the two or three commands in Git that can really lose something. Look at `git diff` first.
:::

New files that Git doesn't know stay where they are. `git clean -n` shows which ones it would delete, and `git clean -f` does it.

## Added, but not committed
Too much on the stage? Call it down again. Your work isn't touched:

```run
echo "<h1>My site</h1>" > index.html; git init --quiet; git add .; git commit --quiet -m "Add the home page"
echo "<h1>New title</h1>" > index.html; echo "buy milk" > private.txt; git add .
%%
git status --short
git restore --staged private.txt
git status --short
```

In older guides you'll find `git reset HEAD file` for this. It does the same.

## Committed, but not pushed
**A typing mistake in the message, or a forgotten file?** Repair the last commit:

```run
echo "a" > contact.html; git init --quiet; git add .; git commit --quiet -m "Ad contcat page"; echo "p { color: navy }" > style.css
%%
git log --oneline
git add style.css
git commit --amend -m "Add contact page"
git log --oneline
```

Look at the two ids. They're different. `--amend` didn't change the old photo, it took a new one and put it in its place. That's fine as long as nobody else has the old one.

**The commit was a mistake altogether?** Then move back, with `git reset`.

## reset: soft, mixed and hard
A branch is only a name tag on a commit. `git reset` moves the tag back. The three forms differ in one thing: what happens to your files.

@art commits
{"shots":[{"name":"Before","do":["git init","echo a > a","git add .","git commit -m \"Start\"","echo b > b","git add .","git commit -m \"Menu\"","echo c > c","git add .","git commit -m \"Oops\""]},{"name":"After git reset HEAD~1","do":["git init","echo a > a","git add .","git commit -m \"Start\"","echo b > b","git add .","git commit -m \"Menu\"","echo c > c","git add .","git commit -m \"Oops\"","git reset --soft HEAD~1"]}]}
The tag main has moved. The old photo still exists for a while, only no name points at it. HEAD~1 means "one before this".
@end

| Form | The commit | Your changes are |
|---|---|---|
| `git reset --soft HEAD~1` | gone | on the stage, ready to commit again |
| `git reset HEAD~1` (mixed) | gone | in your folder, not staged |
| `git reset --hard HEAD~1` | gone | **gone too** |

::: class
A student hands in homework and takes it back. *Soft*: it's back on the desk, in its folder. *Mixed*: it's back on the desk as loose pages. *Hard*: it went straight into the shredder.
:::

A lovely use of `--soft` is to make one good commit out of three small ones:

```run
git init --quiet; echo 1 > login.html; git add .; git commit --quiet -m "Start"; for m in "try" "try again" "now it works"; do echo "$m" >> login.html; git commit --quiet -am "$m"; done
%%
git log --oneline
git reset --soft HEAD~3
git commit --quiet -m "Add the login form"
git log --oneline
```

## Already pushed: revert
Others already have your commit. If you make it disappear, their history and yours no longer fit. So you don't delete. You add a new commit that does **the opposite**:

```run
git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Add the shop"; echo "<marquee>SALE</marquee>" > banner.html; git add .; git commit --quiet -m "Add a blinking banner"
%%
ls
git revert --no-edit HEAD
ls
git log --oneline
```

The banner is gone, and the history is honest: you see that it came, and that it went. And if you want it back one day, revert the revert.

## Help, I used --hard
Breathe. Git writes a diary of every place you've been: `git reflog`.

```run
git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"; echo "three days of work" > shop.html; git add .; git commit --quiet -m "Add the shop"
%%
git reset --hard HEAD~1
git reflog
git reset --hard HEAD@{1}
ls
```

Three days of work, back in one line. What was committed once is very hard to lose. What was *never* committed can't be saved by anyone. So commit often. Chapter 9 has more about rescues.

## Pocket card
| What happened | The way back |
|---|---|
| I broke a file, nothing is staged | `git restore file` |
| I added too much | `git restore --staged file` |
| Wrong message, forgotten file | `git commit --amend` |
| Undo the last commit, keep the work | `git reset --soft HEAD~1` |
| Pushed a bad commit | `git revert a1b2c3d` |
| I want one file from an old commit | `git restore --source=a1b2c3d file` |
| Everything is lost | `git reflog`, then `git reset --hard HEAD@{1}` |

### A "stupid" question: what if I make it worse while undoing?
As long as it was committed once, you can get it back, even after a wrong `reset`. Chapter 9 shows how. Only what was never committed can really be lost. So commit often.

## Check yourself
::: ask Which undo is safe for a commit that your team already has?
`git revert`. It adds a commit and removes nothing, so nobody's copy breaks.
:::
::: ask What's the difference between git restore and git restore --staged?
The first changes your file back, and your edit is lost. The second only takes it off the stage, and your edit stays.
:::
::: ask After git reset --hard, can reflog bring back changes you had never committed?
No. The reflog remembers commits. What was never in a commit isn't in there.
:::
::: ask Interview: reset or revert?
Reset moves the branch back and rewrites history, good for commits that are only on my computer. Revert adds a new commit with the opposite change, good for everything that's shared.
:::
::: try In a practice folder, make three commits, throw away the last two with --hard, and bring them back.
`git reset --hard HEAD~2`, then `git reflog`, then `git reset --hard HEAD@{1}`. Do this once in peace, and you'll stay calm when it's serious.
:::

::: remember
Ask how far it got. Folder: restore. Stage: restore --staged. Only mine: amend or reset. Shared: revert. And the reflog remembers everything you committed.
:::
