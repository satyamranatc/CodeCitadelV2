# Project, Cheat Sheet and Interview Questions
part: Power tools
> A first contribution to a real project, all commands on one page, and interview questions.
---
## Project: your first open source contribution
You don't have to write a new feature for React. A spelling mistake in a guide is a real contribution, and you learn the whole way:

1. **Find something small.** On GitHub, search for `label:"good first issue" state:open`. Or take a tool you use, and read its README carefully: there's nearly always a dead link.
2. **Read `CONTRIBUTING.md`.** Every project has its house rules.
3. **Say hello.** Write under the issue that you'd like to do it. So two people don't do the same work.
4. **Fork**, then clone *your* copy.

```bash
git clone git@github.com:asha/project.git
cd project
git remote add upstream https://github.com/owner/project.git
git switch -c docs/fix-broken-link
# change it, look at it
git commit -am "docs: fix the broken link to the setup guide"
git push -u origin HEAD
```

5. **Open the pull request**, with what, why and how you tested it.
6. **Be patient and friendly.** The people there do this in their free time. If they want something changed, commit and push again.

And then your name stands in the history of that project, for ever. Put the link in your CV: it says more than "I know Git".

::: class
Nobody starts by cooking at the wedding. First you carry the plates, and you see how the kitchen works. A corrected link is carrying plates. After that they know your name.
:::

## The cheat sheet
Print it, and hang it next to your screen.

### Every day
| I want to | Command |
|---|---|
| Know where I am | `git status` |
| See my changes | `git diff`, `git diff --staged` |
| Choose | `git add file`, `git add -p` |
| Save | `git commit -m "..."` |
| Send, take | `git push`, `git pull` |
| Read | `git log --oneline --graph --all` |

### Branches
| I want to | Command |
|---|---|
| New one, and go there | `git switch -c name` |
| Go to another | `git switch name`, back with `git switch -` |
| Bring one in | `git merge name` |
| Put mine on top of main | `git rebase main` |
| Delete | `git branch -d name` |

### Undo
| How far did it get? | Command |
|---|---|
| In my folder | `git restore file` |
| On the stage | `git restore --staged file` |
| Last commit, only mine | `git commit --amend`, `git reset --soft HEAD~1` |
| Already shared | `git revert <id>` |
| Lost | `git reflog` |

### With others
| I want to | Command |
|---|---|
| Get a project | `git clone <address>` |
| Look without changing | `git fetch` |
| First push of a branch | `git push -u origin HEAD` |
| Push after a rebase | `git push --force-with-lease` |
| Be exactly like GitHub | `git reset --hard origin/main` |

### Detective
| I want to | Command |
|---|---|
| Who wrote this line? | `git blame file` |
| When did it come in? | `git log -S "words"` |
| Which commit broke it? | `git bisect` |
| One commit in detail | `git show <id>` |

### The red messages
| Git says | It means | Do this |
|---|---|---|
| `not a git repository` | You're in the wrong folder | `cd` into the project, or `git init` |
| `nothing added to commit` | The stage is empty | `git add` first |
| `rejected, fetch first` | Others pushed before you | `git pull`, then push |
| `divergent branches` | You both have new commits | `git pull --rebase` |
| `CONFLICT` | Both changed the same place | Chapter 5 |
| `detached HEAD` | You're on a commit, not on a branch | `git switch -c name` to keep your work |
| `Permission denied (publickey)` | GitHub doesn't know your key | Chapter 6, SSH |
| `refusing to merge unrelated histories` | You ticked "Add a README" | `git pull --allow-unrelated-histories`, once |

**Detached HEAD** sounds worse than it is. You looked at an old photo, and you aren't standing on any sticky note. Looking is fine. If you commit here, give it a name afterwards:

```run
git init --quiet; for i in One Two Three; do echo $i > a; git add .; git commit --quiet -m "$i"; done
%%
git switch --detach HEAD~1
git status
git switch main
```

### A "stupid" question: may I, as a beginner, really touch other people's projects?
Yes, that's what they're waiting for. Begin with a spelling mistake in a guide. The worst thing that can happen is a friendly "No, thank you".

## Interview questions
::: ask What happens when you run git commit?
Git takes what's in the staging area, stores it as a tree of files, and makes a commit with that tree, the parent, author, time and message. Its id is a hash of all this. Then the current branch moves to the new commit.
:::
::: ask What's the difference between git fetch and git pull?
Fetch downloads new commits and updates `origin/main`, but doesn't touch my files. Pull does a fetch and then a merge or a rebase.
:::
::: ask git merge and git rebase: what's the difference?
Merge ties two lines together with a commit that has two parents, and keeps history as it was. Rebase copies my commits on top of the other branch, so the line is straight, but the ids change. So I rebase only what nobody else has.
:::
::: ask git reset, git restore and git revert?
Reset moves the branch to another commit. Restore brings files back. Revert adds a commit with the opposite change. For shared history only revert is safe.
:::
::: ask What is HEAD, and what's a detached HEAD?
HEAD points to where I am, usually to a branch. Detached means it points directly to a commit. New commits there belong to no branch, so I make one if I want to keep them.
:::
::: ask How do you undo a commit that's already pushed?
With `git revert` and a push. If it's my own branch that nobody else uses, reset and `--force-with-lease` is also possible.
:::
::: ask You committed a secret. What do you do?
Change the secret first. Then remove the file from Git with `git rm --cached`, add it to `.gitignore`, and if needed clean the history with `git filter-repo`.
:::
::: ask What's the staging area good for?
I decide what goes into the next commit. So one commit has one topic, even if I changed several things.
:::
::: ask How does git bisect work?
I name one good and one bad commit. Git takes the middle one, I say good or bad, and it halves what's left until one commit remains. With `git bisect run` a test does it alone.
:::
::: ask How would you keep main safe in a team?
Protected branch: no direct pushes, at least one review, checks must be green, small pull requests. And a quick way back: revert.
:::

::: try The big test: do it all in one evening, with a friend.
Make a small website together. Each builds one page on an own branch, opens a pull request, and reviews the other's. Then both change the same heading, and you solve the conflict together.
:::

::: remember
You need about fifteen commands, not a hundred and fifty. When something looks terrible: `git status`, breathe, `git reflog`.
:::
