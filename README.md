# CodeCitadel

The online classroom for The Prime Step: classes, live video, classwork, exams with activity monitoring, practice, messages, leaderboards and certificates.

Next.js 16, React 19, Tailwind 4, MongoDB, Auth0. Runs on Vercel.

## Run it locally

You need Node 22 or newer and MongoDB running on your computer.

```bash
npm install
```
```bash
cp .env.example .env.local
```

For local work, put this in `.env.local`. It gives you demo people and skips Auth0:

```
MONGODB_URI=mongodb://127.0.0.1:27017/codecitadel_dev
APP_BASE_URL=http://localhost:3000
DEV_AUTH=1
```

```bash
npm run db:seed
```
```bash
npm run dev
```

Open http://localhost:3000/login and pick anyone. `db:seed` wipes the database first, so it refuses anything that isn't local and named `_dev` or `_test`.

## Go live

1. **Auth0.** In the tenant the original site uses, create a **Regular Web Application** (the original's is a single-page one, so it can't be reused). Enable the same login connections on it, so people keep their accounts. Then set:
   - Allowed Callback URLs: `https://YOUR-SITE/auth/callback`
   - Allowed Logout URLs: `https://YOUR-SITE`
2. **Vercel.** Push this folder to a Git repository, import it, and add the variables from `.env.example`. Leave out `DEV_AUTH`. Set `CRON_SECRET` to a long random value. It keeps the timers for Vercel alone.
3. **MongoDB Atlas.** Let Vercel connect under Network Access. Take a backup before the first launch, because the original site shares this data. After that, run `npm run db:backup` once a week: it copies the database into `backups/` on your computer, which git ignores. `npm run db:restore -- FILE mongodb://127.0.0.1:27017/codecitadel_look` puts a copy into an empty local database, to see that it works.
4. **Indexes.** Once, with the production `MONGODB_URI`, run `npm run db:indexes`. It only adds indexes, nine of them on collections shared with the original site, and never changes or removes anything.
5. **Check it.** Sign in as The Architect (the address in `src/lib/admins.ts`), approve a teacher, and run one short quiz with two students before a real exam.

Optional: `GROQ_API_KEY` or `GEMINI_API_KEY` lets AI draft questions and mark code. Without them, code waits for the teacher. Career needs `GROQ_API_KEY`, and `CARTESIA_API_KEY` gives its interviewer a natural voice. When that one runs out of credit, `CARTESIA_API_KEY_BACKUP` takes over.

### Connecting YouTube

Do this signed in to Google with the account your channel is in. Google's "Personal" kind of app fits: only that one account can ever use it, so there is no review, no warning page and no key that ends after 7 days. It can't be changed to another kind later, and it doesn't have to be.

1. Open https://console.cloud.google.com/auth/overview/personal, make a new project called CodeCitadel, and choose **Web application**. Don't reuse the project of the Google sign-in.
2. As **Authorized redirect URI** add `https://YOUR-SITE/api/integrations/youtube/callback`, and `http://localhost:3000/api/integrations/youtube/callback` for your own computer. Letter by letter, with no slash at the end.
3. Copy the client ID and the secret right away. Google shows the secret only once.
4. In the same project, turn on **YouTube Data API v3** (APIs & Services, Library).
5. Put them in `YOUTUBE_CLIENT_ID` and `YOUTUBE_CLIENT_SECRET`, in `.env.local` and on Vercel, and start or deploy again.
6. Open `/admin/youtube` and press **Connect YouTube**. Tick both boxes. The page then names your channel and says whether it takes videos over 15 minutes.

## Who may do what

Six roles, in `src/lib/rbac.ts`. **The Architect** (one address, in `src/lib/admins.ts`) runs everything. **Management** looks at how teachers and students are doing, lets teachers in and posts placements, but teaches no class. An **educator** runs their own classes and exams. A **learner** learns. A **tester** does everything a learner can. A **fellow** has Community, Messages, Courses, Notes, Practice and Project ideas, but no classes or exams.

`tests/guards.test.ts` fails when a new action or API route forgets to ask who is calling. `/admin/activity` shows The Architect what staff changed and what broke (`src/lib/log.ts`); the reference on an error page can be looked up there.

## Sharing a database with the original site

- Classes, people, exams, attempts, live sessions and certificates are the same records. A change in one shows in the other.
- This app adds fields but never renames or removes any. Its own collections are `classwork`, `classworksubmissions`, `classcomments`, `attemptarchives`, `monitorevents`, `ratelimits`, `appsessions`, `livemessages`, `solves` and `readdays`.
- The original site deletes exams 15 days after they're created. Exams made here are kept; ones made there still go.
- **Deploy the pending updates to the original backend before launching this app.** Both share one database, so the data is only as safe as the older of the two.

## How it's organised

```
src/app          pages; (public) is signed out, (app) is signed in
src/components   interface
src/server       database work and access rules; actions/ holds everything that writes
src/lib          auth, models, and exam rules with no database in them (exam-core.ts)
mobile           the iPhone and Android app
scripts          indexes and demo data
docs             plan for the notes module
```

- **Invites.** `/join/<class code>` is the class code as a link and a QR code (`src/server/invite.ts`). Only the class's own teacher and The Architect see them. Opening the link shows the class; the student joins with the button. A new class code ends the old link.
- **Inviting a teacher or the management.** The Architect makes a link on the People page and sends it on WhatsApp or by email (`src/server/staff-invite.ts`, `/invite/<link>`). It works once, for 7 days, and only for the invited address if one was given. The link is signed with `AUTH0_SECRET` and its signature is never stored; a new secret ends the open links.
- **Identity** comes only from the Auth0 session cookie (`src/lib/session.ts`). Every write goes through `run()` in `src/lib/action.ts`, which checks the role and the input.
- **Live class** is one open stream per person (`/api/live/[id]/stream`). Each server instance watches a class once, every 2 seconds, however many people are in it (`src/server/live-hub.ts`). If a network blocks streams, the screen asks every 5 seconds instead. **Nobody is taken in by themselves:** a student who opens a live class only looks around until they press Join class, and only then do they get the video and count as online (`isIn` in `src/server/live.ts`). Until the teacher is there they wait in a room of their own with quotes, tech news and a quick quiz (`src/components/waiting-room.tsx`, `waiting-scene.tsx`). A class nobody is in for 10 minutes ends by itself (`EMPTY_MS` in `src/server/classes.ts`), and its hours count up to when the last person left.
- **Aethria looks in** on each student at most twice in a live class (`src/components/live-check-in.tsx`, times and words in `src/lib/check-in.ts`), and nobody is told the answer. She also asks out loud, on that student's device only and only while the class's video is on (`src/components/check-in-voice.ts`). Students can turn her voice off in the video's settings. `npm run voice:record` makes the recordings in `public/voice` with Cartesia, once; until they are there, or after the words change, the browser's own voice asks.
- **The live room** is `/live/[id]`, a page of its own with two tabs. Class has questions and the class chat. Lab shows the teacher's code to the whole class as it is typed, and every student's code to the teacher only. Code is saved to each person's own program in `labs` (about twice a second for the teacher, every 1.5 seconds for students) and sent on the same stream, opened with `?lab=1`. Phone apps don't ask for it, because older ones would read a code update as the state of the class. Code saved through the same server instance is shown at once; other instances see it within a second.
- **Direct connections in the live room** (`src/components/use-peers.ts`, `src/lib/live-sync.ts`). Each student's browser also connects straight to the teacher's with WebRTC, so typing shows at once and costs the server nothing. Only the introduction goes through `/api/live/[id]/peer`, with Google's public STUN server. A network that blocks this falls back to the stream, and the database stays the record of what was written.
- **Community** (`src/server/community.ts`, `src/server/actions/community.ts`) has five collections of its own and never writes to `users`. Photos are shrunk in the browser to at most 200 KB and stored in MongoDB, at most 1,200 in all. Teachers can remove students' posts and pause posting; the admin can do so for everyone. It is closed to a student while they write a graded exam. Each post has a kind (`src/lib/post-kinds.ts`): Just talking, I built this, Look what I found, I’m stuck or Small win; posts from before kinds existed read as Just talking. A bio can have one link.
- **Comments** (`src/components/comments.tsx`, `src/lib/comments.ts`) can be answered, one level deep, and everyone may put one of six emojis on each. Deleting a comment takes its answers with it. A post opens with its newest 20 comments, and "Show earlier comments" brings 20 more (`commentsOf` in `src/server/community.ts`). The phone app still gets one list, the newest 300. A class starts with 20 announcements and has "Show older announcements" below them.
- **Naming with @** (`src/lib/mentions.ts`, `src/server/mentions.ts`, `src/components/mention-box.tsx`). Typing @ in a post, a comment, a message, a class comment or an announcement lists people, courses, notes and pages. The text stays plain words and the links are kept beside it in `mentions`, so emails and the phone app need nothing new. The server looks every link up again before keeping it. In a class only its own people are offered, and in a private chat a third person who is named isn't told.
- **Calling @Aethria** brings her out in the corner (`src/components/aethria-called.tsx`) and she answers right there, also in a class or a chat between two people that she isn't part of (`answerCall` in `src/server/aethria.ts`). She reads the post or the class comments she is called in, and in a chat only the message that calls her. With them she is told who is speaking, whose post it is, who wrote each comment and whether anybody had called her (`whoIs` and `sceneOf`), all from one read of the database and without another call to the AI. `tongueOf` in `src/lib/aethria.ts` picks the language, and leaves it to the AI when the words don't show it. For homework she gives a hint, never the answer, and she stays quiet for a student in the middle of an exam. At most 25 calls a day for one person and 100 an hour for everybody.
- **A like, then a comment.** When somebody likes a post, Aethria sometimes hops out beside the heart and asks for a comment as well, with a small box to write it in (`src/components/like-nudge.tsx`). When she comes and what she says is in `src/lib/nudge.ts`: at most 6 times a day and never twice in a minute, not again that day after three times without an answer or after the ✕. `likePost` says no for their own post, where they have commented already, and when they may not write.
- **Teachers and the Architect.** Aethria leaves the Architect's posts and comments alone, likes included, until somebody writes @Aethria there; only a learner who seems to be in danger is answered without that. To teachers and management she is polite, says "ji" and "aap", makes no jokes and never praises, grades or corrects them: she thanks them or answers what they asked (`TO_TEACHER` and `OF_TEACHER` in `src/server/aethria.ts`). `toTeacher` in `src/lib/aethria.ts` takes out a sentence that judges, in case the AI writes one anyway.
- **What may be posted** (`src/server/moderate.ts`). Every post, reply and bio goes through a word list in English, Hindi and Hinglish (`src/lib/clean-words.ts`), then an AI on Groq that reads the meaning, and photos through one that can see them. If the AI is away, words go up and photos don't. Five refusals in a week pause a student's posting until a teacher allows it. Three reports take a post out of the feed until a teacher has looked. Live chat, class comments and names get the word list only.
- **One post, 56 hours** (`src/lib/unlock.ts`, `src/server/unlock.ts`). Labs, Career, Notes, Practice and the leaderboard are free for a student's first seven days (for those who joined before 21 December 2026, seven days from then). After that every good post is worth 56 hours, which is a week shared by three posts. Posts add up: `dueFrom` adds 56 hours to the time that is left, or to the post itself when none is, so two posts give 112 hours and one post always opens everything again. Time can be saved up to seven days ahead (`BANK`), and time that runs out during the day lasts until midnight (`lockAt`). A good post has a couple of sentences, or a photo or code with a line about it (`quality`). Comments and reposts without words don't count, and a deleted post takes its time with it. The phone app gets the same sentences from the server. When our own check can't answer, a good post isn't published, but everything stays open for a day (`keepOpen`). Classes, live class, coding homework and exams never close. Public notes pages stay public, so there it is only a reminder in that browser.
- **Practice interviews** (`src/components/interview-room.tsx`) run by themselves: the question is read, the microphone opens, the words show, and four quiet seconds send the answer (`src/lib/ear.ts`). Leaving the page pauses and is counted. Face and eye direction are worked out on the student's device with MediaPipe (`use-face.ts`); only percentages are saved, and they never change the score. `npm run vision` copies its engine into `public/vision` before each build.
- **Live video** runs on LiveKit (`src/lib/livekit.ts`, `src/server/live-video.ts`, `src/components/citadel-live-screen.tsx`). A pass into the room is short-lived and given only to members of that class. The rest of the live room works without it. Classes of up to 15 students go straight from the teacher's browser to theirs instead (`src/components/direct-call.ts`). See `docs/LIVE-VIDEO-EXPERIMENTS.md`.
- **Recording a class** (`src/components/class-recorder.ts`, plans and rules in `src/lib/class-recording.ts`) happens in the teacher's own browser. The server never sees the video. For now only The Architect has it (`mayRecord` in `src/lib/rbac.ts`), and the students are told. It starts with the first shared screen, and takes that screen before it is made smaller for the internet. One class is one video: it waits by itself when sharing stops, the internet goes, the page is reloaded, the tab is closed or the teacher leaves the class, and goes on in the same file (`src/lib/mp4-join.ts` puts the new part behind the old one). It is finished only when the server says that the class is over, also if the browser was closed before that and is opened again later. The teacher's voice and the sound of the shared tab are in it, students' voices are not. The shape is always 16:9. The file is written to the browser's own storage every few seconds, so a crash loses only the last ones, and it stays there until it is saved or deleted on the class's Live class tab.
- **The YouTube channel** (`src/lib/youtube.ts`, `/admin/youtube`, The Architect only) is joined through Google's own sign-in. Google's lasting key is stored locked with `AUTH0_SECRET`, so changing that secret means connecting again. The key can add videos and read which channel it is, and can't change or delete any. Uploading isn't built yet.
- **Exams** are of two kinds: the ones a teacher sets for a class, and five levels in each subject that a student can try alone (`src/lib/self-practice.ts`). Results of both are kept for good.
- **Exams** save 1 to 3 seconds after an answer and otherwise check in every 30 seconds. The teacher's monitor refreshes every 5.
- **Built for the free tiers.** MongoDB's free cluster allows 100 operations a second, so anything a whole class does at once goes through `src/lib/cached.ts` or a single combined write. Use `src/components/link.tsx` for links inside the app; it loads a page ahead only when a pointer or finger is on the link.
- **Exam timing** is the server's. An attempt whose browser vanished is submitted when the teacher next opens the monitor or results.
- **Student code is never run.** AI reads and marks it, and the teacher can change any mark.
- **Alerts are signals, not proof.** A browser can't see a second phone on the desk.

## Checks

```bash
npm run typecheck && npm run lint && npm test
```
```bash
npm run test:db
```

`test:db` needs local MongoDB. It uses, then deletes, a database called `codecitadel_test`.

## Phone app

The iPhone and Android app is in `mobile/`, with its own README. It reads screens from `/api/app/view`, makes changes through `/api/app/do`, and signs in at `/app/connect`. Those routes call the website's own code, so the access rules are the same. `src/lib/app-api.ts` is the shared list of data shapes: change it and both sides are type checked. Deploy the website before releasing an app that needs something new, and keep old fields while people still have an older app.

## When results open

An exam set to show answers "when everyone has submitted" closes by itself (`allDone` in `src/lib/exam-core.ts`, `closeIfDone` in `src/server/exams.ts`) once nobody is still writing and the whole class has taken it. Without a closing time, half the class is enough if nobody new started in ten minutes. Exams with retakes and exams open to everyone stay open until the teacher presses Open results. Closing also stops new attempts, because the answers are out. When the closing time comes first, the answers still wait for whoever began late and is inside their own time (`withWriting`), unless the teacher presses Open results.

Questions drafted by AI come with a model solution, and the teacher's browser runs it against the tests before anyone relies on them.

## Labs

Students write and run code at `/labs`. The editor and compiler are OneCompiler's free embed, shown in our frame (`src/components/lab.tsx`), so runs need no key and no server. `src/lib/labs.ts` lists the languages. The page counts time only while someone is typing or running, and `addTime` in `src/server/labs.ts` never accepts more time than has really passed. Ids in `labs` and `labdays` start with the owner's id, so no extra index is needed. Labs is closed while a student's exam runs. One person can keep about 5 MB of programs, and as much in each kind of practice (`src/server/room.ts`).

## Practice workbook

`/problems` has 302 questions in ten stages, solved in Python, C, C++, Java or JavaScript.

- The questions are written in `scripts/logic/`, each with a solution that works out its expected outputs. After a change run `npm run logic`, which writes `src/lib/logic/workbook.json`. `npx tsx scripts/logic/try.ts` runs every kind of starter code with the compilers on this computer.
- Every level is open to everyone. When 60% of a level, or just its last question, is solved, the next one is suggested (`src/lib/logic.ts`). A question's id is kept with each student's progress, so don't change the title of one that is in use.
- It is marked the way coding homework is: the browser runs the code in OneCompiler and the server compares (`src/server/actions/logic.ts`). Hidden outputs stay on the server, but a determined student could send made-up ones, so treat it as practice and not as an exam.
- Each question solved earns 10 to 25 points, by how far into the workbook it is, and counts once however many languages it was solved in.
- `src/lib/checks.ts` decides whether a test passed and splits the points between the tests. `src/lib/why.ts` puts a failed test into plain words. A program with no tests can ask for a check out of 10 (`src/lib/review.ts`); only practice, never a mark.
- `/students` is the teacher's view of all this: who practised this week, and who went quiet.

## Battle

`/problems/battle` puts two people on the same questions against one clock. The rules are in `src/lib/battle.ts` and the server side in `src/server/battle.ts`. Only people on a Practice page in the last minute can be asked, nobody in an exam is shown, and anyone can hide. It needs the indexes from `npm run db:indexes`.

## Roadmap and knowledge graph

`/roadmap` draws what each skill stands on and what it opens. The skills are in `src/lib/knowledge.ts`. One counts as known when 60% of its practice is solved, or when the student says so on that device.

## Design practice

`/design` has designs to copy in HTML and CSS: small HTML pages, components, sections, layouts and full pages. They live in `src/lib/design/tasks.ts`; add one there and the list, previews and checks pick it up (`tests/design.test.ts` says what a design needs).

- **Points.** The design and the student's page are drawn in two same-origin frames that can't run scripts, then measured in the browser (`measure.ts`) and compared by a plain function (`compare.ts`): what is there, places and sizes, colours, fonts and corners, and the right tags and rules. Designs marked `phone` are measured at 375px too. 8 of 10 solves one and earns 10, 20 or 30 points by its level; 9.5 is pixel perfect.
- **What the server trusts.** A server can't draw a page, so `checkDesign` caps each part, gives nothing for words that aren't in the code or rules that aren't in the CSS, and adds the points up again. The measurements themselves come from the student's browser.
- **AI** reads the code after the check and names the line to look at. It never changes the points.
- Teachers open any design to see their own students' tries, and Student progress has a Designs column.

## JavaScript practice

`/javascript` stands beside `/design`: twelve levels from the first printed word to small apps. It is a third track of the data labs, so levels, points, homework, saving and AI review work the same way. Half of a level opens the next one.

- **Questions** are in `src/lib/data-lab/js-tasks.ts` (levels 1 to 7), `js-tasks-page.ts` (8, 9 and 12) and `js-tasks-later.ts` (10 and 11). A check is one line of JavaScript that has to be true, written with the short helpers in `js-checks.ts`. Many checks run the answer again with other values, so an answer that only fits the example isn't enough.
- **Running.** The code never leaves the browser. It runs in a sandboxed frame with an origin of its own (`js-room.ts`, `js-run.ts`), which has a console, a pretend `localStorage` and a pretend server, and no way to the network or to CodeCitadel. A loop that never ends is stopped after about a second.
- **What the server trusts.** The checks run in the student's browser. The server adds up the points itself, asks for every check and looks for what the code has to contain.
- **Adding a question** needs a model answer in `tests/js-answers.ts`, which is never sent to a browser. `npm run practice:js` runs every model answer in a real Chrome under the live site's security rules, and makes sure that the starting code and an empty editor don't pass.

## React practice

`/react` stands beside `/javascript`: ten levels and 63 questions, from the first component to six small apps. It is the fourth track of the data labs. The styles of every question are ready, so an answer looks finished as soon as it works.

- **Questions** are in `src/lib/data-lab/react-tasks.ts` (levels 1 to 3), `react-tasks-state.ts` (4 to 6), `react-tasks-more.ts` (7 to 9) and `react-tasks-apps.ts` (10).
- **Running.** `jsx.ts` turns JSX into JavaScript in the browser and says in plain words what is wrong, and in which line. `react-run.ts` and `react-room.ts` start the app in the same kind of sandboxed frame as JavaScript practice, with this project's own React from `public/react-practice.js`. React's warnings are told in plain words too. Every check begins with a new app.
- **While typing** the preview follows, and the list "What it should do" ticks itself off. When everything is right, the answer counts at once. **Goal** shows the finished app on the same spot.
- **Adding a question** needs a model answer in `tests/react-answers.ts`, which is never sent to a browser. `npm run practice:react` runs every model answer in a real Chrome. With `-- --write` it also draws the pictures of the finished apps (`react-goals.json`) and builds `public/react-practice.js`. Run that after changing a question or updating React.
- `/react/play` is a playground without marks. It stays in the student's browser.

## Project ideas

`/projects`. A teacher adds an idea for a subject, by hand or drafted with AI, and it stays a draft until it is published. Students start one, tick its steps and add a link when they finish; only staff see that link. Teachers change their own ideas, the admin any. When steps are reordered the ticks move with them. Data: `projectideas` and `projectbuilds`.

## Notes

`/notes` has 27 subjects. The ones with a file in `src/lib/notes-body/` are written, among them SQL, Python, Java (19 chapters for beginners) and Java Advanced.

- Chapters are plain text files in `scripts/notes/<subject>/`. After a change run `npm run notes`, or `npm run notes java` for another subject, which writes `src/lib/notes-body/<subject>.json` and the chapter list in `src/lib/subjects.json`. Never edit those two by hand.
- A block that starts with three backticks and `run` is really run (Java on your own JDK, SQL on real MySQL), and its result is printed under it. `run fails` expects an error, and `run lone` doesn't get the practice tables (`tables.sql`). If there are new queries, the command asks you to open a page that runs them. Finished results are kept in `results.json`.
- The other blocks: `::: class`, `::: mistake` and `::: remember` for notes, `::: ask` and `::: try` for questions with a hidden answer, and `@art` for a drawing from `src/components/notes-art.tsx`.
- "Run it yourself" sends the reader's query to OneCompiler's MySQL from their browser (`src/lib/runner.ts`). Nothing loads from there until someone presses Run, and our own database is never involved.

**The SQL practice file** on `/data-lab/sql` is five made-up tables with 1,210 rows in one `.sql` file for a student's own MySQL, and 50 questions with answers. Tables and questions are in `src/lib/data-lab/practice-file.ts`, the rows come from `scripts/practice-sql.ts`. After a change run `npm run practice:sql`, which writes the file in `public/practice/` and counts what each answer gives.

## Career

`/career` checks a resume against a job and runs practice interviews. The rules and scores that can be counted are in `src/lib/career.ts`; the AI only judges the rest. The server side is in `src/server/career/`, and keys are read there only.

- **Resume.** A PDF or .docx is read in memory (`extract.ts`) and only its text is saved. Emails and phone numbers are removed before the text goes to Groq. Corrections that don't quote the resume, or that add numbers it never had, are dropped.
- **Interview.** `/interview/[id]` is a full-window room. An answer is saved before the AI is asked about it, so a busy AI never loses one, and a reload goes on from the same question. Marks stay hidden until the report.
- **Voice.** Speech becomes text with Whisper on Groq, and the recording isn't kept. The speaking coach and Aethria listen the same way (`src/components/use-hearing.ts`): the words on screen while somebody talks are only a preview, and Whisper's are the ones that count. Noise, and Whisper reading its own hint back, count as nothing said. Questions are read by Cartesia (about one credit a character), or by the browser if `CARTESIA_API_KEY` is missing or used up. The camera picture stays in the browser and is never judged.
- **Limits.** Groq's free plan allows 8,000 tokens a minute per model for the whole organisation, and 10 recordings a minute with each of the two Whisper models. `GROQ_API_KEY_BACKUP` helps with both when it belongs to another organisation. When Whisper is full, the browser's own words are used where it has any. A few people can practise at once; a full class needs its paid plan. One person gets 60 recordings and 80 AI answers a day (`dayLimit` and `aiDay` in `src/lib/rate-limit.ts`), and practice and chats stop while a model has under 40% of its day left, so marking work and checking posts can go on (`KEPT` in `src/lib/ai.ts`).

Ids in `resumes` and `interviews` start with the owner's id. Career is closed while a student's exam runs.

## Timetable and attendance

A class's weekly timings live on the class (`slots`), and each day's register is one document in `registers` whose id is `class:yyyy-mm-dd`, so no extra index is needed. Rules are in `src/lib/attendance.ts`, reads in `src/server/attendance.ts`. Late counts as coming. A day marked as no class counts for nobody. Registers can be taken or corrected for 60 days. A student only ever reads their own marks.

**Asking for attendance** (`src/server/roll.ts`, `src/components/roll-call.tsx`). While a class is live, its teacher can press Attendance in the live room and ask. A card comes up for every student who isn't marked yet, on any signed-in page and in the live room, with a phone or browser notification for the rest. A card put aside leaves a Mark my attendance button on the home screen until the class ends. One tap marks them present in today's register: online if they have joined the live class, offline if not. Nothing checks where they are. `roll` on the live session keeps who has answered, and that is the lock: a student can't tap twice, and joining the class later can't undo what the teacher has corrected. Only the teacher changes a mark, in the register. Students who don't tap stay "Not marked", which doesn't count as absent.

**Attendance that takes itself** (`src/server/auto-roll.ts`, times in `src/lib/attendance.ts`). 10 minutes after a class starts, by going live or by the timetable, the card goes out without the teacher. 10 minutes later it closes, and whoever didn't answer is marked absent. Students who joined the live class are marked online without a tap, and those writing an exam are left out. For a class that is only in the room, at least a quarter (and two) must answer before anyone is marked absent; otherwise the teacher is asked whether there was a class. Taking the register by hand, "No class today" and Stop all end it, and the switch is in the class's Settings. The teacher can change every mark.

Management's page, `/attendance`, is `attendanceReport` in `src/server/management.ts`. Period, teacher, class and search all live in the address (`src/lib/attendance-view.ts`) and narrow every number. "Not marked" is worked out from each class's timings as they are now, so a class without timings can't show it.

**The month sheet**, `/attendance/sheet`, shows the same registers the way a spreadsheet does: a column for each day and a block for each class. `src/server/attendance-sheet.ts` reads it and `src/lib/attendance-sheet.ts` lays it out, so the page, the Excel file and the CSV always agree. Files come from `/api/attendance/file`: management gets every class, a teacher only their own, students none. `src/lib/xlsx.ts` writes the Excel file without a library.

**The Architect's Google Sheet** is kept by a separate app that runs on their own Mac. It reads `/api/sheet/classes` and `/api/sheet/attendance` with a key from Settings, for the classes The Architect teaches, and can't change anything here. No other account can make a key (`src/lib/sheet-owner.ts`), and one made earlier by somebody else no longer works.

## Class announcements

A teacher posts from the class's Stream, and every announcement goes through `src/server/announcements.ts`, now or later. There are three types to choose from; the ready words for Class time are in `src/lib/announcement.ts`.

- **Resource**: files or links, each with a name. They are also under the class's Resources tab, to search, filter and download (`src/server/class-resources.ts`). **Casual**: words and photos. Both show on CodeCitadel and in browsers that asked for it.
- **Class time**: a class that moves also goes out by email and Telegram, and a cancelled class rings the students who asked for calls. Whoever posts it reads how many phones ring, or why none does: after 9 PM, nobody turned calls on, Do Not Disturb, or a no from Fast2SMS (`src/server/calls.ts`). The reason for a no is under `/admin/activity`.
- **Connecting Telegram**: a student who hasn't is asked to in a window that comes back 5 minutes after it was closed, until they connect (`src/lib/telegram-ask.ts`). Never during an exam, a live class, a battle or a recording. The phone app does the same (`mobile/src/components/telegram.tsx`).
- **The number for calls** comes from Telegram. Right after Start the bot asks for it, and one tap on Share my number turns calls on (`numberFromTelegram` in `src/server/telegram.ts`). Telegram never hands over a number without that tap. Settings takes a typed number as well. `/admin/telegram` asks those who connected earlier.
- **Several classes at once**: More classes in the box lists the teacher's other classes with a checkbox each. Every class gets an announcement of its own (`keyIn` gives each its id, so pressing Post again never doubles one), with its own comments and its own Delete. They share the files, which go when the last of them is deleted. A student in two classes that are off is called once.
- **Scheduled ones** wait in `plannedposts`, never in `announcements`, because the original site shows everything in there. When it is time, one gets the same id on the stream, so it can't go out twice, and it reaches whoever is in the class then.
- **On time** is the job of Vercel Queues (the `functions` part of `vercel.json`; nothing to set up). If it fails, any open page and the daily job send what is due. On your own computer there is no queue, so a page has to be open. A Class time announcement more than 6 hours late is cancelled instead, and the teacher sees why.
- After the first deploy run `npm run db:indexes`.

## Announcements for every student

The student desk, `/desk/announcements`. Teachers, management and The Architect write one, and every student sees it at the top of Home. This is not the same as a class announcement: in the code it is called a bulletin, so the two never mix (`src/lib/bulletins.ts`, `src/server/bulletins.ts`, `src/server/actions/bulletins.ts`).

- **When it shows**: from a start until an end, given as a number of days or as a date. Nothing runs at that minute. Home asks each time whether it shows now, so it can't get stuck and needs no timer.
- **Got it** folds it into one line and counts as read. "Show it as new again" starts that count over.
- **Who can change it**: a teacher only their own, management and The Architect all of them.
- **Photos** go to Cloudinary, or into the database if it isn't set up (at most 40). One that was added but never used is deleted after a day.
- It shows on the website only. Nothing is sent by email, Telegram, call or push.

## Complaints, suggestions and feedback

A student writes from **Suggestion box** (`/suggestions`), and only people with `letters:manage`, which is management and The Architect, can read it at `/desk/inbox`. In the code one of them is called a letter (`src/lib/letters.ts`, `src/server/letters.ts`, `src/server/actions/letters.ts`).

- **States**: sent, seen (the moment the office opens it), in progress, solved, closed. Closing needs a reason. Writing back on a solved one opens it again.
- **Waiting for us** is what is new, and what a student added to after the last answer. Behaviour and safety always comes first, and is the only topic that sends the office a push.
- What was written never stands in a push, and a student writing one shows as "Home" in who is online.
- **Writing help** (`src/server/letter-help.ts`) has three buttons and one short prompt for the small Groq model: about 450 tokens in and 250 out each time. It runs only when pressed, 20 times a day at most, and never sends anything. If the AI changes a number or a link, its text is thrown away.
- Only The Architect can delete one, and that is written down in the activity log.

`npm run db:indexes` once after the first deploy.

## Student home, report card and photos

`src/server/student-home.ts` picks the one next step, the month and the week for `/dashboard`. The small citadel (`src/lib/citadel.ts`) gains a block for each class attended, exam finished and coding day. Medals and topic levels on `/results` are in `src/lib/report-core.ts`. Photos come from Google sign-in only (`src/lib/photo.ts`) and are kept in `users.photo`, apart from the original site's `profileImage`; everyone else has initials.

## Points and the leaderboard

`src/lib/points.ts` says what everything is worth and `src/server/points.ts` reads what people did. The leaderboard, the report card, the ten names on the home page and the phone app all use these two files, so they can never disagree.

- **Questions** are most of it: coding problems, SQL, pandas, web design, DSA topics and course tests earn 10 to 30 points each, and every right answer in a practice exam or a live class earns 2. Nobody loses points for a course they aren't in.
- **Time** in Labs, practice and notes earns 10 points an hour, up to 2 hours a day. **Attendance** earns 10 for each day in class. **Community** earns 5 for a post and 2 for a reply, up to 10 a day.
- **Exams from a teacher** earn no points. Their average stands beside the points, also when the exam was removed later.
- No total is stored. Everything is counted from the records each time, so a new kind of practice added to `workOf` counts for everyone from their first question.
- In the Data Lab, Run also marks the answer, so a right one counts even when nobody presses Check.

A new branch needs three things: a line in `BRANCHES`, its points, and a read in `workOf`.

## One report for everything

`/results`, and a teacher's view of it at `/classes/<class>/people/<student>`, show the points first and then join six parts into one score: questions solved, attendance, study days, homework, community and live class. Exams and interviews have their own sections and don't change it. The weights and rules are in `src/lib/performance.ts`, which has no database in it, and the reads are in `src/server/performance.ts`. A part with nothing to judge yet is left out and the others share its weight. Teachers see scores only, not interview answers.

Note reading is timed in `src/components/reading.tsx` and stored in `readdays`, one document for each person and day. Like coding time, the server never accepts more than has really passed.

## Coding problems that mark themselves

A teacher adds classwork of the kind "Coding problem": a language, tests (input and expected output, some hidden), and optionally their own solution, which can fill in the expected outputs. Students solve it at `/labs/<classwork id>`.

- `src/lib/checks.ts` turns a student's code and the inputs into one small program. `src/lib/runner.ts` runs it in a hidden OneCompiler frame in the browser. Nothing a student writes runs on our servers.
- Python, Java, JavaScript, C and C++ are supported. In Python, the words inside `input("...")` don't count as output.
- The server compares the outputs (`src/server/actions/checks.ts`), so expected answers of hidden tests never reach a student's browser. Their inputs do, because the browser has to run them.
- Results come from the student's browser, so someone determined could send made-up outputs. "Run every answer again" on the teacher's page runs the same code on the teacher's screen and settles it. Marks a teacher typed are never replaced.

## Automatic checks

`.github/workflows/checks.yml` runs the type check, lint and all tests on every push, with a throwaway database.

## Landing page, motion and phones

**The opening of the landing page.** One long shot that follows the scrolling: a small gold block opens, young cherry shoots with gold buds grow out of it, wind into a vine and run along the boughs until the bark swells round them and the buds open, and the block lands on the first stair of the citadel. From there on it is the hero. `src/lib/story-path.ts` turns where the page is scrolled to into where everything is, `src/lib/threads.ts` holds the three shapes of the shoots, `src/components/opening-scene.ts` draws them with three.js, and `src/components/opening-look.ts` is how gold, wood, light and shadow look. Every picture is drawn twice, first as the lamp sees it: what the lamp can't see lies in shadow. There are no models, films or paid effects in it. Without motion, without WebGL or on a weak device there is no opening, and the page begins with the hero.

**The petals and the snow** are carried by one wind (`src/lib/petal-flight.ts`). Scrolling down blows them on, scrolling up blows them back, and at the end of the story they gather in a circle round the citadel.

**The living tree.** The wind and the swing of each branch are plain sums in `src/lib/cherry-tree.ts`, drawn by `src/components/cherry-tree.ts`. `src/lib/pace.ts` watches how fast the pictures come and draws fewer dots where they come too slowly; where nothing helps, the still picture stays. Two rules keep it from flickering: a canvas gets a new size only right before it is drawn again, and nothing in the wind may jump.

**Taps come first.** Two things keep the landing page quick to answer on a phone, and every new moving picture should follow them. Scenes are built in small steps with a `breathe()` in between, and `src/components/prepare.ts` has the graphics programs made on the side before the first picture. And nothing asks for the scroll position in every picture, because each time the browser works out the whole layout for it. Stopping the pictures while a finger taps was tried and made it slower: an answer is only seen with the next picture. A device without a graphics card is asked once (`drawsWell()`) and never downloads the 3D code.

- `src/components/citadel-scene.ts` is the three.js citadel in the hero. It loads after the page and is skipped for reduced motion, data saver and browsers without WebGL, which keep the drawn version in `citadel.tsx`.
- `/aethria` puts Aethria in the visitor's own room. `aethria-body.ts` builds the 3D body in code from the drawing in `aethria-mascot.tsx`, `aethria-room.ts` runs the room (WebXR, fingers, light, shadows), `aethria-ar.tsx` is what you see around it, and the movements are in `src/lib/aethria-acts.ts`. Android phones with AR get WebXR in Chrome. Other phones get the camera and motion sensors, computers get a stage and a QR code, and browsers without WebGL get the drawing. The camera's picture never leaves the phone.
- `/companion` (in the sidebar for everyone who is signed in) is Aethria in person: it stands beside you in your camera, hears you through Whisper, answers out loud and sees your hands. It needs `GROQ_API_KEY` to talk; without it the games still work. Without Cartesia credits the browser's own voice speaks. How it works is in `docs/AETHRIA_AR.md`, section 17.
- To try it on a phone: put both on the same Wi-Fi, run `npm run dev:phone`, open `https://localhost:3000/aethria` on the computer and scan the QR code. While developing, the code holds the computer's own network address. AR needs https, so this uses a self-made certificate in `certificates/` (not in git), and the browser warns about it once: choose Advanced, then Proceed. On a new computer, make one with `openssl req -x509 -newkey rsa:2048 -nodes -days 365 -keyout certificates/phone-key.pem -out certificates/phone.pem -subj "/CN=localhost"`.
- `src/components/page-motion.tsx` handles page entrances on every screen except the exam itself.
- `src/components/exam-moments.tsx` holds the moments round an exam: the paper that unfolds at the start, the answers that gather into a block of the student's own citadel when it is handed in (the real one, `blocksOf` in `src/server/student-home.ts` counts it), and the blossom over a result that is a pass.
- `src/components/exam-stage.tsx` is the exam demo, built on the stageshow kit in `src/components/stage/` (MIT, licence included).
- `src/app/manifest.ts` and the icons in `public/` let people add CodeCitadel to a phone's home screen.
- The institute's web address is in `src/lib/site.ts`.
