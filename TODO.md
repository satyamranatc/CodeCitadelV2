# CodeCitadel to-do

Last updated: 17 December 2026. Do the sections in order: each one needs the one before it.

## 1. Website settings

- [ ] Add the new database indexes once on production: `npm run db:indexes`, with the production `MONGODB_URI`. It only adds, it never deletes. Courses, messages and push need it, and report cards and exam lists get faster.
- [ ] Check that `CRON_SECRET` is set on Vercel. Aethria's two daily posts need it. Redeploy after adding it.

## 2. Push notifications (Firebase)

Full steps: [mobile/README.md](mobile/README.md), "Turn on push notifications".

- [ ] Make a free project at console.firebase.google.com
- [ ] Add an Android app with the package name `com.codecitadel.app`
- [ ] Put `google-services.json` in `mobile/` and commit it
- [ ] Generate the private key under Project settings, Service accounts. **It is a secret: keep it outside this folder and never commit it.**
- [ ] Upload that key to Expo: in `mobile/`, run `npx eas-cli@latest credentials -p android`

The app works without this, but class news can be an hour late and new messages don't notify.

## 3. Build the Android app (1.4.0)

- [ ] In `mobile/`, run `npm run build:android`
- [ ] Install the APK on your own phone first

## 4. Try it on a real phone

None of this has run on a real phone yet.

- [ ] Sign in as a student, then as a teacher
- [ ] Courses: play a video, go full screen, close the app, and see it continue from the same place
- [ ] Courses: watch one video to the end and see the lesson tick itself
- [ ] Messages: the keyboard doesn't cover the typing box
- [ ] Exams: the keyboard doesn't cover the answer box
- [ ] Push: send a message from another account while the app is closed, then tap the notification
- [ ] Push: sign out and check that notifications stop
- [ ] Website on the phone: the microphone works in the speaking coach

## 5. Release to students

- [ ] Put version `1.4.0` and the new APK address in `mobile/release.json`
- [ ] Push to `main`. **This publishes the app to every student.**
- [ ] Tell students to install it over the old one. The public version today is 1.1.0.

After this, changes to screens and words reach phones with `npm run update`, without a new APK.

## 6. Courses content

- [ ] Add your real courses: Git, COA, Networking, Generative AI
- [ ] Set the videos to **Unlisted**. Private ones won't play. Anyone who has the link can still watch an unlisted one.
- [ ] Read AI-drafted notes before publishing. They sometimes leave out the answers.

## Later

- [ ] Add the site to Google Search Console and Bing Webmaster Tools, and submit `/sitemap.xml` in both. ChatGPT's search uses Bing. This needs your own accounts.
- [ ] Before the Play Store or App Store: a privacy policy page, and account deletion that starts in the app
- [ ] iPhone app: needs an Apple Developer membership
