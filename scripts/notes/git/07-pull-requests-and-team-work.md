# Pull Requests and Working in a Team
part: Work with others
> How real teams put their code together, from the first branch to the review.
---
## Nobody pushes to main
In a team, `main` is what's live. If everyone pushed straight into it, every typing mistake would be live too. So there's a door in front, and it's called a **pull request** (PR).

A pull request is a polite question: *"I've made this. Would you look at it, and may it come in?"*

@art flow
{"items":[["1. Update","git switch main, git pull"],["2. Branch","git switch -c fix/login-on-phones"],["3. Work","Small commits"],["4. Push","git push -u origin fix/login-on-phones"],["5. Open the pull request","On GitHub: Compare and pull request"],["6. Checks and review","A machine runs the tests, a person reads"],["7. Merge and tidy up","Delete the branch, and start again at 1"]]}
One task, one branch, one pull request. From a small startup to Google, the idea is the same.
@end

Steps 1 to 4 in the terminal, and then the link that GitHub prints:

```bash
git switch main
git pull
git switch -c fix/login-on-phones
# ... work, commit ...
git push -u origin fix/login-on-phones
```

With GitHub's own tool `gh` you never leave the terminal: `gh pr create`, `gh pr status`, `gh pr checkout 42`, `gh pr merge`.

## Fork or branch?
@art compare
{"left":{"title":"Branch","sub":"You belong to the team","points":["You may push to the repository","Your branch lies next to the others"]},"right":{"title":"Fork","sub":"You're a guest","points":["A copy under your own name","You push there, and ask from there","The way into every open source project"]}}
You can't push to React's repository. But you can fork it and open a pull request.
@end

With a fork you have two remotes: `origin` is your copy, `upstream` is the original. To stay up to date:

```bash
git remote add upstream https://github.com/facebook/react.git
git fetch upstream
git merge upstream/main
```

## A good pull request
**Small.** A hundred lines get a real review. Two thousand lines get "looks good to me", because nobody can read that.

**One topic.** Not "fix login, new colours, and I also updated the libraries".

**With a text that answers three questions:**

```text
What   The login button can be tapped on small phones again.
Why    It was under the cookie banner. 14 people wrote to us.
Test   Open /login at 375 px, accept no cookies, tap the button.

Closes #128
```

`Closes #128` is a nice trick: when the PR is merged, GitHub closes ticket 128 by itself.

Not ready, but you want opinions? Open it as a **draft**. And if it changes how something looks, add a screenshot before and after.

## Giving and taking a review
| Instead of | Better |
|---|---|
| "This is bad." | "What happens here if the list is empty?" |
| "Wrong name." | "I'd call this `total`, then it's clear at once." |
| "Why didn't you use X?" | "Have you thought of X? It would save the loop." |
| Nothing at all | "Nice, I didn't know this trick." |

Talk about the code, never about the person. Say what's a must and what's only a wish: many write `nit:` in front of small things.

And if you *get* a review: it isn't an exam. Somebody took half an hour so that your code becomes better. Answer every comment, even if it's just "done". If you disagree, explain why. After three messages back and forth, talk to each other.

::: class
Two pilots go through the checklist together before every flight. Not because one of them is bad, but because four eyes see more than two. That's a review.
:::

## Three buttons for merging
| Button | What lands in `main` | Good when |
|---|---|---|
| **Create a merge commit** | All your commits and a knot | You want to see the branch later |
| **Squash and merge** | One single commit | Your branch is full of "try" and "typo" |
| **Rebase and merge** | All your commits, in a straight line | Every commit is clean by itself |

Many teams allow only *squash*. Then one line in `main` is one pull request, and undoing a whole feature is one `git revert`.

## Let a machine check first
A robot can run the tests on every pull request. Put this file into your project, and GitHub does the rest:

```yaml
# .github/workflows/check.yml
name: Check
on: pull_request
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npm ci
      - run: npm test
```

Then lock the door, under *Settings, Rules, Rulesets*: nobody pushes to `main` directly, one person must approve, and the check has to be green. That's free for public repositories. How this robot also puts your app online is in the DevOps notes, in the chapters about CI/CD.

## How teams name their branches
| Name | Says |
|---|---|
| `feature/invoice-pdf` | something new |
| `fix/login-on-phones` | a repair |
| `docs/setup` | only text |
| `chore/update-react` | tidying up |
| `test2` | nothing at all |

And how do they organise it all? Two ways you'll hear about:

@art compare
{"left":{"title":"GitHub Flow","sub":"Also called trunk-based, if branches live for hours","points":["One long branch: main","Short branches, merged daily","main is always ready to go live","Right for most web apps"]},"right":{"title":"Git Flow","sub":"The older, bigger one","points":["main, develop, release, hotfix","Versions on fixed dates","Fits apps that customers install"]}}
If you don't know which one you need, you need the left one.
@end

::: mistake
A branch that lives for six weeks. Every day `main` moves further away, and at the end there's a merge with ninety conflicts. If a feature is big, merge it in small pieces, and hide the unfinished part behind a switch in the code (a *feature flag*).
:::

## Pocket card
| I want to | How |
|---|---|
| Start a task | `git switch main`, `git pull`, `git switch -c fix/...` |
| Send it | `git push -u origin HEAD` |
| Open the PR | The link in the terminal, or `gh pr create` |
| Answer a review | Commit and push again. The PR updates by itself |
| Try someone's PR | `gh pr checkout 42` |
| Tidy up afterwards | `git switch main`, `git pull`, `git branch -d fix/...` |
| Forget branches deleted on GitHub | `git fetch --prune` |

### A "stupid" question: isn't it embarrassing when others correct my code?
Only the first time. Then you notice that the best people in the team get comments too. They're about the code, not about you. And a mistake found by a colleague is far nicer than one found by a customer.

## Check yourself
::: ask You fixed what the reviewer asked for. Do you open a new pull request?
No. Commit and push to the same branch. The pull request shows the new commits by itself.
:::
::: ask When do you need a fork?
When you aren't allowed to push to the repository, as in nearly every open source project.
:::
::: ask Your branch has 14 commits like "try" and "typo". Which button?
Squash and merge. One clean commit with one good message goes into main.
:::
::: ask Interview: walk me through your workflow.
I update main, make a small branch for the task, commit in small steps and push. I open a pull request with what, why and how to test. CI runs the tests, a colleague reviews, I answer the comments. Then we squash and merge, and I delete the branch.
:::
::: ask Interview: what do you look for when you review code?
First, does it do what it promises, also with empty or wrong input? Then: is it readable, is it tested, is there a security problem such as a secret or an unchecked input? Style comes last, a formatter does that.
:::

::: remember
Update, branch, commit, push, ask. Small pull requests with one topic. Review the code, not the person, and let a machine run the tests.
:::
