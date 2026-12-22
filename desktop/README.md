# CodeCitadel for Windows and Mac

A window around www.codecitadel.in, so new features reach it the moment the website has them. Signing in opens the person's own browser and comes back through `codecitadel://auth`, the same way the phone app does it (PKCE). The key that comes back is encrypted by the system and sent only to our own address.

On a Mac, Aethria lives in the notch (`notch.js` is the app's side, `notch-view.js` what it does, `shape.js` where the notch is). macOS is asked for the exact size, so it fits every MacBook, and a Mac without a notch gets a small one drawn on. It reads the same `reminders` the phone app uses, every ten minutes. Each page starts 30 points below the top of the window, so Aethria has room and no page has to know about it. To try it against a local site: `CC_SITE=http://localhost:3000 npm start`.

    cd desktop && npm ci && npm test && npm start

To publish a new version, raise `version` in `package.json` and push to main. `.github/workflows/windows-app.yml` builds it on Windows and puts it at one address that never changes:
https://github.com/satyamranatc/CodeCitadelV2/releases/download/windows-app/CodeCitadel-Setup.exe
`.github/workflows/mac-app.yml` does the same on a Mac, for Apple and Intel together:
https://github.com/satyamranatc/CodeCitadelV2/releases/download/mac-app/CodeCitadel.dmg

The installer isn't signed yet, so Windows SmartScreen shows a warning ("More info", then "Run anyway"). A code signing certificate removes it. The Mac app is only signed for itself, so the first time macOS asks people to allow it in System Settings, Privacy & Security. An Apple Developer membership (signing and notarising) removes that.
