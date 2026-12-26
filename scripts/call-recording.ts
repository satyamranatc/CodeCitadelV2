import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { record } from "./record";

/**
 * Makes a recording for Class Timing with Cartesia: npm run calls:record
 * Nothing plays it yet. Only a Class Off rings today, with docs/calls/classes-closed-today.mp3, which was made by hand.
 */
const DIR = "docs/calls", FILE = `${DIR}/class-timing-call.mp3`;
const WORDS = "Hello! This is Code Citadel, from The Prime Step. There is an update about your class timing. Please check the app for more information. Thank you.";
if (existsSync(FILE)) console.log(`It is made already: ${FILE}. Delete it first if you want another.`);
else record(WORDS, "krishna").then((audio) => { mkdirSync(DIR, { recursive: true }); writeFileSync(FILE, audio); console.log(`Ready: ${FILE}. Keep it for when Class Timing gets calls. Don't put its File ID in FAST2SMS_VOICE_FILE: that one is for Class Off.`); }, (e: Error) => { console.error(e.message); process.exitCode = 1; });
