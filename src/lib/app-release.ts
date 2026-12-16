import release from "../../mobile/release.json";

/** The Android app students can download today. `mobile/release.json` is also what puts that build on GitHub. */
export const APP_VERSION: string = release.version;
/** The website's own address for the download, so the app never has to know where the file is kept. */
export const GET_APP = "/get-app";
