"use client";
import type { ReactNode } from "react";
import { Code2, Layers, Mic, BarChart3, ClipboardList, Home, Check, MessageCircle, UsersRound, Video, type Icon } from "./icons";
import { Buddy } from "./exam-report";
import { Button } from "./stage/controls/Button";
import { Roll } from "./stage/motion/Roll";
import { Stage } from "./stage/stage";
import { Window } from "./stage/window";
import type { Act } from "./stage/act";
import { useDark } from "./use-dark";
import { Wordmark } from "./ui";
import "./day-stage.css";

// A student's day, on the app's own screens: answer in class, practise the query, say it aloud, see it in the
// report card. The cursor opens each page from the menu, and opening Classes again starts the next day.
type Page = "class" | "practice" | "speak" | "report";
type S = { page: Page; picked: boolean; closed: boolean; query: string; ran: boolean; turn: 0 | 1 | 2 | 3; shown: boolean };
const START: S = { page: "class", picked: false, closed: false, query: "", ran: false, turn: 0, shown: false };
const QUERY = "SELECT city, COUNT(*)\nFROM students\nGROUP BY city;";
const POSTER: S = { ...START, page: "class", picked: true, closed: true };

const REST = { wide: { x: 760, y: 470 }, compact: { x: 300, y: 440 } };

const script = async (a: Act<S>) => {
  await a.wait(1300);
  await a.click("opt-B"); await a.set({ picked: true });
  await a.wait(700); await a.set({ closed: true });
  await a.wait(2000);

  await a.click("nav-practice"); await a.set({ page: "practice" });
  await a.wait(450); await a.click("editor"); await a.type("query", QUERY);
  await a.wait(150); await a.click("run"); await a.set({ ran: true });
  await a.wait(1900);

  await a.click("nav-speak"); await a.set({ page: "speak" });
  await a.wait(700); await a.set({ turn: 1 });
  await a.wait(1300); await a.set({ turn: 2 });
  await a.wait(1600); await a.set({ turn: 3 });
  await a.wait(1500);

  await a.click("nav-report"); await a.set({ page: "report" });
  await a.wait(250); await a.set({ shown: true });
  await a.wait(3000);

  // The other pages are out of sight, so they clear without being seen.
  await a.snap({ picked: false, closed: false, query: "", ran: false, turn: 0 });
  await a.click("nav-class"); await a.set({ page: "class" });
  await a.move(a.layout === "wide" ? REST.wide : REST.compact); await a.snap({ shown: false });
};

const MENU: [Page, string, string, Icon][] = [["class", "Classes", "Class", Layers], ["practice", "Practice", "Practise", Code2], ["speak", "Communication", "Speak", Mic], ["report", "Report card", "Report", BarChart3]];
const MORE: [string, Icon][] = [["Courses", Video], ["Exams", ClipboardList], ["Community", UsersRound], ["Messages", MessageCircle]];
const OPTIONS: [id: string, text: string, votes: number][] = [["A", "10", 4], ["B", "55", 19], ["C", "Error", 3]];
const ROWS: [string, number][] = [["Bhopal", 8], ["Indore", 14], ["Ujjain", 4]];
const SCORES: [string, number][] = [["Python", 88], ["SQL", 76], ["Speaking", 71], ["Projects", 64]];
const WORDS = /\b(SELECT|COUNT|FROM|GROUP BY)\b/g;
const colored = (line: string) => line.split(WORDS).map((w, i) => (i % 2 ? <b key={i}>{w}</b> : w));

function Screen({ on, title, side, children }: { on: boolean; title: string; side: ReactNode; children: ReactNode }) {
  return <div className="day-screen" data-on={on || undefined}><div className="day-head"><strong>{title}</strong>{side}</div>{children}</div>;
}

export function DayStage() {
  const dark = useDark();
  return (
    <div className="day" role="img" aria-label="A student's day in CodeCitadel: answering a live question in class, running an SQL query, practising a spoken sentence with the coach, and seeing it all in the report card">
      <Stage<S> width={1216} height={500} compact={{ below: 780, width: 358, height: 520 }} initial={START} poster={POSTER} script={script} play="loop" fill
        theme={dark ? "dark" : "light"} greys="cool" accent={dark ? "#818cf8" : "#4f46e5"} fidelity="realistic" cursor={{ at: REST }}>
        {(s, _rect, layout) => {
          const wide = layout === "wide", nav = MENU.map(([page, name, short, Glyph]) => <span key={page} className="day-nav" data-target={`nav-${page}`} data-cursor="pointer" data-on={s.page === page || undefined}><Glyph className="size-4.5" aria-hidden />{wide ? name : short}</span>);
          return (
            <Window url="codecitadel.in" className="day-window">
              {wide && <aside className="day-menu"><span className="day-mark"><Wordmark /></span><span className="day-nav"><Home className="size-4.5" aria-hidden />Home</span>{nav}{MORE.map(([name, Glyph]) => <span key={name} className="day-nav"><Glyph className="size-4.5" aria-hidden />{name}</span>)}</aside>}
              {!wide && <div className="day-tabs">{nav}</div>}
              <div className="day-page">
                <Screen on={s.page === "class"} title="Python basics" side={<span className="day-live"><i />Live</span>}>
                  <div className="day-cols">
                    <div className="day-card">
                      <p className="day-q">What does this print?</p>
                      <pre>{'print("5" + "5")'}</pre>
                      {OPTIONS.map(([id, text]) => <div key={id} className="day-opt" data-target={`opt-${id}`} data-cursor={s.page === "class" ? "pointer" : undefined} data-on={(s.picked && id === "B") || undefined}><b>{id}</b><code>{text}</code></div>)}
                    </div>
                    <div className="day-card day-votes">
                      <p className="day-big"><Roll>{s.closed ? "26" : s.picked ? "24" : "23"}</Roll><span> of 26 answered</span></p>
                      <div className="day-bars">{OPTIONS.map(([id, , n]) => <div key={id} data-right={id === "B" || undefined}><em style={{ opacity: s.closed ? 1 : 0 }}>{n}</em><i style={{ height: `${s.closed ? n * 7.4 : 8}px` }} /><span>{id}</span></div>)}</div>
                      <p className="day-note" data-on={s.closed || undefined}><Check className="size-4.5" aria-hidden />Right. Two strings join together.</p>
                    </div>
                  </div>
                </Screen>

                <Screen on={s.page === "practice"} title="SQL, level 3" side={<span className="day-dim">Grouping</span>}>
                  <p className="day-ask">Show each city and how many students live there.</p>
                  <div className="day-cols">
                    <div className="day-card day-editor" data-target="editor" data-cursor={s.page === "practice" ? "ibeam" : undefined}>
                      <div className="day-code">{(s.query || " ").split("\n").map((l, i, all) => <div key={i}><span>{i + 1}</span><code>{colored(l)}{i === all.length - 1 && s.page === "practice" && !s.ran && <u />}</code></div>)}</div>
                      <Button data-target="run" variant="primary" size="large">{s.ran ? "Correct" : "Run"}</Button>
                    </div>
                    <div className="day-card day-table"><div className="day-tr"><b>city</b><b>COUNT(*)</b></div>{ROWS.map(([city, n], i) => <div key={city} className="day-tr" data-on={s.ran || undefined} style={{ transitionDelay: `${s.ran ? i * 90 : 0}ms` }}><span>{city}</span><span>{n}</span></div>)}</div>
                  </div>
                </Screen>

                <Screen on={s.page === "speak"} title="Say how long" side={<span className="day-pips"><i data-on={s.turn > 2 || undefined} /><i /><span>for and since</span></span>}>
                  <div className="day-speak">
                    <div className="day-coach" data-talk={s.turn === 0 || s.turn === 2 || undefined}><Buddy mood={s.turn > 2 ? "great" : "good"} className="size-24" /></div>
                    <div className="day-chat">
                      <p className="day-them">How long have you lived in Indore?</p>
                      <p className="day-me" data-on={s.turn > 0 || undefined}>I am living here since ten years.</p>
                      <p className="day-fix" data-on={s.turn > 1 || undefined}><span>Say it like this</span>I have lived here for ten years.</p>
                      <p className="day-me" data-on={s.turn > 2 || undefined}>I have lived here for ten years.<Check className="size-4.5" aria-hidden /></p>
                    </div>
                  </div>
                </Screen>

                <Screen on={s.page === "report"} title="Your report card" side={<span className="day-dim">This month</span>}>
                  <div className="day-cols">
                    <div className="day-card">{SCORES.map(([name, n], i) => <div key={name} className="day-score"><span>{name}</span><i><b style={{ width: `${s.shown ? n : 0}%`, transitionDelay: `${i * 80}ms` }} /></i><em>{n}%</em></div>)}</div>
                    <div className="day-card day-next"><Buddy mood="great" className="size-20" /><p className="day-q">Learn next</p><p>Joining two tables. You group rows well now, so this is one step up.</p></div>
                  </div>
                </Screen>
              </div>
            </Window>
          );
        }}
      </Stage>
    </div>
  );
}
