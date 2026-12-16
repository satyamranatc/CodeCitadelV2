# CodeCitadel for Windows

A window around www.codecitadel.in, so new features reach it the moment the website has them. Signing in opens the person's own browser and comes back through `codecitadel://auth`, the same way the phone app does it (PKCE). The key that comes back is encrypted by Windows and sent only to our own address.

    cd desktop && npm ci && npm test && npm start

To publish a new version, raise `version` in `package.json` and push to main. `.github/workflows/windows-app.yml` builds it on Windows and puts it at one address that never changes:
https://github.com/satyamranatc/CodeCitadelV2/releases/download/windows-app/CodeCitadel-Setup.exe

The installer isn't signed yet, so Windows SmartScreen shows a warning ("More info", then "Run anyway"). A code signing certificate removes it.
