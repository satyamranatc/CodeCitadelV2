# CodeCitadel for Windows and Mac

A window around www.codecitadel.in, so new features reach it the moment the website has them. Signing in opens the person's own browser and comes back through `codecitadel://auth`, the same way the phone app does it (PKCE). The key that comes back is encrypted by the system and sent only to our own address.

    cd desktop && npm ci && npm test && npm start

To publish a new version, raise `version` in `package.json` and push to main. `.github/workflows/windows-app.yml` builds it on Windows and puts it at one address that never changes:
https://github.com/satyamranatc/CodeCitadelV2/releases/download/windows-app/CodeCitadel-Setup.exe
`.github/workflows/mac-app.yml` does the same on a Mac, for Apple and Intel together:
https://github.com/satyamranatc/CodeCitadelV2/releases/download/mac-app/CodeCitadel.dmg

The installer isn't signed yet, so Windows SmartScreen shows a warning ("More info", then "Run anyway"). A code signing certificate removes it. The Mac app is only signed for itself, so the first time macOS asks people to allow it in System Settings, Privacy & Security. An Apple Developer membership (signing and notarising) removes that.
