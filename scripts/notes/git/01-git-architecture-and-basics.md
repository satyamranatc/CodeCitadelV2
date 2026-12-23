# What Git Is and How It Thinks
part: Save your work
> Why "final_v2_really_final.zip" is no plan, and what a commit really is.
---
## A photo album of your project
You know this folder. Everybody has one:

```text
project.zip
project_final.zip
project_final_v2.zip
project_final_v2_REALLY_final.zip
```

A week later nobody knows which one works. And that's only you. Now imagine ten people mailing such files around.

**Git** ends this. It's a small program that takes a *photo* of your whole project whenever you tell it to. Each photo is called a **commit**. It holds three things: how every file looked at that moment, a short note, and who took it.

@art commits
{"shots":[{"do":["git init","echo a > a","git add .","git commit -m \"Home page\"","echo b > b","git add .","git commit -m \"Menu\"","echo c > c","git add .","git commit -m \"Contact\"","echo d > d","git add .","git commit -m \"New colours\""]}]}
Four photos, in order. Each one knows which photo came before it. You can look at any of them again, whenever you like.
@end

::: class
A phone full of photos from your sister's wedding. You don't have "wedding_final.jpg". You have 400 moments in order, and you can jump to any of them. Git does this for code, with one difference: you decide when to press the button, and you write a line under every photo.
:::

Three things follow from this, and they're the reason every company uses Git:

- **You can go back.** Yesterday it worked? Then look at yesterday.
- **You can be brave.** Try a wild idea. If it fails, you return to the last photo.
- **You can work together.** Git can put the photos of two people together into one album.

## Git and GitHub are not the same
People mix these up all the time.

@art compare
{"left":{"title":"Git","sub":"The camera","points":["A program on your own computer","Takes the photos and keeps them","Works on a train without internet"]},"right":{"title":"GitHub","sub":"The shared album","points":["A website","Keeps a copy of your photos online","Others can see, comment and add"]}}
GitLab and Bitbucket are other albums. The camera is always the same.
@end

You can use Git for years without GitHub. The other way round makes little sense: an album needs photos.

## Three places: folder, staging area, history
This is the one picture to keep. If Git ever confuses you, come back here.

@art flow
{"items":[["Your folder","The files you edit. Git calls it the working tree"],["The staging area","What will be in the next photo. You choose it with git add"],["The history","All photos taken so far. git commit adds one"]]}
A change walks from top to bottom. It never jumps over the middle by itself.
@end

Why the middle step? Because you often did two things at once: you fixed a bug, and you also played with a colour. With the staging area you pick the bug fix first, take a photo of it, and then the colour. Two clean photos instead of one mess.

::: class
A group photo at a function. Everyone is standing around in the hall (your folder). You call some people onto the stage (*stage* them). Then you press the button (commit). Whoever isn't on the stage isn't in the photo, even though they're in the hall.
:::

So if something is missing from your commit, you now know why. It wasn't on the stage.

### What's inside a commit?
Let's open one and look:

```run
echo "<h1>My site</h1>" > index.html
git init --quiet
git add index.html
git commit --quiet -m "Add the home page"
%%
git log
git cat-file -p HEAD
```

The long number is the commit's **id**, worked out from everything inside it. Change a single comma, and you'd get another id. That's why nobody can secretly change an old photo. You never type the whole number: the first seven characters are enough.

The `tree` is the picture of all files. Later commits also have a line `parent`, the id of the photo before.

::: mistake
"Git saves only the differences." That's how many explain it, and then branches and merges sound like magic. Think of *complete photos*. Git compares two of them whenever you ask what changed. (On the disk it does save space very cleverly, but you never have to think about that.)
:::

## Installing and telling Git your name
| Computer | What you do |
|---|---|
| **Windows** | Download from `git-scm.com`. You also get *Git Bash*, a terminal that knows all the commands here |
| **Mac** | Type `git --version`. If it's missing, the Mac offers to install it |
| **Linux** | `sudo apt install git` |

Then introduce yourself, once for each computer. This name will stand on every commit:

```bash
git config --global user.name "Asha Verma"
git config --global user.email "asha@example.com"
git config --global init.defaultBranch main
```

Use the same email as on GitHub. Otherwise your commits won't be shown as yours there. If you don't want it to be public, GitHub gives you a *noreply* address under Settings, Emails.

```run
%%
git config user.name
git config user.email
```

## Pocket card
| Word | In one line |
|---|---|
| **Repository**, repo | Your project folder together with its whole history |
| **Commit** | One photo of all files, with a note and a name |
| **Staging area** | The stage: what will be in the next photo |
| **`.git`** | The hidden folder where the album lives. Delete it, and the history is gone |
| **HEAD** | "You are here" |
| **Remote** | A copy of the album somewhere else, such as on GitHub |

### A "stupid" question: I have Google Drive. Isn't that the same?
Drive keeps the *newest* version and a bit of history for each file. Git keeps the whole project as it was at one moment, with a sentence about why. And two people can work on the same file without treading on each other's toes.

## Check yourself
::: ask You changed two files but ran git add for only one. What's in the commit?
The change of that one file. The other change still waits in your folder, and nothing happened to it.
:::
::: ask Can you commit without internet?
Yes. Everything happens on your own computer. You need a connection only to send (push) or fetch (pull).
:::
::: ask You delete the folder .git by mistake. What's lost?
The history. The files you see are still there, as they are now. If you had pushed to GitHub, you can clone it again.
:::
::: ask Interview: what's the difference between Git and GitHub?
Git is a version control program that runs on your computer. GitHub is a website that hosts Git repositories and adds teamwork around them: pull requests, reviews, issues, automatic checks.
:::
::: ask Interview: why is Git called "distributed"?
Every clone holds the complete history, not only the newest files. There's no single computer that everything depends on. If the server dies, any laptop can bring it back.
:::
::: try Open a project you downloaded from GitHub, and look for the folder .git. Then count its commits.
`ls -a` shows hidden files (in Windows Explorer: View, Hidden items). `git rev-list --count HEAD` gives the number of commits.
:::

::: remember
A commit is a photo of your whole project, with a note. Changes go from the folder to the stage (`git add`) to the album (`git commit`).
:::
