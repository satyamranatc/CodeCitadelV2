# Rescue: Getting Lost Work Back
part: Power tools
> You deleted a branch or used reset --hard. It is probably still there.
---
You've thrown away a paper, and in the evening you need it. You stand at the dustbin and hope. With Git, it's emptied only after weeks. So first breathe.

## Nothing is gone yet
Git hardly ever deletes a commit. It only forgets its *name*. A commit without a name stays in the album for weeks. By default, what you could reach from your own diary is kept for 90 days, and lost commits for about 30.

So the first rule in an emergency: **stop typing wild commands**. Don't delete the folder, don't clone again. Open the diary.

## reflog: the diary
`git reflog` writes down every step HEAD ever took. Here somebody deleted a branch with the work of a week:

```run
git init --quiet; echo a > index.html; git add .; git commit --quiet -m "Start"; git switch --quiet -c shop; echo "a week of work" > shop.html; git add .; git commit --quiet -m "Add the shop"; git switch --quiet main
%%
git branch -D shop
git reflog
git branch shop HEAD@{1}
git log --oneline shop
```

`HEAD@{1}` means: where I was one step ago. Put a new note on it, and the branch is back.

@art commits
{"shots":[{"name":"Deleted","do":["git init","echo a > a","git add .","git commit -m \"Start\"","git switch -c shop","echo b > b","git add .","git commit -m \"The shop\"","git switch main","git branch -D shop"]},{"name":"Back again","do":["git init","echo a > a","git add .","git commit -m \"Start\"","git switch -c shop","echo b > b","git add .","git commit -m \"The shop\"","git switch main","git branch -D shop","git branch shop HEAD@{1}"]}]}
The commit was there the whole time. It only had no name.
@end

| Accident | Rescue |
|---|---|
| `git reset --hard` too far | `git reflog`, then `git reset --hard HEAD@{1}` |
| Branch deleted | `git reflog`, then `git branch name <id>` |
| Rebase went wrong | `git reset --hard ORIG_HEAD`, straight afterwards |
| Stash dropped | `git fsck --unreachable` lists lost commits, then `git stash apply <id>` |
| File staged but never committed, then lost | `git fsck --lost-found`, and look in `.git/lost-found` |
| Never added, never committed | Gone. Perhaps your editor has a local history: in VS Code it's the *Timeline* |

The diary lives only on your computer. It isn't pushed, and a fresh clone has an empty one.

## Who wrote this line, and why?
You find a strange line and want to delete it. First ask what it's for:

```run
git init --quiet; printf 'price = 100\nwait = 5\n' > pay.py; git add .; git commit --quiet -m "Add payment"; printf 'price = 100\nwait = 30\n' > pay.py; git commit --quiet -am "Wait 30 seconds, the bank blocked us"
%%
git blame pay.py
git log -S "wait = 30" --oneline
git show HEAD --stat
```

`git blame` shows who touched each line last. The name is unkind, the use isn't: you aren't looking for someone to blame, you're looking for the *reason*. Here the message saves you from a nasty mistake.

`git log -S "words"` finds the commits in which those words came in or went out. Very good for: "where has this function gone?"

## Finding the commit that broke it: bisect
Last month it worked, today it doesn't. In between there are 500 commits. Nobody tests 500. **Bisect** always tests the one in the middle, and throws half away:

| Commits | Tests you need |
|---|---|
| 10 | about 4 |
| 100 | about 7 |
| 1,000 | about 10 |

::: class
Guess a number between 1 and 1,000. "Higher." "Lower." After ten questions you have it. That's all bisect does, only with commits.
:::

If you have a test, Git even does it alone. Here are eight commits, and somewhere the sum broke:

```run
git init --quiet; for i in 1 2 3 4 5 6 7 8; do [ $i -lt 6 ] && echo "total = 2 + 2" > sum.py || echo "total = 2 + 3" > sum.py; echo "print(total)" >> sum.py; echo $i > step.txt; git add .; git commit --quiet -m "Step $i"; done; printf '[ "$(python3 sum.py)" = 4 ]\n' > ../test.sh
%%
git bisect start HEAD HEAD~7
git bisect run sh ../test.sh
git bisect reset
```

*Step 6 is the first bad commit.* Without reading a single line of code. By hand it goes like this: `git bisect start`, `git bisect bad`, `git bisect good <id>`, and then say `good` or `bad` each time. At the end always `git bisect reset`.

## A password in the history: what now?
It happens every day. A key was committed and pushed. Bots read new commits on GitHub within *minutes*.

@art flow
{"items":[["1. Make it worthless","Change the password, or cancel the key. Now, before anything else"],["2. Look","Did anyone use it? Check the log and the bill of the service"],["3. Stop it","Add the file to .gitignore, git rm --cached .env, commit"],["4. Clean the history, perhaps","git filter-repo, and everyone has to clone again"]]}
Step 1 is the only one that really helps. The rest is tidying up.
@end

::: mistake
Deleting the file in a new commit and breathing out. It's still in the old photo, one click away. And even a cleaned history doesn't reach the copies others have made. Only a *changed* key is safe.
:::

So that it doesn't happen again: GitHub's *secret scanning* with *push protection* stops many known kinds of keys already at the push. It's free for public repositories, so leave it on.

## Small helpers
```bash
git config --global alias.st "status --short --branch"
git config --global alias.lg "log --oneline --graph --all"
git config --global alias.undo "reset --soft HEAD~1"
git config --global help.autocorrect prompt
```

Now `git lg` draws your whole history, and `git undo` takes back the last commit.

**Very big files** (videos, models of hundreds of MB) don't belong in Git. GitHub refuses files over 100 MB. *Git LFS* keeps only a small note in the repository and the file itself outside.

## Pocket card
| I want to | Command |
|---|---|
| See where I've been | `git reflog` |
| Bring a branch back | `git branch name <id>` |
| Who changed this line? | `git blame file`, or `git blame -L 10,20 file` |
| When did these words come in? | `git log -S "words"` |
| All versions of a file | `git log -p file` |
| Which commit broke it? | `git bisect` |
| Mark a version | `git tag -a v1.0 -m "First release"`, then `git push --tags` |

### A "stupid" question: if Git keeps everything, why is my password still a problem when I delete it?
For exactly that reason! It's still in the old photos. Changing the password is the only real cure. Do that first, and tidy up the history afterwards.

## Check yourself
::: ask You deleted a branch that wasn't merged. How do you get it back?
`git reflog`, find the last commit of that branch, then `git branch name <id>`. Git also prints the id when it deletes the branch.
:::
::: ask A colleague cloned the repository this morning. Can their reflog save your lost commit?
No. Each copy has its own diary, and it only knows what happened there.
:::
::: ask 2,000 commits lie between good and bad. How many tests does bisect need?
About 11, since 2 to the power of 11 is 2,048.
:::
::: ask Interview: an API key was pushed to a public repository. What do you do?
Cancel the key first, because bots find it in minutes. Check if it was used. Then remove it from the code, ignore the file, perhaps clean the history, and switch on push protection.
:::
::: try In a practice repository, delete a branch with -D and bring it back.
`git branch -D test`, then look at the line Git prints: it contains the id. `git branch test <id>`. Done.
:::

::: remember
What was committed is nearly always still there. Stop, `git reflog`, put a name on it. And a leaked key is only safe when it's changed.
:::
