# CodeCitadel for iPhone and Android

One Expo (React Native) app for both. Students and teachers use it with the same account and data as the website.

**In the app:** a home that starts with what is next, timetable, attendance, Labs, the practice workbook, the report card that joins everything, reminders, classes, announcements, classwork and marking, live class, syllabus, notes, exams with autosave, the exam monitor, results, leaderboard, Community, courses with their videos and notes, tech news, messages, and the institute at a glance for management.
**Opens on the website, inside the app:** writing and running code in Labs, solving coding problems and practice questions, Speaking, Data labs, Design, Notes, Lectures, Roadmap, Projects, Career, writing in a notebook, and the office pages (student progress, attendance, sharing, people, enquiries). Making and editing a course also opens there.
**On the website only:** batch timings, creating classes, exams and syllabuses, and asking coding questions in a live class.

## Before anything else

The website must be deployed with the app routes, and its indexes added once (`npm run db:indexes` in the main folder, with the production `MONGODB_URI`).

## Put it on an Android phone

Expo builds the app on its own computers, so Android Studio isn't needed. Make a free account at expo.dev, then in this folder:

```bash
npx eas-cli@latest login
```
```bash
npx eas-cli@latest build -p android --profile preview
```

Say yes when it offers to create the project and a signing key. It ends with a link and a QR code. Open it on the phone to install the APK.

## Turn on push notifications

Without this the app still works: it asks for class news about once an hour. With it, messages, results, new work and replies arrive at once. It is needed once, before building.

1. At console.firebase.google.com make a project, and add an Android app with the package name `com.codecitadel.app`.
2. Download `google-services.json` into this folder and commit it. `app.config.js` picks it up.
3. In Firebase, open **Project settings**, **Service accounts**, and generate a new private key. This file is a secret: keep it out of this folder and never commit it.
4. Give that key to Expo:

```bash
npx eas-cli@latest credentials -p android
```

Choose **production**, **Google Service Account**, **Push Notifications (FCM V1)**, and upload the file. Do steps 2 and 4 together: with only the first, phones register but nothing arrives.

5. Make a new build. An app that is already installed can't get push from an update.

## Put it on an iPhone

Installing on iPhones needs an Apple Developer membership. With one:

```bash
npx eas-cli@latest build -p ios --profile production
```
```bash
npx eas-cli@latest submit -p ios
```

Then invite testers in TestFlight.

## Send a change to every phone

There are two ways, and the app works out which phones can take the first one.

**Screens, words, colours and fixes** go to every installed app by themselves:

```bash
npm run update -- --message "What changed"
```

A phone downloads it quietly when the app opens, and shows it the next time the app is started. Nothing changes in the middle of an exam.

**A new phone feature** (a new `expo-` package, a permission, the icon, a new Expo version or the version number) needs a new app file. Expo takes a fingerprint of those parts, so an update never reaches an app that can't run it. If an update seems to reach nobody, this is why: make a new build.

1. Raise `version` in `app.json`.
2. Build it: `npm run build:android`
3. Put the same version and the finished `.apk` address from expo.dev in `release.json`, then push to `main`.

GitHub then puts the file behind the website's download button, whose address never changes. Students with the app see **A new version is ready** on their home screen and install it over the old one. Apps before 1.4 show it once as a notice from CodeCitadel.

## Work on it

```bash
npm install
```
```bash
npx expo start
```

It talks to www.codecitadel.in. To use a website running on this computer, start with `EXPO_PUBLIC_API=http://YOUR-COMPUTER-IP:3000 npx expo start`.

Signing in doesn't finish in Expo Go on Android, because the sign-in only returns to the real app. Use a build there.

```bash
npm run typecheck && npx expo lint && npx expo-doctor
```

## How it's organised

```
src/app          screens; the file name is the address
src/components   interface
src/lib          sign-in, server calls, exam saving, colours and dates
```

- **Sign-in** happens on the website in the phone's own browser window, so the app never sees a password. It gets a one-use code that only this phone can exchange for a token, kept in the Keychain or Keystore. Tokens last 90 days. Website settings has a button that ends them all.
- **Exams** (`src/lib/exam.ts`) follow the website's exam room. The server owns the clock, and unsent answers stay on the phone until it has them. Leaving the app is recorded. In strict exams screenshots are blocked.
- **Reminders** (`src/lib/reminders.ts`) for what is planned need no Firebase. The server sends what to say and when (`/api/app/view/reminders`), and the phone keeps the next ones itself. It asks again when the app opens and about once an hour while it is closed, so without push a new result can take an hour or so to be announced.
- **Connecting Telegram** (`src/components/telegram.tsx`): a student who hasn't is asked to, again and again, until they have. It asks the website whether they have, stays away from exams, class pages and places to write, and comes back 5 minutes after it was closed.
- **Push** (`src/server/push.ts` on the website) is for what just happened. Titles and short texts travel through Expo and Google, so a message only says who wrote, never what. Students writing an exam get none. Both can be turned off under More. They only work in a built app, not in the browser preview.
- The `com.codecitadel.app` ids in `app.json` can't be changed after the first store release.

## The Play Store version

Google allows an app from its store to be updated only by the store, so that copy has its own build profile, `play`. It never shows **Update the app**.

```bash
npx eas-cli@latest build -p android --profile play
```

The texts, pictures and form answers for the store page are in [`store/`](store/PLAY.md). Screen updates for this version go out separately, because it listens on its own channel:

```bash
npx eas-cli@latest update --channel play --environment production --message "What changed"
```

## Needed before the App Store


- Sign in with Apple, if Google sign-in is offered on iPhone
- An Apple Developer membership
