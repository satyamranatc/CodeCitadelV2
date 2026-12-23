# Rebase, Stash and Cherry-Pick
part: Power tools
> Tidy history, put work aside for a moment, and take only one commit.
---
## Merge or rebase?
You started your branch on Monday. It's Thursday, and `main` has moved on. You want the news in your branch. There are two ways:

@art commits
{"shots":[{"name":"git merge main","do":["git init","echo a > a","git add .","git commit -m \"Start\"","git switch -c menu","echo c > c","git add .","git commit -m \"Menu\"","git switch main","echo d > d","git add .","git commit -m \"Bug fix\"","git switch menu","git merge main"]},{"name":"git rebase main","do":["git init","echo a > a","git add .","git commit -m \"Start\"","git switch -c menu","echo c > c","git add .","git commit -m \"Menu\"","git switch main","echo d > d","git add .","git commit -m \"Bug fix\"","git switch menu","git rebase main"],"lost":false}]}
Left: a knot ties the lines together. Right: your commit was lifted and put on top, as if you had started today.
@end

**Merge** tells what happened. **Rebase** tells a simpler story. The files are the same at the end.

```run
git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"; git switch --quiet -c menu; echo "<nav>Menu</nav>" > menu.html; git add .; git commit --quiet -m "Add a menu"; git switch --quiet main; echo "<p>Call</p>" > contact.html; git add .; git commit --quiet -m "Add contact"; git switch --quiet menu
%%
git log --oneline
git rebase --quiet main
git log --oneline
```

Compare the id of *Add a menu* before and after. It's another one. Rebase doesn't *move* commits. It makes **copies** with a new parent, and forgets the old ones.

::: class
You're in a queue for tickets, and you go off to buy chai. *Merge*: you come back, and everyone agrees that you were here before, with a note in the records. *Rebase*: you go to the end of the queue and stand there as if you'd just arrived. Simpler to look at. But you can't do it if somebody is holding on to your shirt.
:::

A conflict during a rebase? Solve it as usual, `git add`, then `git rebase --continue`. And `git rebase --abort` takes you back to the start.

## The rule you never break
**Never rebase commits that others already have.**

They have the old ones, you have the copies. At the next pull everything exists twice, and nobody understands why. So: your own branch, which only you use, yes. `main`, never.

Your own branch was already pushed and you rebased it? Then GitHub refuses a normal push, because the old commits are there. This is the one honest use of force: `git push --force-with-lease`.

## stash
You're in the middle of something, and the phone rings: urgent! The half-finished work can't be committed. So put it into a drawer:

```run
git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"
%%
echo "<h1>Half a new design" > index.html
git stash push -m "new design"
git status --short
git stash list
git stash pop
```

After `stash` the folder is clean. Fix the urgent thing, commit it, and `git stash pop` brings your work back.

| Command | What it does |
|---|---|
| `git stash` | Into the drawer |
| `git stash -u` | New files too. Without `-u` they stay lying around |
| `git stash pop` | Take out, and empty the drawer |
| `git stash apply` | Take out, but keep a copy in the drawer |
| `git stash list` | What's in there? |

The drawer is for an hour, not for a month. Who finds `stash@{7}` in March doesn't know any more what it was.

Do you often work on two things at the same time? `git worktree add ../shop-fix main` gives you a second folder with another branch, on the same history. No drawer needed.

## cherry-pick
On another branch there's *one* commit you need now. Not the whole branch, only this cherry:

```run
git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"; git switch --quiet -c redesign; echo "pay once" > pay.js; git add .; git commit --quiet -m "Fix double payment"; echo "wild" > theme.css; git add .; git commit --quiet -m "Try wild colours"; git switch --quiet main
%%
git log --oneline redesign
git cherry-pick redesign~1
ls
```

`redesign~1` is the one before the last on `redesign`. The fix is here, the wild colours aren't. This too is a copy with a new id. Good for an urgent fix. If you do it every day, something is wrong with your branches.

## Joining small commits
Your branch is ready, but the history reads like a diary of despair: *try*, *typo*, *again*, *works??*. Tidy up before you show it:

```bash
git rebase -i HEAD~4
```

An editor opens with a list. You change the word in front of each line, save and close, and Git does it:

```text
pick   1a2b3c4 Add a login form
fixup  2b3c4d5 typo
fixup  3c4d5e6 works??
reword 4d5e6f7 stuff
```

| Word | Meaning |
|---|---|
| `pick` | Keep it |
| `fixup` | Melt into the one above, forget its message |
| `squash` | Melt into the one above, keep both messages |
| `reword` | Keep it, with a new message |
| `drop` | Leave it out |

You can also move lines, and the commits change their order.

The elegant way: you notice a mistake in an older commit. Repair it and write `git commit --fixup a1b2c3d`. Later, `git rebase -i --autosquash main` sorts everything into its place by itself:

```run
git init --quiet; echo 0 > a; git add .; git commit --quiet -m "Start"; git switch --quiet -c login; echo "<form>" > login.html; git add .; git commit --quiet -m "Add a login form"; echo "x" > logo.svg; git add .; git commit --quiet -m "Add the logo"
%%
echo "<form></form>" > login.html
git commit --quiet -a --fixup HEAD~1
git log --oneline
git rebase --quiet -i --autosquash main
git log --oneline
```

The repair has crept into the commit where it belongs. It looks as if you'd never made the mistake.

::: mistake
Rebasing to make it "beautiful" while a colleague works on the same branch. Their next pull becomes a nightmare. If two people use a branch, merge. Beauty can wait.
:::

## Pocket card
| I want to | Command |
|---|---|
| Put my branch on top of main | `git rebase main` |
| Go on after a conflict, or stop | `git rebase --continue`, `--abort` |
| Put work aside, get it back | `git stash -u`, `git stash pop` |
| Take one commit | `git cherry-pick a1b2c3d` |
| Tidy the last four | `git rebase -i HEAD~4` |
| Pull without a knot | `git pull --rebase` |

### A "stupid" question: merge or rebase, what's right?
Both are. Merging tells what really happened. Rebasing tells it more neatly. Only one rule is holy: don't rebase what others already have.

## Check yourself
::: ask Why do ids change in a rebase?
A commit's id is worked out from everything in it, also from its parent. New parent, new id. So they're copies.
:::
::: ask You ran git stash, and your new file is still in the folder. Why?
Git doesn't know new files, so it leaves them. `git stash -u` takes them along.
:::
::: ask You got lost in the middle of a rebase. What now?
`git rebase --abort`. Everything is as it was before.
:::
::: ask Interview: merge or rebase, what do you prefer?
Rebase for my own branch before the pull request, so that it's easy to read. Merge for everything that's shared. I never rebase commits others already have.
:::
::: ask Interview: when would you use cherry-pick?
When one commit is needed somewhere else right away, for example a security fix that also has to go into an older version that's still in use.
:::

::: remember
Rebase makes copies, so only do it with commits nobody else has. Stash is a drawer for an hour. Cherry-pick takes one.
:::
