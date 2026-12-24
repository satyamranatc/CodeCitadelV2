import { expect, test } from "vitest";
import { micNews, micText } from "@/lib/live-moments";

const who = (id: string, mic: boolean, me = false) => ({ id, name: `${id} Rao`, mic, me });
test("only a change of someone already here is news, and never one's own", () => {
  const before = new Map([["asha", false], ["ravi", true], ["me", false], ["gone", true]]);
  expect(micNews(before, [who("asha", true), who("ravi", false), who("me", true, true), who("late", true)]).map((m) => m.kind !== "say" && micText(m))).toEqual(["asha turned on the microphone", "ravi is muted"]);
  expect(micNews(before, [who("asha", false), who("ravi", true)])).toEqual([]); expect(micNews(new Map(), [who("asha", true)])).toEqual([]);
});
test("muting everyone is one line", () => {
  const ids = ["a", "b", "c", "d"], news = micNews(new Map(ids.map((id) => [id, true])), ids.map((id) => who(id, false)));
  expect(news).toEqual([{ kind: "off", name: "", many: 4 }]); expect(news.map((m) => m.kind !== "say" && micText(m))).toEqual(["4 people are muted"]);
});
