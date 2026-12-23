# Branches and Merging
part: Work side by side
> Try an idea without breaking what works, then bring it back.
---
You want to try a new recipe, but guests are coming tonight. So you don't touch the big pot. You take a spoonful into a small pan and try it there. If it's good, it goes into the pot. If not, nobody ever finds out. That small pan is a branch.

## A branch is only a sticky note
The site is live and works. Now you want to rebuild the menu, and that takes three days. During that time it's broken, and on day two a customer finds a bug that has to be fixed *now*.

With **branches** that's no problem. You build the menu in a world of its own, and the world that works stays as it is.

Many think a branch is a copy of all files. It isn't. It's a **sticky note with a name** on one commit. Let's see what's really on the disk:

```run
git init --quiet; echo a > index.html; git add .; git commit --quiet -m "Start"
%%
git branch menu
cat .git/refs/heads/menu
git log --oneline
```

A tiny file with the id of one commit. That's a branch. That's why making one takes no time, even in a project of 10 GB.

@art commits
{"shots":[{"name":"git switch -c menu","do":["git init","echo a > a","git add .","git commit -m \"Start\"","echo b > b","git add .","git commit -m \"Style\"","git switch -c menu"]},{"name":"One commit later","do":["git init","echo a > a","git add .","git commit -m \"Start\"","echo b > b","git add .","git commit -m \"Style\"","git switch -c menu","echo c > c","git add .","git commit -m \"New menu\""]}]}
When you commit, the note you're standing on moves along. The others don't notice anything.
@end

**HEAD** says which note you're standing on. "HEAD -> menu" means: the next commit moves `menu`.

## Making and changing branches
```run
git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"
%%
git switch -c menu
echo "<nav>Menu</nav>" > menu.html
git add .
git commit -m "Add a menu"
git switch main
ls
git switch menu
ls
```

Look at the two answers of `ls`. On `main` there's no `menu.html`. Git changes the files in your folder to fit the branch. Nothing was lost, it's only in the other world.

| I want to | Command |
|---|---|
| See all branches | `git branch` |
| Make one and go there | `git switch -c name` |
| Go to one | `git switch name` |
| Go back to the one before | `git switch -` |

Older guides write `git checkout -b name` and `git checkout name`. That still works. `switch` is the newer command, and it does only this one job.

::: class
Two exercise books. In the neat one (`main`) is only what's correct. In the rough one (`menu`) you may cross out and scribble. When the sum is right, you copy it into the neat one. If not, you throw the rough one away, and the neat one never knew.
:::

## Fast-forward and three-way merge
The menu is ready. Bring it home. Go to the branch that should **receive**, and name the one that should come in:

```run
git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"; git switch --quiet -c menu; echo "<nav>Menu</nav>" > menu.html; git add .; git commit --quiet -m "Add a menu"; git switch --quiet main
%%
git merge menu
git log --oneline
```

**Fast-forward**: nobody had touched `main` in the meantime. So there was nothing to mix, and Git only moved the note forward.

But if `main` got a new commit too, the lines have parted. Git then takes three photos and compares them: yours, theirs, and the last one you **both had**. From that it builds a new one, with two parents:

@art commits
{"shots":[{"name":"Fast-forward","do":["git init","echo a > a","git add .","git commit -m \"Start\"","git switch -c menu","echo c > c","git add .","git commit -m \"Menu\"","git switch main","git merge menu"]},{"name":"Three-way merge","do":["git init","echo a > a","git add .","git commit -m \"Start\"","git switch -c menu","echo c > c","git add .","git commit -m \"Menu\"","git switch main","echo d > d","git add .","git commit -m \"Bug fix\"","git merge menu"]}]}
Left: the note slides forward. Right: a knot that ties both lines together.
@end

```run
git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"; git switch --quiet -c menu; echo "<nav>Menu</nav>" > menu.html; git add .; git commit --quiet -m "Add a menu"; git switch --quiet main; echo "<h1>My shop</h1>" > index.html; git commit --quiet -am "Fix the title"
%%
git merge --no-edit menu
git log --oneline --graph
```

`--graph` draws the lines. You'll like it.

How does Git know whom to believe? For every place in every file it asks:

| Since we parted | Result |
|---|---|
| Only you changed it | Yours |
| Only they changed it | Theirs |
| Both made the same change | That one |
| Both changed it differently | **Conflict**: Git asks you (next chapter) |

## Cleaning up old branches
After a merge, the note isn't needed any more:

```run
git init --quiet; echo a > a; git add .; git commit --quiet -m "Start"; git switch --quiet -c menu; echo b > b; git add .; git commit --quiet -m "Menu"; git switch --quiet main; git merge --quiet menu; git switch --quiet -c idea; echo c > c; git add .; git commit --quiet -m "Wild idea"; git switch --quiet main
%%
git branch --merged
git branch -d menu
git branch -d idea
```

Git let `menu` go at once, but it protects `idea`: those commits are nowhere else yet. If you really want to throw the idea away, use a capital `-D`.

::: mistake
"I committed on `main` instead of my branch!" Happens to everyone. Put a new note on this commit, then move `main` back: `git branch menu`, `git reset --hard HEAD~1`, `git switch menu`. Nothing is lost, because the new note holds the commit. Do it before you push.
:::

## Pocket card
| I want to | Command |
|---|---|
| New branch | `git switch -c feature/menu` |
| Change branch | `git switch main` |
| Bring it in | `git switch main`, then `git merge feature/menu` |
| See the lines | `git log --oneline --graph --all` |
| Which ones are done? | `git branch --merged` |
| Delete | `git branch -d feature/menu` |

### A "stupid" question: does a branch copy my whole project?
No. It's a sticky note with a commit's number on it. That's why it takes no time at all, and you may make as many as you like.

## Check yourself
::: ask You're on main and type git merge menu. Which branch changes?
`main`. The one you stand on receives. `menu` stays as it was.
:::
::: ask Your file disappeared after git switch main. Where is it?
In a commit on the other branch. Switch back, and it's there.
:::
::: ask Git says: your local changes would be overwritten by checkout. What now?
You have work that isn't committed, and the other branch has a different version of that file. Commit it, or put it aside with `git stash` (chapter 8).
:::
::: ask Interview: what's a fast-forward merge?
If the receiving branch has no new commits of its own, Git only moves its pointer ahead. No merge commit is made. With `--no-ff` you can ask for one anyway.
:::
::: ask Interview: how much space does a branch need?
About 41 bytes: the id of one commit. Files aren't copied.
:::

::: remember
A branch is a sticky note on a commit. Stand on the receiver, name the giver, merge, throw the note away.
:::
