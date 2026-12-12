/** The institute's own website. Linked from the landing page, every public footer and the app menu. */
export const PRIME_STEP = "https://www.theprimestep.com/";

/** Always the newest Android app. A GitHub workflow puts each new build here, so this address never changes. */
export const ANDROID_APP = "https://github.com/satyamranatc/CodeCitadelV2/releases/latest/download/CodeCitadel.apk";

export const SITE_NAME = "CodeCitadel";
export const SITE_URL = (process.env.APP_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const AUTHOR = { name: "Satyam Rana", alternateName: "satyamrana", url: "https://www.satyamrana.in/" };
export const DESCRIPTION = "CodeCitadel is the online classroom for The Prime Step computer classes in Indore: live class questions, assignments, timed exams, simple feedback and leaderboards.";
