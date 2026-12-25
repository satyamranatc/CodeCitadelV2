/** The institute's own website. Linked from the landing page, every public footer and the app menu. */
export const PRIME_STEP = "https://www.theprimestep.com/";
/** CodeCitadel's own Instagram. Shown on the landing page and the home screen, and Aethria asks students to follow it now and then (follow.ts). */
export const INSTAGRAM = { name: "@code.citadel", url: "https://www.instagram.com/code.citadel/" };

/** Always the newest Android app. A GitHub workflow puts each new build here, so this address never changes. */
export const ANDROID_APP = "https://github.com/satyamranatc/CodeCitadelV2/releases/latest/download/CodeCitadel.apk";
/** Always the newest Windows app. It has its own fixed release, so it never takes the Android app's place as the latest one. */
export const WINDOWS_APP = "https://github.com/satyamranatc/CodeCitadelV2/releases/download/windows-app/CodeCitadel-Setup.exe";
/** Always the newest Mac app, for Apple and Intel Macs. */
export const MAC_APP = "https://github.com/satyamranatc/CodeCitadelV2/releases/download/mac-app/CodeCitadel.dmg";

/** The name Google shows above every result, and the end of every page title. */
export const SITE_NAME = "CodeCitadel by The Prime Step";
export const SITE_URL = (process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const AUTHOR = { name: "Satyam Rana", alternateName: "satyamrana", url: "https://www.satyamrana.in/" };
export const DESCRIPTION = "CodeCitadel by The Prime Step is the online classroom of The Prime Step computer classes in Indore: live class questions, assignments, timed exams, simple feedback and leaderboards.";
