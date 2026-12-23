/** Community videos: long enough to show a project, short enough to watch. Shared by the form and the server. */
export const MOST_SECONDS = 90, MOST_MB = 100;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, "0")}`;
/** What is wrong with a chosen file, in words for the person choosing it. A length this browser can't read is left to the server. */
export function videoProblem(file: { size: number; type: string }, seconds: number | null) {
  if (file.type && !file.type.startsWith("video/")) return "That isn't a video.";
  if (seconds && seconds > MOST_SECONDS + 1) return `Videos can be up to 1 minute 30 seconds. This one is ${clock(seconds)}, so trim it first.`;
  if (file.size > MOST_MB * 1024 * 1024) return `Videos can be up to ${MOST_MB} MB. This one is ${Math.round(file.size / 1024 / 1024)} MB.`;
  return "";
}
