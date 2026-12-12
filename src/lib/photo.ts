/**
 * The photo from a Google sign-in, at a size that stays sharp in the largest circle we draw. Anything that isn't
 * Google's own is left out: other sign-ins come with a drawn placeholder, and our initials look better than that.
 */
export function googlePhoto(picture: unknown): string {
  if (typeof picture !== "string" || picture.length > 1000) return "";
  try {
    const u = new URL(picture);
    return u.protocol === "https:" && u.hostname.endsWith(".googleusercontent.com") ? picture.replace(/=s\d+(-c)?$/, "=s192-c") : "";
  } catch { return ""; }
}
