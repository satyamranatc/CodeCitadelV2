import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { BASE } from "./api";

/** Opens a CodeCitadel address: in the app if there's a screen for it, otherwise on the website. */
export function go(href: string) {
  const m = href.match(/^\/(classes|exams|attempts|community)\/([a-f\d]{24})(?:\/(\w+))?(?:\/([a-f\d]{24}))?/i);
  if (href === "/labs" || href === "/timetable" || href === "/classes" || href === "/results") return router.push(href as never);
  if (href === "/news") return router.push("/news" as never);
  if (href === "/problems") return router.push("/practice");
  if (href === "/exams" || href === "/community" || href === "/leaderboard") return router.push(href as never);
  const person = href.match(/^\/community\/people\/([a-f\d]{24})$/i), talk = href.match(/^\/messages(?:\/([a-f\d]{24}))?$/i), learn = href.match(/^\/learn(?:\/([a-f\d]{24})(?:\/([\w-]{4,20}))?)?$/i);
  if (person || talk) return router.push(href as never);
  if (learn && learn[2] !== "edit") return router.push(href as never);
  if (!m) return void openWeb(href);
  const [, area, id, part, sub] = m;
  if (area === "classes") return part === "classwork" && sub ? router.push(`/classes/${id}/classwork/${sub}`) : router.push({ pathname: "/classes/[id]", params: { id: id!, ...(part ? { tab: part } : {}) } });
  router.push(`/${area}/${id}` as never);
}
export const openWeb = (path: string) => WebBrowser.openBrowserAsync(BASE + path);
/** Links people typed. Only web addresses, so a post can't start another app. */
export const openLink = (url: string) => { if (/^https?:\/\//i.test(url)) void WebBrowser.openBrowserAsync(url); };
