import { ask, scene, type Path } from "./types";

const FIRST = ["git init", 'echo "<h1>My site</h1>" > index.html', "git add .", 'git commit -m "Add the home page"'];
const TWO = [...FIRST, 'echo "body { margin: 0 }" > style.css', "git add .", 'git commit -m "Add a stylesheet"'];
const SHARED = [...TWO, "git remote add origin git@github.com:you/project.git", "git push -u origin main"];
const SPLIT = [...TWO, "git switch -c menu", 'echo "<nav>Menu</nav>" > menu.html', "git add .", 'git commit -m "Add a menu"', "git switch main"];

export const GIT: Path = {
  id: "git", name: "Git", art: "tree", guide: "Branch", line: "Never lose your work again",
  about: "Learn Git by typing it. Every chapter has a real terminal and a living picture of your history, so you see what each command does.",
  levels: [
    { name: "Save points", goal: "Take a snapshot of your work, and find your way back to it.", art: "books", chapters: [
      { slug: "first-commit", title: "Your first save point", hook: "final.zip, final2.zip, final-really.zip. There is a better way.", steps: [
        scene("A game with save points", `In a game, you save before the big fight. If it goes wrong, you load, and nothing is lost.

*Git* does that for a folder. A save point is called a *commit*: a picture of all your files at that moment, with a short note and your name.`, undefined, "Commit early, commit often. It costs nothing."),
        scene("Wake Git up", `At first, Git knows nothing about your folder. One command changes that. It makes a hidden folder named \`.git\`, where all the save points will live.

Type it into the terminal, or press the hint.`, { v: "git", start: ['echo "<h1>My site</h1>" > index.html'], task: "Turn this folder into a Git repository.", goal: ["ready"], tips: ["git init"] }),
        scene("Choose, then save", `Saving takes two steps. First you *choose* what belongs in the picture, with \`git add\`. Then you take it, with \`git commit\`.

Watch the file move through the three places above the terminal.`, { v: "git", start: ["git init", 'echo "<h1>My site</h1>" > index.html'], task: "Save index.html in your first commit.", goal: ["commits:1", "file:index.html", "clean"], tips: ["git add index.html", 'git commit -m "Add the home page"'] }, "add chooses, commit saves."),
        ask("What is a commit?", ["A picture of all your files at one moment, with a note", "A copy on GitHub", "A list of errors", "A zip file in your downloads"], "GitHub comes much later. A commit lives on your own computer."),
        scene("Do it again, alone", `Now a second one, without help. A new file is already there. Choose it and save it with a message that says what it does.`, { v: "git", start: [...FIRST, 'echo "body { margin: 0 }" > style.css'], task: "Make a second commit that contains style.css.", goal: ["commits:2", "file:style.css", "clean"], tips: ["git add style.css", 'git commit -m "Add a stylesheet"'] }),
      ], test: [
        ask("Which command turns a folder into a repository?", ["git init", "git add", "git start", "git commit"], "It creates the hidden .git folder."),
        ask("You typed git commit but your new file isn't in it. Why?", ["You didn't add it first", "Files need a number in their name", "Git only saves HTML", "You have no internet"], "Only what was chosen with add goes into the picture."),
        ask("Do you need the internet to commit?", ["No, commits live on your computer", "Yes, always", "Only for big files", "Only on Windows"], "Git works completely offline. Only push, pull and fetch need a line."),
        ask("What happens if you delete the .git folder?", ["The whole history is gone, the files stay", "The files are deleted", "Nothing, it's only a cache", "GitHub brings it back by itself"], "All save points live in there."),
        ask("How often should you commit?", ["After each small step that works", "Once, when the project is finished", "Every evening at eight", "Only when something is broken"], "Small save points are easy to understand and easy to undo."),
      ] },
      { slug: "three-places", title: "The three places", hook: "If you understand this one picture, Git stops being magic.", steps: [
        scene("Table, box, shelf", `Imagine packing parcels. Your things lie on the *table*. You put some of them into a *box*. Then you close the box, write a label on it, and put it on the *shelf*.

The table is your folder. The box is the *staging area*. The shelf is the history.`, { v: "cards", items: [["Table", "The working directory: your files, as you see them in the editor."], ["Box", "The staging area: what will be in the next commit."], ["Shelf", "The repository: every commit you've ever made."]] }),
        scene("Ask where you are", `\`git status\` is the command you'll type most often. It tells you what lies on the table and what's in the box. It never changes anything, so ask as often as you like.

Two files were changed. Put only one into the box and ask for the status before and after.`, { v: "git", start: [...TWO, 'echo "<h1>Hello Indore</h1>" > index.html', 'echo "body { margin: 8px }" > style.css'], task: "Stage index.html, but leave style.css on the table.", goal: ["staged:index.html", "unstaged:style.css"], tips: ["git status", "git add index.html", "git status"] }, "Lost? git status."),
        ask("Why is there a box at all? Why not save everything at once?", ["So that one commit can hold exactly one topic", "Because disks are small", "So that Git has time to think", "It's a mistake from the past"], "You fixed a bug and also changed a colour. Two commits tell that story better than one."),
        scene("What exactly did I change?", `\`git diff\` compares the table with the box. Lines with a minus were there before, lines with a plus are new. \`git diff --staged\` compares the box with the shelf.

Look first, then make two separate commits, one for each file.`, { v: "git", start: [...TWO, 'echo "<h1>Hello Indore</h1>" > index.html', 'echo "body { margin: 8px }" > style.css'], task: "Save both changes, but in two separate commits.", goal: ["exactly:4", "clean"], tips: ["git diff", "git add index.html", 'git commit -m "Greet visitors from Indore"', "git add style.css", 'git commit -m "Add some space around the page"'] }),
        ask("You add a file, then change it again, then commit. What is saved?", ["The version from the moment of add", "The newest version", "Both versions", "Nothing"], "The box holds a copy. Later changes are still on the table until you add again."),
      ], test: [
        ask("Where does git add put a change?", ["Into the staging area", "Into the last commit", "On GitHub", "In the trash"], "From the table into the box."),
        ask("What does git status change?", ["Nothing", "It saves all files", "It deletes new files", "It moves the last commit"], "It only looks. You can ask a hundred times a day."),
        ask("Which command shows what is staged, line by line?", ["git diff --staged", "git diff", "git log", "git add -v"], "Plain git diff shows what is not staged yet."),
        ask("\"Changes not staged for commit\" means:", ["The file was changed, but not chosen yet", "The file is lost", "The commit has failed", "Git doesn't know this file"], "A file Git has never seen would be under \"Untracked files\"."),
        ask("You fixed a login bug and changed a colour. What's best?", ["Two commits, one for each", "One commit called \"changes\"", "No commit, it's too small", "Two repositories"], "If the colour turns out wrong, you can undo it without losing the bug fix."),
      ] },
      { slug: "history", title: "A history worth reading", hook: "In six months you'll ask: who wrote this, and why? It was you.", steps: [
        scene("Walk back in time", `\`git log\` shows the commits, newest first. Each has an *id*, a strange word such as \`3f9a1c2\`. It's worked out from the content, so it can't be faked by accident.

With \`--oneline\` you get one line for each. *HEAD* marks where you are now.`, { v: "git", start: [...TWO, 'echo "<p>Call us</p>" > contact.html', "git add ."], task: "Save the staged file, then read the history in short form.", goal: ["exactly:3", "clean"], tips: ['git commit -m "Add a contact page"', "git log --oneline"] }),
        scene("Say what it does", `A good message finishes this sentence: "If I take this commit, it will…" *Add a contact page*. *Fix the login on phones*.

Turn the cards: which messages would help you in six months?`, { v: "cards", items: [["\"update\"", "Useless. Every commit is an update."], ["\"Fix login on phones\"", "Good. You know what and where."], ["\"final final 2\"", "Please don't."], ["\"Stop double payments on slow lines\"", "Very good. It even says why."]] }, "Short, in the present tense, one topic."),
        ask("Which message is the most helpful?", ["Show an error when the email is empty", "changes", "Work from Tuesday", "asdf"], "It says what's different now. The date is saved by Git anyway."),
        scene("Things Git must never see", `Passwords and keys don't belong in the history. Neither do folders you can rebuild at any time, such as \`node_modules\`.

Write their names into a file called \`.gitignore\`, and Git looks past them.`, { v: "git", start: [...TWO, 'echo "DB_PASSWORD=mango" > .env'], task: "Make Git ignore .env, and commit the .gitignore file.", goal: ["ignored:.env", "file:.gitignore", "clean"], tips: ['echo ".env" > .gitignore', "git add .gitignore", 'git commit -m "Keep secrets out of the repository"'] }, "Ignore secrets before the first commit, not after."),
        ask("You pushed a password to GitHub, then deleted the file in a new commit. Are you safe?", ["No, it's still in the history, so change the password", "Yes, the file is gone", "Yes, after five minutes", "Only if the repository has no stars"], "Every old commit still contains it. Treat the password as known and replace it."),
      ], test: [
        ask("What is HEAD?", ["The place in history where you are now", "The first commit", "The title of the page", "The owner of the repository"], "Usually it points to a branch, and that to its newest commit."),
        ask("What belongs in .gitignore?", ["node_modules and .env", "index.html", "The README", "All tests"], "What can be rebuilt, and what is secret."),
        ask("What does git log --oneline show?", ["One line for each commit, newest first", "One line of each file", "Only the first commit", "Who is online"], "Id and message, short enough for a whole screen."),
        ask(".env is already committed. You add it to .gitignore. What happens?", ["Git keeps tracking it, because it already knows it", "It disappears from the history", "It's encrypted", "Git refuses to work"], "Ignoring works only for files Git doesn't track yet. You'd need git rm --cached .env, and a new password."),
        ask("What makes a good commit message?", ["It says what the change does", "It's as long as possible", "It contains the time", "It's funny"], "Time and author are saved anyway."),
      ] },
    ] },
    { name: "Undo without fear", goal: "Three kinds of undo, and which one is safe when.", art: "gear", chapters: [
      { slug: "restore", title: "Take it back", hook: "You broke something a minute ago. Nothing is committed yet.", steps: [
        scene("Throw away what's on the table", `You tried something, and now the page is broken. You want the file back as it was.

\`git restore\` takes it from the box and puts it on the table. Careful: what you throw away here was never saved, so it's gone for good.`, { v: "git", start: [...TWO, 'echo "oops, everything is broken" > index.html'], task: "Bring index.html back to the saved version.", goal: ["clean", "exactly:2"], tips: ["git status", "git restore index.html", "cat index.html"] }, "restore is one of the few commands that can really lose work."),
        scene("Take it out of the box", `You added too much. The change itself is fine, it just shouldn't be in the next commit.

\`git restore --staged\` takes it out of the box. Your work on the table isn't touched.`, { v: "git", start: [...TWO, 'echo "<h1>New title</h1>" > index.html', 'echo "just testing" > test.txt', "git add ."], task: "Take test.txt out of the staging area, then commit only the new title.", goal: ["exactly:3", "nofile:test.txt", "unstaged:test.txt"], tips: ["git restore --staged test.txt", "git status", 'git commit -m "Write a better title"'] }),
        ask("Which command can destroy work that was never saved?", ["git restore index.html", "git restore --staged index.html", "git status", "git log"], "It overwrites your file. With --staged only the box changes."),
        scene("Put it aside for a moment", `You're in the middle of something, and the phone rings: urgent bug! You can't commit half a feature.

\`git stash\` puts everything into a drawer, and the table is clean. \`git stash pop\` takes it out again.`, { v: "git", start: [...TWO, 'echo "half a new page" > index.html'], task: "Put your changes aside, commit an urgent fix in style.css, then bring them back.", goal: ["exactly:3", "unstaged:index.html", "unstashed"], tips: ["git stash", 'echo "body { margin: 0; color: black }" > style.css', 'git commit -am "Make the text readable"', "git stash pop"] }, "The drawer is for hours, not for weeks."),
      ], test: [
        ask("You want your file back as in the last commit, nothing staged. Which command?", ["git restore file", "git stash pop", "git add file", "git log file"], "It copies the saved version over yours."),
        ask("You added a file by mistake. How do you take it out of the box, keeping your work?", ["git restore --staged file", "git restore file", "rm file", "git commit file"], "--staged only touches the staging area."),
        ask("What does git stash do?", ["Puts your changes aside and cleans the table", "Deletes your changes", "Sends them to GitHub", "Makes a new branch"], "git stash pop brings them back."),
        ask("A new file Git has never seen: does plain git stash take it along?", ["No, only with -u", "Yes, always", "Only if it's small", "Only on main"], "Untracked files stay on the table unless you say git stash -u."),
        ask("Which of these can you not get back with Git?", ["Changes you never committed, staged or stashed", "The commit before last", "A merged branch", "An old version of a file"], "Git can only return what you once gave it."),
      ] },
      { slug: "rewind", title: "Rewind the last commit", hook: "A typo in the message, a forgotten file, or a commit that came too early.", steps: [
        scene("Fix the last one", `You committed, and one second later you see the typo. Or a file is missing.

\`git commit --amend\` replaces the last commit with a better one. Look at the picture: the old one isn't changed. A new one takes its place.`, { v: "git", start: [...FIRST, 'echo "<p>Call us</p>" > contact.html', 'echo "p { color: navy }" > style.css', "git add contact.html", 'git commit -m "Ad contcat page"'], task: "Add the forgotten style.css to the last commit and give it the message \"Add contact page\".", goal: ["exactly:2", "file:style.css", "has:Add contact page", "clean"], tips: ["git add style.css", 'git commit --amend -m "Add contact page"'] }),
        scene("Move the pointer back", `A branch is only a pointer to a commit. \`git reset\` moves that pointer. \`HEAD~1\` means: one before now.

What happens to your work depends on one word. Try \`--soft\`: the commit is gone, and its content is back in the box.`, { v: "git", start: [...TWO, 'echo "<p>Half done</p>" > about.html', "git add .", 'git commit -m "Add about page"'], task: "Undo the last commit, but keep about.html staged.", goal: ["exactly:2", "staged:about.html"], tips: ["git reset --soft HEAD~1", "git status"] }),
        scene("Soft, mixed, hard", `All three move the pointer. They differ in what else they clean up.`, { v: "cards", items: [["--soft", "Only the pointer moves. Your changes are in the box."], ["--mixed, the default", "Pointer and box. Your changes are on the table."], ["--hard", "Pointer, box and table. Your changes are gone from all three."]] }, "soft: box. mixed: table. hard: nowhere."),
        ask("You want to undo the last commit and keep working on its files. What don't you use?", ["git reset --hard HEAD~1", "git reset --soft HEAD~1", "git reset HEAD~1", "git commit --amend"], "--hard also takes the files off your table."),
        scene("Even hard isn't the end", `You used \`--hard\`, and your heart stops. Breathe. Git writes down every place HEAD has ever been. \`git reflog\` shows that diary.

The lost commit is still there, pale in the picture. Find its id and go back to it.`, { v: "git", start: [...TWO, 'echo "three days of work" > shop.html', "git add .", 'git commit -m "Add the shop"', "git reset --hard HEAD~1"], task: "The commit \"Add the shop\" was thrown away. Bring it back.", goal: ["has:Add the shop", "file:shop.html", "clean"], tips: ["git reflog", "git reset --hard HEAD@{1}"] }, "What was committed once is hard to lose."),
      ], test: [
        ask("What does HEAD~1 mean?", ["The commit before the current one", "The first commit", "One file", "The next commit"], "HEAD~2 would be two steps back."),
        ask("What does --amend really do?", ["It makes a new commit in place of the last one", "It changes the old commit itself", "It deletes the history", "It adds a comment"], "That's why the id changes, and why you don't do it after pushing."),
        ask("git reset without any option: where are your changes afterwards?", ["On the table, not staged", "In the box", "Gone", "On GitHub"], "That's --mixed, the default."),
        ask("You lost a commit with reset --hard. Where do you look?", ["git reflog", "git status", "The trash of your computer", "git add"], "It lists every position HEAD has had, by default for about 90 days."),
        ask("Which undo keeps the changes staged?", ["git reset --soft HEAD~1", "git reset --hard HEAD~1", "git restore .", "git stash drop"], "Only the pointer moves, the box stays full."),
      ] },
      { slug: "revert", title: "Undo in public", hook: "Others already have your commit. You can't simply make it disappear.", steps: [
        scene("Don't tear pages out", `Once a commit is shared, others have built on it. If you remove it, your history and theirs no longer fit together.

So you do what a bookkeeper does. You don't tear out the page. You write a new line that cancels the wrong one. That's \`git revert\`.`, { v: "git", start: [...SHARED, 'echo "<marquee>SALE</marquee>" > banner.html', "git add .", 'git commit -m "Add a blinking banner"', "git push"], task: "Undo the banner with a new commit, and push it.", goal: ["exactly:4", "nofile:banner.html", "pushed:main"], tips: ["git revert HEAD", "git push"] }, "Private: reset. Public: revert."),
        ask("What does git revert do to the old commit?", ["Nothing, it adds a new one with the opposite change", "It deletes it", "It hides it from others", "It renames it"], "The history stays honest: you can see that it was done, and undone."),
        scene("Not only the last one", `You can also revert a commit in the middle. The ones after it stay. Find its id in the log.`, { v: "git", start: [...TWO, 'echo "alert(1)" > popup.js', "git add .", 'git commit -m "Add an annoying popup"', 'echo "<p>Call us</p>" > contact.html', "git add .", 'git commit -m "Add contact page"'], task: "Remove the popup, but keep the contact page.", goal: ["nofile:popup.js", "file:contact.html", "exactly:5", "clean"], tips: ["git log --oneline", "git revert HEAD~1"] }),
        scene("Which undo?", `Four situations. Decide first, then turn the card.`, { v: "cards", items: [["Changed a file, nothing committed", "git restore file"], ["Committed, not pushed, want to do it better", "git reset --soft HEAD~1, or --amend"], ["Committed and pushed", "git revert"], ["I need a clean table for ten minutes", "git stash"]] }),
        ask("A bug is live, and it came with a commit from yesterday that's already pushed. What's the calm way?", ["git revert that commit and push", "git reset --hard and force push", "Delete the repository", "Wait for the weekend"], "It's quick, nobody's copy breaks, and you can look for the cause afterwards."),
      ], test: [
        ask("When do you use revert instead of reset?", ["When others already have the commit", "When you are in a hurry", "Only for pictures", "Never, they're the same"], "reset rewrites the history, revert only adds to it."),
        ask("After a revert, how many commits are there?", ["One more than before", "One fewer than before", "The same number", "None"], "The cancelling entry is a commit itself."),
        ask("Can you revert a commit that isn't the newest?", ["Yes, the later ones stay", "No, never", "Only with the internet", "Only the first one"], "Only if later commits changed the same lines do you have to solve a conflict."),
        ask("Why is a force push after reset dangerous on main?", ["It can wipe out commits of your teammates", "It costs money", "It makes Git slower", "It changes your password"], "The branch on the server is replaced by your version."),
        ask("You reverted by mistake. What now?", ["Revert the revert", "Nothing can be done", "Reinstall Git", "Delete .git"], "It's only a commit, so it can be undone like any other."),
      ] },
    ] },
    { name: "Parallel worlds", goal: "Try something big without touching what works, and bring it home.", art: "tree", chapters: [
      { slug: "branches", title: "A world of your own", hook: "Try a wild idea. If it fails, nobody will ever know.", steps: [
        scene("A branch is a name tag", `Many think a branch is a copy of all files. It isn't. It's a name tag that sticks on one commit and moves along when you save.

That's why making one takes no time, even in a huge project. Watch the labels in the picture.`, { v: "git", start: TWO, task: "Make a branch named menu and switch to it.", goal: ["branch:menu", "on:menu"], tips: ["git switch -c menu", "git branch"] }, "git switch -c name: make it and go there."),
        scene("Save in the new world", `You're on \`menu\` now. Commit something, and look: only the tag \`menu\` moves on. \`main\` stays where it was.`, { v: "git", start: [...TWO, "git switch -c menu"], task: "Commit a new file menu.html on the branch menu.", goal: ["on:menu", "file:menu.html", "exactly:3", "clean"], tips: ['echo "<nav>Menu</nav>" > menu.html', "git add .", 'git commit -m "Add a menu"'] }),
        scene("Now you see it, now you don't", `Switch back to \`main\` and look at your files. menu.html has gone! Nothing is lost. Git has put the files of \`main\` on your table.`, { v: "git", start: [...SPLIT, "git switch menu"], task: "Go to main, list the files, and make one commit there too.", goal: ["on:main", "exactly:3", "nofile:menu.html", "clean"], tips: ["git switch main", "ls", 'echo "<h1>Welcome</h1>" > index.html', 'git commit -am "Welcome the visitors"'] }),
        ask("You switch to main and your new file has disappeared. What happened?", ["It's saved on the other branch", "Git deleted it", "Your disk is broken", "You forgot to push"], "Switch back, and it's there again."),
        ask("How big is a new branch on your disk?", ["Almost nothing, it's just a pointer", "As big as the project", "Half of the project", "1 GB"], "A tiny file with the id of one commit."),
      ], test: [
        ask("What is a branch?", ["A movable pointer to a commit", "A copy of all files", "A folder on GitHub", "A backup"], "When you commit, it moves forward by one."),
        ask("What does git switch -c login do?", ["Makes the branch login and goes there", "Copies the login file", "Closes the branch", "Counts logins"], "-c stands for create."),
        ask("You have uncommitted changes, and Git refuses to switch. What do you do?", ["Commit or stash them first", "Delete the branch", "Restart the computer", "Use a shorter name"], "Git refuses when switching would overwrite your work."),
        ask("Which branch moves when you commit?", ["The one HEAD points to", "All of them", "Always main", "The oldest one"], "The others don't notice anything."),
        ask("Why not simply work on main?", ["main should always work, so that it can go live", "main is read-only", "main is slower", "Git charges for main"], "Half-finished things stay in their own world until they're ready."),
      ] },
      { slug: "merge", title: "Two worlds become one", hook: "The idea worked. Bring it home.", steps: [
        scene("When nothing happened at home", `Your branch is ready, and nobody has touched \`main\` meanwhile. Then there's nothing to mix. Git just moves the tag \`main\` forward. It's called a *fast-forward*.

Go to the branch that should *receive*, and name the one that should come in.`, { v: "git", start: SPLIT, task: "Bring the branch menu into main.", goal: ["on:main", "file:menu.html", "exactly:3", "straight"], tips: ["git merge menu"] }, "Stand on the receiver, name the giver."),
        scene("When both moved on", `This time \`main\` has a new commit too. The lines have parted. Git looks for the last point they shared and adds up both changes.

The result is a commit with *two parents*. You can see it in the picture.`, { v: "git", start: [...SPLIT, 'echo "<p>Call us</p>" > contact.html', "git add .", 'git commit -m "Add contact page"'], task: "Merge menu into main, so that both pages are there.", goal: ["on:main", "joined", "file:menu.html", "file:contact.html", "clean"], tips: ["git merge menu", "git log --oneline"] }),
        ask("You're on main and type git merge menu. Which branch changes?", ["main", "menu", "Both", "Neither"], "The one you're standing on receives. menu stays as it was."),
        scene("Tidy up", `After a merge, the tag isn't needed any more. The commits stay, only the name goes.

\`-d\` is careful: it refuses if something would be lost.`, { v: "git", start: [...SPLIT, "git merge menu"], task: "Delete the branch menu.", goal: ["gone:menu", "file:menu.html"], tips: ["git branch -d menu", "git branch"] }),
        ask("What's lost when you delete a merged branch?", ["Only the name", "All its commits", "The files it added", "The history of main"], "The commits are now reachable from main."),
      ], test: [
        ask("What is a fast-forward?", ["The pointer moves ahead, without a new commit", "A very quick computer", "A merge with conflicts", "A push without internet"], "It's possible when the receiving branch has nothing new of its own."),
        ask("How many parents does a merge commit have?", ["Two", "None", "One", "Four"], "One from each line that met there."),
        ask("You want login in main. What's the right order?", ["git switch main, then git merge login", "git switch login, then git merge main", "git merge main login", "git add login"], "Stand on the receiver first."),
        ask("git branch -d says \"not fully merged\". What does it mean?", ["Its commits exist nowhere else yet", "The branch is too old", "Git is busy", "You need to be admin"], "Git protects you from losing them."),
        ask("From where does Git compare both sides?", ["From the last commit they have in common", "From the very first commit", "From the newest one", "From GitHub"], "That's called the merge base."),
      ] },
      { slug: "conflicts", title: "When both are right", hook: "CONFLICT isn't an error. It's a question, and only you can answer it.", steps: [
        scene("Why Git asks", `Two people changed the *same place* in different ways. Git could guess, but a wrong guess would be worse than a question. So it stops and shows you both.`, { v: "lines", title: "index.html during a conflict", rows: [["<<<<<<< HEAD", "From here: what you have"], ["<h1>Welcome to Indore</h1>", "Your version"], ["=======", "The border"], ["<h1>Learn to code</h1>", "Their version"], [">>>>>>> title", "Up to here: what came in"]] }),
        ask("When does a conflict happen?", ["Both sides changed the same place differently", "Two people work on the same day", "Two files have the same size", "Someone forgot to push"], "Different files, or places far apart in one file, are joined without a question."),
        scene("Solve your first one", `Three steps: write the file the way it should be, without the markers. Say with \`git add\` that it's solved. Finish with \`git commit\`.

You decide what's right: yours, theirs, or something new made of both.`, { v: "git", start: [...FIRST, "git switch -c title", 'echo "<h1>Learn to code</h1>" > index.html', 'git commit -am "Say what we do"', "git switch main", 'echo "<h1>Welcome to Indore</h1>" > index.html', 'git commit -am "Say where we are"'], task: "Merge title into main and solve the conflict. The heading should contain both ideas.", goal: ["joined", "clean", "on:main"], tips: ["git merge title", "cat index.html", 'echo "<h1>Learn to code in Indore</h1>" > index.html', "git add index.html", 'git commit -m "Merge both titles"'] }, "Write it, add it, commit it."),
        scene("The emergency exit", `You're in the middle of a conflict and don't understand a thing? Go back to before the merge, as if nothing had happened.`, { v: "git", start: [...FIRST, "git switch -c title", 'echo "<h1>Learn to code</h1>" > index.html', 'git commit -am "Say what we do"', "git switch main", 'echo "<h1>Welcome to Indore</h1>" > index.html', 'git commit -am "Say where we are"', "git merge title"], task: "You're in the middle of a conflict. Cancel the merge.", goal: ["clean", "exactly:2", "straight"], tips: ["git merge --abort", "git status"] }),
        scene("Fewer of them", `You can't avoid conflicts completely, but you can keep them small.`, { v: "cards", items: [["Small branches", "Two days, not two months. Less time means less to collide."], ["Bring main in often", "Ten small conflicts are easier than one huge one."], ["Talk", "\"I'm rewriting the header today.\" One sentence saves an hour."], ["One style for everyone", "A formatter such as Prettier stops fights about spaces."]] }),
      ], test: [
        ask("What's between <<<<<<< HEAD and =======?", ["Your own version", "The incoming version", "The old version", "An error message"], "The incoming one stands below the border."),
        ask("You've solved the conflict in the file. What's next?", ["git add, then git commit", "git push", "git merge again", "Nothing, Git notices it"], "add tells Git that this file is settled."),
        ask("How do you cancel a merge you're stuck in?", ["git merge --abort", "git init", "Delete the file", "git stash pop"], "Everything is as it was before the merge."),
        ask("Markers such as <<<<<<< are in your committed code. What happened?", ["Somebody saved the file without solving the conflict", "That's normal HTML", "Git always leaves them in", "The browser added them"], "They're only text. Git can't know what you meant, so check before you add."),
        ask("What helps most against big conflicts?", ["Short branches that are merged often", "One branch for a whole year", "Never working in a team", "Bigger files"], "The longer two lines are apart, the more they differ."),
      ] },
    ] },
    { name: "Working together", goal: "Share your work, take in others', and never be afraid of a red message.", art: "rocket", chapters: [
      { slug: "remote", title: "A second home", hook: "Your laptop falls into the tea. Is your work gone?", steps: [
        scene("Git isn't GitHub", `*Git* is the tool on your computer. *GitHub* is a website that keeps a second copy, so that others can reach it.

Such a copy is a *remote*. The first one is usually named \`origin\`. Sending is *push*, fetching is *pull*.`, { v: "wire", actors: [["You", "laptop"], ["origin", "cloud"], ["Riya", "laptop"]], steps: [[0, 1, "push", "Your commits go up."], [1, 2, "clone", "Riya gets the whole project, with its full history."], [2, 1, "push", "She sends her commits."], [1, 0, "pull", "You bring them to your laptop."]] }),
        scene("Connect and send", `Tell Git once where the second home is. Then push. With \`-u\` it remembers the connection, so afterwards a plain \`git push\` is enough.`, { v: "git", start: TWO, task: "Connect origin and push main.", goal: ["remote", "pushed:main"], tips: ["git remote add origin git@github.com:you/project.git", "git push -u origin main"] }, "-u only the first time."),
        ask("Your commit isn't on GitHub. Why?", ["You committed but didn't push", "GitHub is closed at night", "Commits need a week", "The message was too short"], "A commit lives on your computer until you push it."),
        scene("Look first, then take", `\`git fetch\` asks what's new and moves only the tag \`origin/main\`. Your own files stay as they are. \`git pull\` is fetch and merge in one.

Riya has sent something. Fetch it, look at the picture, then bring it in.`, { v: "git", start: [...SHARED, 'teammate about.html "<p>About us</p>"'], task: "Bring Riya's new page into your main.", goal: ["file:about.html", "exactly:3", "pushed:main"], tips: ["git fetch", "git status", "git pull"] }, "fetch looks, pull takes."),
      ], test: [
        ask("What's the difference between Git and GitHub?", ["Git is the tool, GitHub a website that keeps copies", "They're the same", "GitHub is the newer version", "Git is only for Linux"], "You can use Git without ever opening GitHub."),
        ask("What does git fetch change in your files?", ["Nothing", "It overwrites them", "It deletes old ones", "It commits them"], "It only updates what you know about origin."),
        ask("git pull is the same as:", ["fetch and then merge", "push and then fetch", "add and then commit", "clone and then delete"], "That's why a pull can also end in a conflict."),
        ask("What does git clone give you?", ["The project with its whole history", "Only the newest files", "Only the README", "A link"], "Each copy is complete, which is why Git is called distributed."),
        ask("What is origin?", ["The usual name of the first remote", "The first commit", "The main branch", "Your user name"], "Just a short name for a long address."),
      ] },
      { slug: "team", title: "The red word: rejected", hook: "You push, and GitHub says no. It's right, and you can fix it in one minute.", steps: [
        scene("Somebody was faster", `You both started from the same commit. Riya pushed first. If GitHub took yours now, hers would be lost. So it refuses.

Bring her work in first, then push again.`, { v: "git", start: [...SHARED, 'teammate about.html "<p>About us</p>"', 'echo "<p>Call us</p>" > contact.html', "git add .", 'git commit -m "Add contact page"'], task: "Get your commit onto origin without losing Riya's.", goal: ["pushed:main", "file:about.html", "file:contact.html"], tips: ["git push", "git pull", "git push"] }, "Rejected? Pull, then push."),
        ask("\"Rejected, fetch first.\" What should you never do here out of habit?", ["git push --force", "git pull", "git fetch", "git status"], "Force replaces the branch on the server, and Riya's commit would be gone."),
        scene("How teams really work", `Nobody pushes straight to \`main\`. Each task gets a branch, and a *pull request* asks: may this come in? Others read it, machines test it, and only then is it merged.`, { v: "order", items: ["Get the newest main", "Make a branch for the task", "Commit in small steps", "Push the branch", "Open a pull request", "Someone reads it, tests run", "Merge and delete the branch"] }),
        scene("Play it through", `Do the part that happens on your laptop: a branch for a new footer, a commit, and the push.`, { v: "git", start: SHARED, task: "Put footer.html on a branch named footer, and push that branch.", goal: ["on:footer", "file:footer.html", "pushed:footer"], tips: ["git switch -c footer", 'echo "<footer>Indore</footer>" > footer.html', "git add .", 'git commit -m "Add a footer"', "git push -u origin footer"] }),
        ask("What is a pull request?", ["A question to the team: may this branch be merged?", "A command of Git", "A way to download faster", "An error message"], "It belongs to GitHub, not to Git itself. GitLab calls it a merge request."),
      ], test: [
        ask("Why was your push rejected?", ["origin has commits you don't have", "Your password is too old", "Your commit is too small", "main is full"], "First bring them in, then push."),
        ask("What comes first when you start a new task?", ["Update main, then make a branch", "Push an empty commit", "Delete the old branch on GitHub", "Open a pull request"], "So you start from what everyone has."),
        ask("What's the main use of a review?", ["A second pair of eyes before it goes into main", "To slow things down", "To count lines", "To find someone to blame"], "It finds mistakes, and both learn something."),
        ask("When is --force acceptable?", ["On your own branch nobody else uses, best as --force-with-lease", "On main, when you're in a hurry", "Always", "When Git says rejected"], "--force-with-lease stops if someone else has pushed in the meantime."),
        ask("Two people work on two different files and both push. What does the second one do?", ["Pull, which merges without a conflict, then push", "Start from the beginning", "Delete the first one's file", "Wait a day"], "Different files are joined without a question."),
      ] },
      { slug: "clean-line", title: "A straight line", hook: "Rebase has a bad name. It's simply: pretend I started today.", steps: [
        scene("Start again from here", `Your branch began last week, and \`main\` has moved on. *Merge* ties both lines together with a knot. *Rebase* lifts your commits and puts them on top of the newest \`main\`.

Look closely: they get new ids. They're copies. The old ones turn pale.`, { v: "git", start: [...SPLIT, 'echo "<p>Call us</p>" > contact.html', "git add .", 'git commit -m "Add contact page"', "git switch menu"], task: "Put the branch menu on top of the newest main.", goal: ["on:menu", "straight", "file:contact.html", "file:menu.html", "exactly:4"], tips: ["git rebase main", "git log --oneline"] }, "Merge keeps the story as it was. Rebase tells it more simply."),
        ask("What's the golden rule of rebase?", ["Never rebase commits that others already have", "Only rebase on Mondays", "Always rebase main", "Rebase needs the internet"], "They'd have the old ones, you the copies, and everything would exist twice."),
        scene("Only this one, please", `On another branch is one commit you need *now*, such as an urgent fix. \`git cherry-pick\` copies just that one.

The branch \`redesign\` has two commits. Only the fix should go into \`main\`.`, { v: "git", start: [...TWO, "git switch -c redesign", 'echo "pay = once" > pay.js', "git add .", 'git commit -m "Fix double payment"', 'echo "wild colours" > theme.css', "git add .", 'git commit -m "Try a new theme"', "git switch main"], task: "Bring only \"Fix double payment\" into main.", goal: ["on:main", "file:pay.js", "nofile:theme.css", "clean"], tips: ["git cherry-pick redesign~1", "git log --oneline"] }),
        scene("Give it a name", `Branches move, *tags* don't. A tag marks one commit for ever, for example the version you gave to your customers.`, { v: "git", start: TWO, task: "Mark the current commit as v1.0.", goal: ["tag:v1.0"], tips: ["git tag v1.0", "git log --oneline"] }, "Branch: moves along. Tag: stays."),
        scene("What you can do now", `You can save, undo, branch, merge, solve conflicts and work with others. That's nearly everything developers do with Git on a normal day.

The rest you look up when you need it. And if something looks terrible: \`git status\`, breathe, \`git reflog\`.`),
      ], test: [
        ask("Why do ids change in a rebase?", ["The commits are copies with a new parent", "Git counts in another way", "The files are renamed", "They don't change"], "The parent is part of what the id is worked out from."),
        ask("Which history has no knots?", ["One made with rebase", "One made with merge commits", "One with conflicts", "One with tags"], "A straight line, as if all was done one after the other."),
        ask("You need a single commit from another branch. Which command?", ["git cherry-pick", "git merge", "git stash", "git tag"], "merge would bring everything."),
        ask("What's the difference between a tag and a branch?", ["A tag stays on its commit, a branch moves on", "A tag is bigger", "A branch can't be deleted", "There is none"], "That's why versions are tags."),
        ask("Your teammate already uses your branch. How do you bring in the newest main?", ["With merge, because rebase would change shared commits", "With rebase and force", "By deleting the branch", "With git init"], "Shared commits should keep their ids."),
      ] },
    ] },
  ],
};
