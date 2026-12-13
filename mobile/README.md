# CodeCitadel for iPhone and Android

One Expo (React Native) app for both. Students and teachers use it with the same account and data as the website.

**In the app:** a home that starts with what is next, timetable, attendance, Labs, the practice workbook, the report card that joins everything, reminders, classes, announcements, classwork and marking, live class, syllabus, notes, exams with autosave, the exam monitor, results, leaderboard and Community.
**Opens on the website, inside the app:** writing and running code in Labs, solving coding problems and practice questions, and Career.
**On the website only:** batch timings, creating classes, exams and syllabuses, asking coding questions in a live class, and office work.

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

## Put it on an iPhone

Installing on iPhones needs an Apple Developer membership. With one:

```bash
npx eas-cli@latest build -p ios --profile production
```
```bash
npx eas-cli@latest submit -p ios
```

Then invite testers in TestFlight.

## Put a new version on the website

The website's download button always gives the newest GitHub release, so the link never changes. When an Android build finishes, copy its `.apk` address from expo.dev. On GitHub open **Actions**, then **Publish the Android app**, press **Run workflow**, and paste the address and the version from `app.json`.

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
- **Reminders** (`src/lib/reminders.ts`) need no Firebase. The server sends what to say and when (`/api/app/view/reminders`), and the phone keeps the next ones itself. It asks again when the app opens and about once an hour while it is closed, so a new result can take an hour or so to be announced. They can be turned off under More. They only work in a built app, not in the browser preview.
- The `com.codecitadel.app` ids in `app.json` can't be changed after the first store release.

## Needed before the app stores

- A privacy policy page
- Account deletion that starts in the app
- A way to block another person in Community
- Sign in with Apple, if Google sign-in is offered on iPhone
- Apple Developer and Google Play Console memberships
