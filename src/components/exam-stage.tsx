"use client";
import { useSyncExternalStore } from "react";
import { Button } from "./stage/controls/Button";
import { Avatar } from "./stage/parts/Avatar";
import { Phone } from "./stage/phone";
import { Roll } from "./stage/motion/Roll";
import { Stage } from "./stage/stage";
import { Bar, Window } from "./stage/window";
import type { Act } from "./stage/act";
import "./exam-stage.css";

// One event on two screens. Kabir answers on a phone, the connection drops and comes back with
// nothing lost, and the teacher gives the lost minutes back. The wording is the app's own.
type S = { picked: boolean; net: "ok" | "off" | "back"; added: boolean };
const START: S = { picked: false, net: "ok", added: false };

const script = async (a: Act<S>) => {
  await a.wait(1100);
  await a.set({ picked: true });
  await a.wait(1700);
  await a.set({ net: "off" });
  await a.wait(2400);
  await a.set({ net: "back" });
  await a.wait(900);
  await a.click("add");
  await a.set({ added: true });
  await a.wait(1400);
};

const OTHERS = [{ name: "Ishita Jain", done: 10, time: "12:40" }, { name: "Rohan Gupta", done: 9, time: "12:40" }];
const OPTIONS = [["A", "[1, 2, 3]"], ["B", "[1, 2, 3, 4]"], ["C", "[4]"], ["D", "Error"]] as const;

const watchTheme = (changed: () => void) => {
  const m = new MutationObserver(changed);
  m.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => m.disconnect();
};
const isDark = () => document.documentElement.classList.contains("dark");

function Student({ name, done, time, status, warn, focus }: { name: string; done: number; time: string; status: string; warn?: boolean; focus?: boolean }) {
  return (
    <div className="xs-row" data-focus={focus || undefined}>
      <Avatar name={name} size={28} />
      <div className="xs-who"><span className="xs-name">{name}</span><span className="xs-status" data-warn={warn || undefined}><Roll variant="fade">{status}</Roll></span></div>
      <div className="xs-done"><span><Roll>{`${done} of 12`}</Roll></span><i><b style={{ width: `${(done / 12) * 100}%` }} /></i></div>
      <span className="xs-time"><Roll>{time}</Roll></span>
    </div>
  );
}

export function ExamStage() {
  const dark = useSyncExternalStore(watchTheme, isDark, () => false);
  return (
    <div role="img" aria-label="A student's phone loses its connection during an exam and keeps every answer, while the teacher watches on the monitor and adds five minutes">
      <Stage<S> width={1080} height={540} compact={{ below: 760, width: 358, height: 640 }} initial={START} poster={{ picked: true, net: "back", added: true }}
        script={script} play="once" fill theme={dark ? "dark" : "light"} greys="cool" accent={dark ? "#818cf8" : "#4f46e5"} fidelity="realistic" className="xs"
        cursor={{ at: { wide: { x: 600, y: 470 }, compact: { x: 60, y: 300 } } }}>
        {(s) => {
          const time = s.added ? "17:40" : "12:40", done = s.picked ? 8 : 7;
          return (
            <>
              <Window url="codecitadel.in" className="xs-window">
                <div className="xs-head"><div><strong>Python mid-term</strong><span>3 writing now</span></div><span className="xs-tab">Monitor</span></div>
                <div className="xs-focus">
                  <Student focus name="Kabir Singh" done={done} time={time} warn={s.net === "off"} status={s.net === "off" ? "Not responding" : "Working"} />
                  <div className="xs-actions"><Button data-target="add" variant="primary" size="large">{s.added ? "5 minutes added" : "Add 5 minutes"}</Button></div>
                </div>
                {OTHERS.map((o) => <Student key={o.name} {...o} status="Working" />)}
                {[84, 66, 92].map((w) => <div key={w} className="xs-row xs-filler"><Bar w={28} h={28} r={14} tone={1} /><Bar w={w} h={6} tone={2} /><Bar w={60} h={6} tone={1} style={{ marginLeft: "auto" }} /></div>)}
              </Window>
              <Phone width={296} frame="pro" dark={dark} className="xs-phone">
                <div className="xs-screen">
                  <div className="xs-bar"><span>Question 8 of 12</span><strong data-added={s.added || undefined}><Roll>{time}</Roll></strong></div>
                  <p className="xs-net" data-state={s.net}><Roll variant="fade">{s.net === "off" ? "No connection. Answers are safe here." : s.picked ? "All answers saved" : "7 answers saved"}</Roll></p>
                  <p className="xs-q">What does this print?</p>
                  <pre>{"a = [1, 2, 3]\nb = a\nb.append(4)\nprint(a)"}</pre>
                  {OPTIONS.map(([id, text]) => <div key={id} className="xs-opt" data-on={(s.picked && id === "B") || undefined}><b>{id}</b><code>{text}</code></div>)}
                </div>
              </Phone>
            </>
          );
        }}
      </Stage>
    </div>
  );
}
