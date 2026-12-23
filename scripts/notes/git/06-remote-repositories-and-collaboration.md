# GitHub: Push, Pull and Clone
part: Work with others
> Put your project online, and get it on any other computer.
---
## A second home for your work
Tea falls on the laptop. Is three months of work gone? Not if there's a second copy. Such a copy is called a **remote**, and the first one is nearly always named `origin`.

@art wire
{"actors":[["You","laptop"],["GitHub","cloud"],["Riya","laptop"]],"steps":[[0,1,"git push","Your new commits go up."],[1,2,"git clone","Riya gets the whole project with its full history. Only the first time."],[2,1,"git push","She sends her commits."],[1,0,"git pull","You bring them down to you."]]}
You never send anything to Riya directly. Everyone meets at GitHub.
@end

| Word | What it does |
|---|---|
| **clone** | Download a project for the first time, with everything |
| **push** | Send your new commits up |
| **fetch** | Look what's new up there, and change nothing here |
| **pull** | Fetch, and merge it in at once |

## remote, push and pull
On GitHub: **New repository**, give it a name, and leave everything else empty. If you tick "Add a README", GitHub makes a first commit of its own, and then your histories don't fit. Then:

```bash
git remote add origin git@github.com:asha/my-site.git
git push -u origin main
```

Let's play this through for real. Instead of GitHub there's a second folder here. For Git that's exactly the same:

```run
git init --quiet --bare ~/github/my-site.git; git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"
%%
git remote add origin ~/github/my-site.git
git push -u origin main
git status
```

`-u` means: remember that this branch belongs to that one. You need it once for each branch. From then on a plain `git push` is enough, and `git status` tells you whether you're ahead or behind.

Tired of typing `-u origin menu` for every new branch? Set this once, and plain `git push` always works:

```bash
git config --global push.autoSetupRemote true
```

## fetch and pull
Riya has pushed something. `git fetch` only updates what you *know* about GitHub. It moves the note `origin/main`, nothing else:

```run
git init --quiet --bare ~/github/my-site.git; git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"; git remote add origin ~/github/my-site.git; git push --quiet -u origin main; git clone --quiet ~/github/my-site.git ~/riya; (cd ~/riya && echo "<p>About</p>" > about.html && git add . && git commit --quiet -m "Add an about page" && git push --quiet)
%%
git fetch --quiet
git status --short --branch
git log --oneline main..origin/main
git pull
ls
```

`main..origin/main` reads as: what does `origin/main` have that `main` doesn't? A lovely way to look before you take.

@art commits
{"shots":[{"name":"After git fetch","do":["git init","echo a > a","git add .","git commit -m \"Start\"","git remote add origin x","git push -u origin main","teammate b.txt hello","git fetch"]},{"name":"After git pull","do":["git init","echo a > a","git add .","git commit -m \"Start\"","git remote add origin x","git push -u origin main","teammate b.txt hello","git pull"]}]}
fetch moves only the white note. pull brings your own note along.
@end

::: class
`fetch` is looking into the letter box and reading who has written. `pull` is taking the letters in and answering them. In the morning I look first.
:::

## HTTPS, SSH and keys
GitHub wants to know who's pushing. Your account password doesn't work in the terminal any more. There are two ways:

@art compare
{"left":{"title":"HTTPS","sub":"https://github.com/...","points":["The quickest start","gh auth login signs you in","Works behind every company firewall"]},"right":{"title":"SSH","sub":"git@github.com:...","points":["A key pair instead of a password","Set it up once, then forget it","What most developers use"]}}
Both are equally safe. Choose one, and stay with it.
@end

SSH in four steps:

```bash
ssh-keygen -t ed25519 -C "asha@example.com"     # make a key pair, press Enter
cat ~/.ssh/id_ed25519.pub                       # show the PUBLIC half
# paste it on GitHub: Settings, SSH and GPG keys, New SSH key
ssh -T git@github.com                           # Hi asha! You've successfully authenticated
```

The file that ends in `.pub` is the lock: you may hang it up anywhere. The one without `.pub` is the key: it never leaves your laptop, not even to a teacher.

## When a push is rejected
Sooner or later everybody sees this:

```run
git init --quiet --bare ~/github/my-site.git; git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"; git remote add origin ~/github/my-site.git; git push --quiet -u origin main; git clone --quiet ~/github/my-site.git ~/riya; (cd ~/riya && echo "<p>About</p>" > about.html && git add . && git commit --quiet -m "Add an about page" && git push --quiet); echo "<p>Call us</p>" > contact.html; git add .; git commit --quiet -m "Add a contact page"
%%
git push
```

GitHub isn't angry. Riya was faster, and if it took yours now, hers would be overwritten. So take hers in first:

```run
git init --quiet --bare ~/github/my-site.git; git init --quiet; echo "<h1>Shop</h1>" > index.html; git add .; git commit --quiet -m "Start"; git remote add origin ~/github/my-site.git; git push --quiet -u origin main; git clone --quiet ~/github/my-site.git ~/riya; (cd ~/riya && echo "<p>About</p>" > about.html && git add . && git commit --quiet -m "Add an about page" && git push --quiet); echo "<p>Call us</p>" > contact.html; git add .; git commit --quiet -m "Add a contact page"
%%
git pull --rebase --quiet
git push --quiet
git log --oneline
```

`--rebase` puts your commit behind hers, so there's no extra knot. A plain `git pull` works too. If Git complains about *divergent branches*, it wants you to choose once: `git config --global pull.rebase true`.

::: mistake
Answering "rejected" with `git push --force`. Force means: throw away what's there and take mine. Riya's work is gone from GitHub. On a branch that only you use it's sometimes needed. Then take `git push --force-with-lease`: it stops if somebody else has pushed in the meantime.
:::

## Pocket card
| I want to | Command |
|---|---|
| Get a project | `git clone <address>` |
| Connect mine | `git remote add origin <address>` |
| First push of a branch | `git push -u origin branch` |
| Send | `git push` |
| Look | `git fetch`, then `git status` |
| Take | `git pull` |
| Where does origin go? | `git remote -v` |
| Make mine exactly like GitHub | `git fetch`, then `git reset --hard origin/main` |

The last one throws away your own commits that aren't pushed. Sometimes that's exactly what you want.

### A "stupid" question: fetch, pull... why isn't one enough?
Because sometimes you want to *look* before you let it in. `fetch` brings the post to the letter box. `pull` opens it as well and lays it on your desk.

## Check yourself
::: ask You committed, but GitHub doesn't show it. Why?
You didn't push. A commit lives only on your computer until then.
:::
::: ask What's the difference between fetch and pull?
Fetch only looks and changes none of your files. Pull is fetch and merge together.
:::
::: ask After cloning on a new laptop, the app says a key is missing. A bug?
No, that's right. `.env` is ignored, so it was never on GitHub. Copy `.env.example` and fill in the values.
:::
::: ask Interview: what's the difference between main and origin/main?
`main` is my own branch. `origin/main` is a note of where `main` was on GitHub when I last asked. Only fetch, pull and push move it.
:::
::: try Put a project of yours on GitHub, and clone it into a second folder. Push from one, pull in the other.
You're now two people. Try to get a rejected push as well: commit in both folders and push twice.
:::

::: remember
Commit is for you, push is for the others. Rejected means: pull first, then push. Never answer with force.
:::
