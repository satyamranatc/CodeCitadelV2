# Git and Going Live
part: Stage 6: Professional React
> From your laptop to a link that everyone can open: GitHub, Vercel, and the two usual traps.
---
## The poem in the drawer
Somebody writes poems. Good ones. They lie in a drawer. "When they're perfect, I'll show them." They'll never be perfect. And nobody will ever read them.

Your app on `localhost` is that drawer. Today we open it. It takes twenty minutes, and the feeling when a friend opens your link on their phone is worth it.

## First into Git
```bash
git init
git add .
git commit -m "First version of my course page"
```

Then create an empty repository on GitHub, and copy the two lines that stand there. Before your first `git add`, look: is `node_modules` in `.gitignore`? And `.env.local`?

(Git is new to you? There are notes of their own: [Git](/notes/git).)

How you work with it every day:

```bash
git switch -c basket
git add .
git commit -m "Basket: remove single items"
git push -u origin basket
```

One branch for each thing, small commits that say what's *different now*. Then a pull request, even if you're alone. You'll see your own changes with new eyes and nearly always find something.

## Then onto the internet
1. Go to vercel.com and log in with GitHub.
2. *Add New, Project*, and choose your repository.
3. It recognises Vite by itself. *Deploy*.
4. After a minute there's a link.

From now on: every `git push` to `main` goes live. Every other branch gets its *own* link to look at. Netlify and Cloudflare Pages work just the same.

What actually happens there? `npm install`, `npm run build`, and the folder `dist` is put on many servers around the world. Your app is only a few files.

## Trap 1: the 404 when reloading
The start page works. `/courses/42` works too, if you *click* your way there. Reload: 404.

The server looks for a file `courses/42`, and there isn't one. Tell it: "Whatever is asked for, give out `index.html`. React does the rest." Into `vercel.json`:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

## Trap 2: "It works on my machine"
| What's different | How you notice |
|---|---|
| Environment variables | They're missing. Enter them at Vercel, under *Settings*, then deploy again |
| Capital letters | `./card.jsx` and `Card.jsx`: your Mac doesn't care, the server does |
| A package only installed on your side | It isn't in `package.json` |
| The address of the server | Still `localhost`. On the visitor's phone nobody's living there |

So before you push:

```bash
npm run build
npm run preview
```

If it works here, it nearly always works there.

## Let a robot check
```yaml
# .github/workflows/check.yml
name: Check
on: [push]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm ci
      - run: npm run lint
      - run: npm test -- --run
      - run: npm run build
```

With every push a computer somewhere checks whether everything's still working. It never forgets, and it isn't tired on Friday evening. That's called **CI**.

## Before you send the link
- [ ] Opened on a real phone, with mobile data
- [ ] Title and picture when sharing
- [ ] A sensible 404 page
- [ ] What happens without internet?
- [ ] No secrets in the code
- [ ] A fuse round it all, chapter 33

::: class
The first roti isn't round. You don't throw it away, you eat it, and make the second. Whoever only wants to serve round ones stays hungry.
:::

::: mistake
Pushing a key by accident, and then deleting it in the next commit. It's still in the history, and robots search GitHub for exactly that, within minutes. The only thing that helps: make the key *invalid* at once, and create a new one.
:::

### A "stupid" question: does it cost anything?
For private projects, no. The free plans are enough for a long time. A domain of your own costs roughly as much as two pizzas a year, and it looks good on a CV.

## Check yourself
::: ask Why is there a 404 when reloading /courses/42?
The server is looking for a file of that name. It has to give out `index.html` for all addresses.
:::
::: ask What do you do when a key has landed on GitHub?
Make it invalid immediately and create a new one. Deleting it from the code isn't enough.
:::
::: ask What's in dist?
The finished app: HTML, packed JavaScript, CSS and pictures.
:::
::: ask Interview: what happens between git push and the live page?
CI installs, checks the code, runs the tests, and builds. If everything is green, the hosting puts the static files onto its servers. A branch gets a preview, `main` goes live.
:::
::: try Put any project online today. Even the half-finished one. Send the link to one person.
And ask only one question: "What did you want to do there, and couldn't?"
:::

::: remember
Open the drawer. First build and preview, then push. A pushed key is a burnt key. And the first roti isn't round.
:::
