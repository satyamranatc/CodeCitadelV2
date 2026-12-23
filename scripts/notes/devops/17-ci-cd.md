# CI/CD and GitHub Actions
part: Ship it automatically
> A robot that tests and ships after every push, and the file that tells it how.
---
## What people do by hand, they forget
Friday, half past five, "only one small change". Run the tests? It's surely fine. Build, upload, sign in to the server, restart... was it `npm ci` or `npm install`? At six the site is down.

Let a robot do it. It never gets tired, and it does *every* step, *every* time:

@art flow
{"items":[["git push","That's all you do"],["CI: check","Install, lint, test, build. On a fresh computer"],["Pack","Build the image, name it after the commit"],["CD: ship","Send it to the server, look if it's healthy"]]}
If one step fails, the line stops. A broken version never gets through.
@end

::: class
A biscuit factory. On the belt there's a scale, a metal detector, a camera. A biscuit that's too light falls out *before* it's in the packet. Nobody needs to remember to check. That's CI. And the van that drives off by itself when the pallet is full is CD.
:::

| Word | Means |
|---|---|
| **Continuous Integration** (CI) | Everybody's changes come together often, and every one is tested |
| **Continuous Delivery** | What has passed is *ready* to go. A person presses the button |
| **Continuous Deployment** | What has passed goes live by itself |

Both of the last two are shortened to CD. In an interview, say which one you mean.

## The robot at GitHub
**GitHub Actions** is already in every repository. You write a file into `.github/workflows/`, and it starts working:

```yaml file=ci.yml
name: CI
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read

jobs:
  test:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
```

@art nest
{"layers":[["Workflow","The file. Starts at an event, such as a push"],["Job","Has a fresh computer of its own"],["Step","One thing after another"],["Action","A finished step that others have written"]]}
Jobs run side by side, unless you say needs. Steps always run one after the other.
@end

| Line | In everyday words |
|---|---|
| `on:` | *When* should it start? |
| `runs-on:` | On which computer? A fresh Ubuntu, thrown away afterwards |
| `uses:` | Take a finished building block |
| `run:` | An ordinary command |
| `needs: test` | Only when `test` has passed |
| `if:` | Only under this condition |

On every pull request there's now a green tick or a red cross. Click on it, and you can read every line.

## When should it start?
| `on:` | Starts |
|---|---|
| `push` | After each push |
| `pull_request` | With each pull request and each new commit in it |
| `schedule: - cron: "0 2 * * *"` | Every night (UTC) |
| `workflow_dispatch` | When you press a button |
| `release` | With a new version |

## Secrets
Passwords never stand in the file. They go to *Settings, Secrets and variables, Actions*, and in the file there's only their name:

```yaml
      - run: ./deploy.sh
        env:
          API_TOKEN: ${{ secrets.API_TOKEN }}
```

GitHub hides them in the output. And pull requests from strangers' forks don't get them, which is very good.

For AWS there's something even better: **OIDC**. GitHub shows AWS a kind of ID card, "I'm the workflow of asha/shop on main", and gets a role for one hour. No key that could be stolen:

```yaml
    permissions:
      id-token: write
      contents: read
    steps:
      - uses: aws-actions/configure-aws-credentials@v6
        with:
          role-to-assume: arn:aws:iam::123456789012:role/github-shop
          aws-region: ap-south-1
```

::: mistake
Trusting every building block. In March 2025, strangers got hold of the popular action `tj-actions/changed-files`, moved its version tags to their own code, and it wrote the secrets of thousands of repositories into the logs. A tag such as `@v4` can be moved. A commit can't. For blocks that aren't from GitHub itself, write the full commit: `uses: someone/thing@<40 characters> # v4.1`. Dependabot keeps them up to date.
:::

## Fast and cheap
- **Cache.** `cache: npm` saves a minute each time.
- **The quick things first.** Lint takes 10 seconds, the browser test 10 minutes.
- **Side by side.** Two jobs at once, or a *matrix* for several versions:

```yaml
    strategy:
      matrix:
        node-version: [24, 26]
```

- **Stop the old run** when a new push comes:

```yaml
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
```

Leave that last one out for deploys, though. Half a deploy is worse than a slow one.

For public repositories the normal runners are free. Private ones get a number of free minutes each month.

## It's green here and red there
| Reason | Solution |
|---|---|
| A file only exists on your laptop | `git status`. Did you forget to add it? |
| Upper and lower case: `Button.tsx` and `button.tsx` | Linux sees two different files, Mac and Windows don't |
| Another Node version | The same number in the workflow and in `.nvmrc` |
| A test depends on your time zone | Use UTC in tests |
| Sometimes green, sometimes red | A *flaky* test. Repair it now, or soon nobody will believe the red any more |

### A "stupid" question: and if I have no tests?
Then your pipeline delivers mistakes, only faster. Begin with a single one: "Does the page open?" It catches more than you think.

## Check yourself
::: ask What's the difference between a job and a step?
Each job has its own fresh computer and runs side by side with others. Steps run one after another on the same computer.
:::
::: ask Why npm ci and not npm install in CI?
`npm ci` installs exactly what's in the lock file, and fails if it doesn't fit. So everybody has the same.
:::
::: ask Continuous delivery or deployment: what's the difference?
With delivery, a person presses the last button. With deployment, it goes live by itself.
:::
::: ask Interview: how do you handle secrets in a pipeline?
Never in the code. In the secret store of the CI system or a vault, with as few rights as possible. For the cloud, short-lived roles with OIDC instead of long-lived keys. And third-party actions pinned to a commit.
:::
::: try Add the CI file to one of your projects. Break a test on purpose, and look at the red cross in the pull request.
Then go to the rules of the repository and make the check *required*. Now nobody can merge red, not even you at half past five on a Friday.
:::

::: remember
Push, check, pack, ship. The robot does every step every time. Secrets by name only, roles instead of keys, foreign actions pinned.
:::
