import type { ReactTask } from ".";
import { does, uses } from "./js-checks";

/** Levels 7 to 9: components that share, work with the world outside, and hooks of one's own. */
export const REACT_MORE: ReactTask[] = [
  {
    id: "react-lift", level: 7, title: "Two fields, one truth",
    ask: "Typing Celsius should fill in Fahrenheit, and the other way round. So the state can't live inside `Field`. It moves up into `App`, and both fields get their `value` and `onChange` as props. Remember only `celsius`. Use `c * 9 / 5 + 32`, and round what you show with `Math.round`.",
    hints: ["`App` keeps `const [celsius, setCelsius] = useState(20);`.", "`Field` passes on the number: `onChange={(e) => onChange(Number(e.target.value))}`.", "For the second field: `onChange={(f) => setCelsius((f - 32) * 5 / 9)}`."],
    starter: `import { useState } from "react";

function Field({ label }) {
  const [value, setValue] = useState(20);

  return (
    <label className="field">
      {label}
      <input type="number" aria-label={label} value={value} onChange={(e) => setValue(e.target.value)} />
    </label>
  );
}

export default function App() {
  return (
    <div className="convert">
      <Field label="Celsius" />
      <span className="same">=</span>
      <Field label="Fahrenheit" />
    </div>
  );
}`,
    css: `body {
  background: #fff1ec;
}

.convert {
  display: flex;
  align-items: flex-end;
  gap: 14px;
  width: 100%;
  max-width: 400px;
  padding: 28px 22px;
  border-radius: 26px;
  background: #ffffff;
  box-shadow: 0 22px 44px -34px #9a3412;
}

.field {
  flex: 1;
  min-width: 0;
  color: #8a5a48;
  font-size: 15px;
  font-weight: 600;
}

.field input::-webkit-inner-spin-button {
  appearance: none;
}

.field input {
  min-height: 74px;
  margin-top: 8px;
  padding: 0 8px;
  border: 0;
  border-radius: 18px;
  background: #ffe0d4;
  color: #9a3412;
  font-size: 32px;
  font-weight: 700;
  text-align: center;
  appearance: textfield;
}

.field:last-child input {
  background: #9a3412;
  color: #ffffff;
}

.same {
  padding-bottom: 18px;
  font-size: 24px;
  color: #c48a75;
}`,
    goal: `t.type("[aria-label=Celsius]", "37")`,
    checks: [
      does("It starts with 20 and 68", `t.value("[aria-label=Celsius]") === "20" && t.value("[aria-label=Fahrenheit]") === "68"`, "Both numbers come from the one state in `App`."),
      does("Celsius changes Fahrenheit", `t.type("[aria-label=Celsius]", "100") && t.value("[aria-label=Fahrenheit]") === "212"`, "`Field` tells its parent through `onChange`."),
      does("Fahrenheit changes Celsius", `t.type("[aria-label=Fahrenheit]", "32") && t.value("[aria-label=Celsius]") === "0" && t.value("[aria-label=Fahrenheit]") === "32"`, "Turn it back: `(f - 32) * 5 / 9`."),
      uses("Only one state is left", /^(?!(?:[\s\S]*?useState\s*\(){2})[\s\S]*?useState\s*\(/, "Take the `useState` out of `Field`."),
    ],
  },
  {
    id: "react-tell", level: 7, title: "The child tells the parent",
    ask: "`App` keeps the wishes, and `Adder` has the field. A child can't change its parent's state, so the parent hands down a function. When the form is sent, `Adder` calls `onAdd(text)` and empties its field. `App` adds the wish at the end, and the heading shows how many there are, such as `3 wishes`.",
    hints: ["In `App`: `<Adder onAdd={(wish) => setWishes([...wishes, wish])} />`.", "In `Adder`: take the prop `onAdd`, and call it in `send`."],
    starter: `import { useState } from "react";

function Adder() {
  const [text, setText] = useState("");

  function send(e) {
    e.preventDefault();
  }

  return (
    <form onSubmit={send}>
      <input aria-label="Wish" placeholder="One more wish" value={text} onChange={(e) => setText(e.target.value)} />
      <button>Add</button>
    </form>
  );
}

export default function App() {
  const [wishes, setWishes] = useState(["See the sea", "Learn guitar"]);

  return (
    <div className="wishes">
      <h2>0 wishes</h2>
      <ul>{wishes.map((w, i) => <li key={i}>{w}</li>)}</ul>
      <Adder />
    </div>
  );
}`,
    css: `body {
  background: #0f2a3f;
}

.wishes {
  width: 100%;
  max-width: 360px;
  color: #ffffff;
}

.wishes h2 {
  font-size: 32px;
}

.wishes ul {
  margin: 20px 0;
}

.wishes li {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 56px;
  margin-bottom: 8px;
  padding: 0 18px;
  border-radius: 16px;
  background: #1a3f5c;
}

.wishes li::before {
  content: "";
  width: 14px;
  height: 14px;
  background: #fcd34d;
  clip-path: polygon(50% 0, 62% 36%, 100% 50%, 62% 64%, 50% 100%, 38% 64%, 0 50%, 38% 36%);
}

.wishes form {
  display: flex;
  gap: 8px;
}

.wishes input {
  border: 0;
  color: #0f2a3f;
}

.wishes button {
  border: 0;
  background: #fcd34d;
  color: #0f2a3f;
}`,
    goal: `t.type("input", "Plant a neem tree"); t.send()`,
    checks: [
      does("The heading counts the wishes", `t.text("h2") === "2 wishes"`, "Use `wishes.length`."),
      does("A new wish arrives in the list", `t.type("input", "Fly a kite") && t.send() && t.same(t.texts("li"), ["See the sea", "Learn guitar", "Fly a kite"]) && t.text("h2") === "3 wishes"`, "Hand a function down as `onAdd`, and call it in `send`."),
      does("The field is empty again", `t.type("input", "Fly a kite") && t.send() && t.value("input") === ""`, "`Adder` keeps its own text, so it empties it."),
      does("`Adder` only tells, whoever is listening", `(() => { const heard = []; t.show(<Adder onAdd={(w) => heard.push(w)} />); t.type("input", "Hi"); t.send(); return t.same(heard, ["Hi"]); })()`, "Call `onAdd(text)` with what was typed."),
    ],
  },
  {
    id: "react-tabs", level: 7, title: "Tabs that work anywhere",
    ask: "Finish `Tabs`. It gets `items`, a list of objects with `label` and `content`. Show a button for each label. The active one has the class `tab on`, the others `tab`. Below, the box `panel` shows the content of the active one. The first is active at the start.",
    hints: ["`Tabs` remembers the position of the active tab.", "`<div className=\"panel\">{items[active].content}</div>`"],
    starter: `import { useState } from "react";

function Tabs({ items }) {
  return (
    <div className="tabs">
      <div className="row"></div>
      <div className="panel"></div>
    </div>
  );
}

export default function App() {
  return (
    <Tabs
      items={[
        { label: "About", content: <p>A quiet house by the Narmada, with a garden full of mango trees.</p> },
        { label: "Rooms", content: <p>Four rooms, each with a balcony and a view of the river.</p> },
        { label: "Food", content: <p>Home food, cooked on a wood fire. Breakfast is included.</p> },
      ]}
    />
  );
}`,
    css: `body {
  background: #e9efe6;
}

.tabs {
  width: 100%;
  max-width: 400px;
  overflow: hidden;
  border-radius: 24px;
  background: #ffffff;
}

.tabs::before {
  content: "";
  display: block;
  height: 150px;
  background:
    radial-gradient(circle at 80% 32%, #fef3c7 0 22px, transparent 23px),
    radial-gradient(90% 90% at 22% 116%, #3f6b3a 70%, transparent 70.4%),
    linear-gradient(#0000 82%, #5b93b8 0),
    #c8dfe8;
}

.row {
  display: flex;
  gap: 4px;
  padding: 12px 12px 0;
}

.tab {
  flex: 1;
  padding: 0 8px;
  border: 0;
  border-radius: 12px;
  background: none;
  color: #5d6b58;
}

.tab.on {
  background: #3f6b3a;
  color: #ffffff;
}

.panel {
  min-height: 110px;
  padding: 20px 24px 26px;
}`,
    goal: `t.click(t.named("Rooms"))`,
    checks: [
      does("Every label has its button", `t.same(t.texts(".row .tab"), ["About", "Rooms", "Food"])`, "Go through `items` with `map`."),
      does("The first tab is active at the start", `t.same(t.all(".tab").map((b) => b.className.trim()), ["tab on", "tab", "tab"]) && t.text(".panel").includes("mango")`, "Start with position 0."),
      does("A click shows another panel", `t.click(t.named("Food")) && t.text(".panel").includes("wood fire") && !t.text(".panel").includes("mango") && t.one(".tab.on").textContent === "Food"`, "Remember the position that was clicked."),
      does("Any other tabs work too", `t.show(<Tabs items={[{ label: "A", content: "one" }, { label: "B", content: "two" }]} />) && t.click(t.named("B")) && t.text(".panel") === "two"`, "Read everything from `items`."),
    ],
  },
  {
    id: "react-accordion", level: 7, title: "Only one is open",
    ask: "Questions that open when they are clicked. Only **one** may be open, so the single `Question` can't decide it alone. `App` remembers which one is open and hands down `open` and `onToggle`. An open one has the class `question open` and shows its answer. A click on the open one closes it.",
    hints: ["`const [openId, setOpenId] = useState(null);` in `App`.", "`open={openId === f.id}`", "`onToggle={() => setOpenId(openId === f.id ? null : f.id)}`"],
    starter: `import { useState } from "react";

const faq = [
  { id: 1, q: "Do I need a laptop?", a: "Yes. Any laptop from the last eight years is fine." },
  { id: 2, q: "What if I miss a class?", a: "Every class is recorded. You can watch it the same evening." },
  { id: 3, q: "Will I get a certificate?", a: "Yes, after your last project." },
];

function Question({ q, a }) {
  const [open, setOpen] = useState(false);

  return (
    <li className={open ? "question open" : "question"}>
      <button onClick={() => setOpen(!open)}>{q}</button>
      {open && <p>{a}</p>}
    </li>
  );
}

export default function App() {
  return (
    <ul className="faq">
      {faq.map((f) => <Question key={f.id} q={f.q} a={f.a} />)}
    </ul>
  );
}`,
    css: `body {
  background: #f3f0fa;
}

.faq {
  width: 100%;
  max-width: 440px;
}

.question {
  margin-bottom: 10px;
  overflow: hidden;
  border-radius: 18px;
  background: #ffffff;
}

.question button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;
  min-height: 64px;
  padding: 0 20px;
  border: 0;
  border-radius: 18px;
  background: none;
  text-align: left;
}

.question button::after {
  content: "";
  flex-shrink: 0;
  width: 10px;
  height: 10px;
  margin-top: -5px;
  border: solid #7c5cd6;
  border-width: 0 3px 3px 0;
  rotate: 45deg;
  transition: rotate 0.25s;
}

.question.open { background: #5b3cc4; color: #ffffff; }
.question.open button::after { margin-top: 5px; border-color: #ffffff; rotate: 225deg; }

.question p {
  padding: 0 20px 22px;
  color: #e4dcff;
  animation: unfold 0.25s;
}

@keyframes unfold {
  from { opacity: 0; transform: translateY(-6px); }
}`,
    goal: `t.click("li:nth-child(2) button")`,
    checks: [
      does("At the start all are closed", `t.all(".question").length === 3 && t.all(".open").length === 0 && t.all("li p").length === 0`, "Start with `null`, which means none."),
      does("A click opens one", `t.click("li:nth-child(1) button") && t.one("li:nth-child(1)").className.trim() === "question open" && t.text("li:nth-child(1) p").startsWith("Yes. Any")`, "The open one is the one whose id is remembered."),
      does("Opening another closes the first", `t.click("li:nth-child(1) button") && t.click("li:nth-child(3) button") && t.all(".open").length === 1 && t.one("li:nth-child(3)").className.includes("open")`, "Keep one state in `App`, and none in `Question`."),
      does("A second click closes it", `t.click("li:nth-child(2) button") && t.click("li:nth-child(2) button") && t.all(".open").length === 0`, "When it is already open, set the state to `null`."),
      does("`Question` does what its parent says", `t.show(<Question q="Why?" a="Because." open={true} onToggle={() => {}} />) && t.text("p") === "Because." && t.click("button") && t.all("p").length === 1`, "`Question` gets `open` and `onToggle` as props."),
    ],
  },
  {
    id: "react-stars", level: 7, title: "Stars you can give",
    ask: "`Stars` gets `value`, from 0 to 5, and a function `onChange`. It shows five buttons. A click on the fourth calls `onChange(4)`. As many stars as `value` have the class `on`. While the mouse is over a star, all stars up to it are lit, and when it leaves, the real value is back.",
    hints: ["Five numbers to go through: `[1, 2, 3, 4, 5].map((n) => …)`.", "`Stars` remembers only where the mouse is: `const [over, setOver] = useState(0);`.", "What is lit is `n <= (over || value)`. Use `onMouseEnter` and `onMouseLeave`."],
    starter: `import { useState } from "react";

function Stars({ value, onChange }) {
  return (
    <div className="stars">
      <button aria-label="1 star" className="">★</button>
    </div>
  );
}

export default function App() {
  const [rating, setRating] = useState(0);

  return (
    <div className="rate">
      <h2>How was the class?</h2>
      <Stars value={rating} onChange={setRating} />
      <p>{rating ? "You gave " + rating + " of 5" : "Tap a star"}</p>
    </div>
  );
}`,
    css: `body {
  background: #fff8e1;
}

.rate {
  width: 100%;
  max-width: 340px;
  padding: 32px 20px 26px;
  border-radius: 28px;
  background: #ffffff;
  text-align: center;
  box-shadow: 0 24px 44px -36px #92600a;
}

.stars {
  display: flex;
  justify-content: center;
  margin: 18px 0 12px;
}

.stars button {
  width: 54px;
  min-height: 54px;
  padding: 0;
  border: 0;
  background: none;
  color: #e7e2d5;
  font-size: 42px;
  line-height: 1;
  transition: color 0.15s, transform 0.15s;
}

.stars button:hover { transform: scale(1.15); }
.stars .on { color: #f5a80b; }

.rate p {
  color: #7a6a4a;
}`,
    goal: `t.click("button:nth-child(4)")`,
    checks: [
      does("There are five stars", `t.all(".stars button").length === 5 && t.all(".on").length === 0`, "Make them with `map`."),
      does("A click gives that many", `t.click("button:nth-child(4)") && t.all(".stars .on").length === 4 && t.text(".rate p") === "You gave 4 of 5"`, "Call `onChange(n)`."),
      does("The parent decides the value", `t.show(<Stars value={2} onChange={() => {}} />) && t.all(".on").length === 2 && t.click("button:nth-child(5)") && t.all(".on").length === 2`, "Show `value`. `Stars` keeps no value of its own."),
      does("The mouse lights the stars up to it", `t.click("button:nth-child(2)") && t.hover("button:nth-child(5)") && t.all(".on").length === 5 && t.hover("button:nth-child(5)", true) && t.all(".on").length === 2`, "Use `onMouseEnter` and `onMouseLeave`."),
    ],
  },
  {
    id: "react-dialog", level: 7, title: "A window on top",
    ask: "`Dialog` gets `open`, `onClose` and `children`. While `open` is false it shows nothing. A click on the dark `backdrop` calls `onClose`. A click **inside** the white `sheet` must not close it. In `App`, the button opens it, and `Not now` closes it.",
    hints: ["`if (!open) return null;`", "A click inside also reaches the backdrop, because it travels up. Stop it on the sheet: `onClick={(e) => e.stopPropagation()}`.", "`App` keeps the state and hands down `onClose={() => setOpen(false)}`."],
    starter: `import { useState } from "react";

function Dialog({ children }) {
  return (
    <div className="backdrop">
      <div className="sheet" role="dialog">{children}</div>
    </div>
  );
}

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <h2>Your plan: Free</h2>
      <button className="buy">See Pro</button>
      <Dialog>
        <h2>Go Pro</h2>
        <p>All projects, for ₹99 a month. You can stop at any time.</p>
        <button className="later">Not now</button>
      </Dialog>
    </>
  );
}`,
    css: `body {
  background: #eef1f6;
}

#root {
  min-height: 420px;
  justify-content: center;
}

.buy {
  min-height: 50px;
  border: 0;
  background: #1e293b;
  color: #ffffff;
}

.backdrop {
  position: fixed;
  inset: 0;
  display: grid;
  place-items: center;
  padding: 20px;
  background: #0f172a8c;
  animation: show 0.2s;
}

.sheet {
  width: 100%;
  max-width: 320px;
  padding: 30px 26px 24px;
  border-radius: 26px;
  background: #ffffff;
  animation: rise 0.25s;
}

.sheet h2 { font-size: 28px; }
.sheet p { margin: 10px 0 24px; color: #475569; }

.sheet button {
  width: 100%;
  min-height: 50px;
}

@keyframes show { from { opacity: 0; } }
@keyframes rise { from { transform: translateY(24px); } }`,
    goal: `t.click(".buy")`,
    checks: [
      does("It is closed at the start", `t.all(".backdrop").length === 0`, "Give back `null` while `open` is false."),
      does("The button opens it, and `Not now` closes it", `t.click(".buy") && t.all(".sheet").length === 1 && t.text(".sheet h2") === "Go Pro" && t.click(".later") && t.all(".sheet").length === 0`, "Hand `open` down, and change the state in both buttons."),
      does("A click on the dark part closes it", `t.click(".buy") && t.click(".backdrop") && t.all(".sheet").length === 0`, "`onClick={onClose}` on the backdrop."),
      does("A click inside doesn't", `t.click(".buy") && t.click(".sheet p") && t.all(".sheet").length === 1`, "Stop the click on the sheet with `e.stopPropagation()`."),
    ],
  },

  {
    id: "react-title", level: 8, title: "Tell the browser tab",
    ask: "An effect reaches things outside the page React draws. Whenever `unread` changes, the browser tab should say it: `document.title` is `(2) Chat` with 2 new messages, and only `Chat` with none. `Read all` sets the number to 0.",
    hints: ["`useEffect(() => { document.title = … ; }, [unread]);`", "The list at the end says when it runs again: whenever `unread` has changed."],
    starter: `import { useEffect, useState } from "react";

export default function App() {
  const [unread, setUnread] = useState(2);

  return (
    <div className="chat">
      <p className="bubble">Are you coming to class today?</p>
      <p className="bubble">I saved you a seat.</p>
      <div className="keys">
        <button onClick={() => setUnread(unread + 1)}>New message</button>
        <button onClick={() => setUnread(0)}>Read all</button>
      </div>
      <strong className="count">{unread} new</strong>
    </div>
  );
}`,
    css: `body {
  background: #d9f2e6;
}

.chat {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  max-width: 360px;
}

.bubble {
  max-width: 270px;
  padding: 13px 18px;
  border-radius: 20px 20px 20px 5px;
  background: #ffffff;
}

.count {
  order: -1;
  padding: 5px 14px;
  border-radius: 16px;
  background: #0b7a53;
  color: #ffffff;
  font-size: 14px;
}

.keys {
  display: flex;
  gap: 10px;
  margin-top: 18px;
}

.keys button {
  border: 0;
  background: #0b7a53;
  color: #ffffff;
}

.keys button + button {
  background: #ffffff;
  color: #0b7a53;
}`,
    goal: "",
    checks: [
      does("The tab says how many are new", `document.title === "(2) Chat"`, "Set `document.title` in an effect."),
      does("It follows every change", `t.click(t.named("New message")) && document.title === "(3) Chat"`, "Put `unread` into the list at the end of `useEffect`."),
      does("With none it only says `Chat`", `t.click(t.named("Read all")) && document.title === "Chat"`, "Choose with `unread ? … : …`."),
      uses("It happens in an effect", /useEffect\s*\(/, "Changing something outside while drawing is not allowed. Use `useEffect`."),
    ],
  },
  {
    id: "react-stopwatch", level: 8, title: "A watch that tidies up",
    ask: "`Start` counts one up every second, and the button then says `Stop`. `Reset` sets it to 0 and stops it. Run the timer in an effect that depends on `running`, and clear it when it isn't needed any more. A forgotten timer keeps running for ever.",
    hints: ["Inside the effect: `if (!running) return;`, and then `const timer = setInterval(…, 1000);`.", "The effect gives back what tidies up: `return () => clearInterval(timer);`.", "Count with `setSeconds((s) => s + 1)`. The timer only knows the old number."],
    starter: `import { useEffect, useState } from "react";

export default function App() {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  return (
    <div className={running ? "watch running" : "watch"}>
      <div className="dial"><span className="time">{seconds}</span></div>
      <div className="keys">
        <button>Reset</button>
        <button className="go">Start</button>
      </div>
    </div>
  );
}`,
    css: `body {
  background: #101312;
}

.watch {
  width: 100%;
  max-width: 300px;
  padding-top: 10px;
}

.dial {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  border: 10px solid #26302c;
  border-radius: 50%;
}

.dial::before {
  content: "";
  position: absolute;
  inset: -10px;
  border: 10px solid transparent;
  border-top-color: #a3e635;
  border-radius: 50%;
}

.running .dial::before {
  animation: turn 1s linear infinite;
}

@keyframes turn {
  to { rotate: 360deg; }
}

.time {
  color: #ffffff;
  font-size: 108px;
  font-weight: 300;
  line-height: 1;
  letter-spacing: -0.05em;
  font-variant-numeric: tabular-nums;
}

.keys {
  display: flex;
  gap: 12px;
  margin-top: 30px;
}

.keys button {
  flex: 1;
  min-height: 54px;
  border: 0;
  border-radius: 27px;
  background: #26302c;
  color: #e7efe9;
}

.keys .go {
  background: #a3e635;
  color: #1a2e05;
}`,
    goal: `t.click(".go"); await t.wait(3500); t.click(".go")`,
    checks: [
      does("`Start` counts the seconds", `t.click(t.named("Start")) && (await t.wait(3500), Math.abs(Number(t.text(".time")) - 3) <= 1) && t.text(".go") === "Stop"`, "Count one up every 1000 milliseconds."),
      does("`Stop` holds the number", `t.click(".go") && (await t.wait(2500), t.click(".go")) && t.timers() === 0 && Number(t.text(".time")) > 0 && t.text(".go") === "Start"`, "Clear the timer when `running` becomes false."),
      does("Only one timer runs at a time", `t.click(".go") && (await t.wait(3500), t.timers() === 1)`, "The effect depends on `running`, and not on the seconds."),
      does("`Reset` goes back to 0 and stops", `t.click(".go") && (await t.wait(2500), t.click(t.named("Reset"))) && t.text(".time") === "0" && t.timers() === 0`, "Change both states."),
      does("Nothing is left when it leaves the page", `t.click(".go") && t.timers() === 1 && t.leave() && t.timers() === 0`, "Give back a function that calls `clearInterval`."),
    ],
  },
  {
    id: "react-remember", level: 8, title: "Still there tomorrow",
    ask: "What is written should still be there after the page is opened again. Read `localStorage.getItem(\"note\")` for the first value, and save the text whenever it changes. Without a saved note, the field starts empty.",
    hints: ["`useState` can take a function, which runs only once: `useState(() => localStorage.getItem(\"note\") || \"\")`.", "Save in an effect that depends on `note`: `localStorage.setItem(\"note\", note)`."],
    starter: `import { useEffect, useState } from "react";

export default function App() {
  const [note, setNote] = useState("");

  return (
    <div className="diary">
      <h2>Today</h2>
      <textarea aria-label="Note" rows="7" placeholder="Dear diary…" value={note} onChange={(e) => setNote(e.target.value)}></textarea>
      <p>{note.length} letters</p>
    </div>
  );
}`,
    css: `body {
  background: #7a4a2b;
}

.diary {
  position: relative;
  width: 100%;
  max-width: 360px;
  padding: 26px 26px 18px 48px;
  border-radius: 8px 20px 20px 8px;
  background: linear-gradient(90deg, transparent 33px, #f3b0a5 33px 35px, transparent 35px), #fffdf5;
  box-shadow: inset 12px 0 0 #5c3620, 0 24px 40px -22px #2a1608;
}

.diary textarea {
  display: block;
  padding: 0;
  border: 0;
  outline: 0;
  background: repeating-linear-gradient(transparent 0 31px, #dfe6ee 31px 32px) local;
  font-family: "Bradley Hand", "Segoe Print", cursive;
  font-size: 19px;
  line-height: 32px;
  resize: none;
}

.diary h2 {
  margin-bottom: 10px;
}

.diary p {
  margin-top: 12px;
  color: #8a7a68;
  font-size: 14px;
}`,
    goal: `t.type("textarea", "The rain stopped at four. We walked home the long way and nobody was in a hurry.")`,
    checks: [
      does("It starts empty the first time", `t.value("textarea") === "" && t.text("p") === "0 letters"`, "`getItem` gives `null` when nothing is saved. Use `|| \"\"`."),
      does("Every change is saved", `t.type("textarea", "Hello") && localStorage.getItem("note") === "Hello" && t.type("textarea", "Hello you") && localStorage.getItem("note") === "Hello you"`, "Save in an effect that depends on `note`."),
      does("After opening the page again it is back", `t.type("textarea", "Still here") && t.again() && t.value("textarea") === "Still here"`, "Start the state with what is saved."),
    ],
  },
  {
    id: "react-fetch", level: 8, title: "Data from a server",
    ask: "Load the people from `url` when the component appears. While you wait, show `<p className=\"wait\">Loading</p>`. When it goes wrong, also when the answer is not `ok`, show `<p className=\"error\">Something went wrong</p>`. Otherwise show the list.",
    hints: ["Two states: `people`, which starts with `null`, and `error`, which starts with `false`.", "In the effect: `fetch(url).then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(setPeople).catch(() => setError(true));`", "Look at `error` first, then at `people === null`."],
    starter: `import { useEffect, useState } from "react";

function People({ url }) {
  const people = [];

  return (
    <ul className="people">
      {people.map((p) => (
        <li key={p.id}><strong>{p.name}</strong><span>{p.city}</span></li>
      ))}
    </ul>
  );
}

export default function App() {
  return (
    <div className="club">
      <h2>Cycling club</h2>
      <People url="/api/people" />
    </div>
  );
}`,
    css: `body {
  background: #e6f4f1;
}

.club {
  width: 100%;
  max-width: 360px;
  min-height: 300px;
  padding: 26px 22px;
  border-radius: 26px;
  background: #ffffff;
}

.people {
  margin-top: 16px;
}

.people li {
  display: flex;
  justify-content: space-between;
  padding: 15px 4px;
  border-top: 1px solid #e3ece9;
  animation: come 0.3s backwards;
}

.people li:nth-child(2) { animation-delay: 0.06s; }
.people li:nth-child(3) { animation-delay: 0.12s; }
.people span { color: #4e6b64; }

@keyframes come {
  from { opacity: 0; transform: translateY(8px); }
}

.wait,
.error {
  margin-top: 62px;
  text-align: center;
  color: #4e6b64;
}

.wait::before {
  content: "";
  display: block;
  width: 34px;
  height: 34px;
  margin: 0 auto 14px;
  border: 4px solid #cfe5df;
  border-top-color: #0f766e;
  border-radius: 50%;
  animation: turn 0.8s linear infinite;
}

.error { color: #b91c1c; }

@keyframes turn {
  to { rotate: 360deg; }
}`,
    goal: "await t.wait(600)",
    api: { "/api/people": { body: [{ id: 1, name: "Farhan", city: "Indore" }, { id: 2, name: "Lata", city: "Ujjain" }, { id: 3, name: "Gopal", city: "Dewas" }] }, "/api/two": { body: [{ id: 8, name: "Om", city: "Bhopal" }] }, "/api/closed": { status: 500, body: { message: "Closed" } }, "/api/offline": { fails: true } },
    checks: [
      does("While it waits it says so", `t.text(".wait") === "Loading" && t.all("li").length === 0`, "Show it while `people` is still `null`."),
      does("Then the people are there", `(await t.wait(700), t.same(t.texts(".people li strong"), ["Farhan", "Lata", "Gopal"])) && t.all(".wait").length === 0`, "Put the answer into the state."),
      does("It asks only once", `(await t.wait(1500), t.calls.length === 1)`, "The list at the end of `useEffect` should only have `url` in it."),
      does("An answer that isn't `ok` is an error", `t.show(<People url="/api/closed" />) && (await t.wait(700), t.text(".error") === "Something went wrong") && t.all(".wait").length === 0`, "`fetch` doesn't fail by itself for a 500. Look at `r.ok`."),
      does("No connection is an error too", `t.show(<People url="/api/offline" />) && (await t.wait(700), t.text(".error") === "Something went wrong")`, "Catch what goes wrong."),
    ],
  },
  {
    id: "react-race", level: 8, title: "The slow answer comes last",
    ask: "Each click loads another city. Delhi's answer is slow. Click `Delhi` and then `Puri`, and the late answer of Delhi puts the wrong weather under Puri. Load in an effect that depends on `city`, and ignore an answer that is no longer wanted. While loading, the number is `…`.",
    hints: ["The effect gives back a function. React calls it before the next run.", "`let old = false;` at the start, `return () => { old = true; };` at the end.", "In between: `.then((d) => { if (!old) setDegrees(d.degrees); })`. Set it to `null` first, and show `degrees ?? \"…\"`."],
    starter: `import { useEffect, useState } from "react";

const cities = ["Indore", "Delhi", "Puri"];

export default function App() {
  const [city, setCity] = useState("Indore");
  const [degrees, setDegrees] = useState(null);

  function load(name) {
    setCity(name);
    setDegrees(null);
    fetch("/api/weather/" + name).then((r) => r.json()).then((d) => setDegrees(d.degrees));
  }

  return (
    <div className="sky">
      <h2>{city}</h2>
      <p className="degrees">{degrees ?? "…"}°</p>
      <div className="cities">
        {cities.map((c) => (
          <button key={c} className={c === city ? "on" : ""} onClick={() => load(c)}>{c}</button>
        ))}
      </div>
    </div>
  );
}`,
    css: `body {
  background: #bfe3f7;
}

.sky {
  position: relative;
  width: 100%;
  max-width: 360px;
  overflow: hidden;
  padding: 30px 26px 24px;
  border-radius: 30px;
  background: #0b5e8c;
  color: #ffffff;
}

.sky::before {
  content: "";
  position: absolute;
  top: 34px;
  right: 24px;
  width: 104px;
  height: 34px;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 14px -16px 0 -4px #ffffff, -10px -10px 0 -8px #ffffff;
  opacity: 0.9;
}

.degrees {
  margin: 54px 0 26px;
  font-size: 96px;
  font-weight: 300;
  line-height: 1;
  letter-spacing: -0.05em;
}

.cities {
  display: flex;
  gap: 8px;
}

.cities button {
  flex: 1;
  padding: 0;
  border: 0;
  background: #1a78ad;
  color: #ffffff;
}

.cities .on {
  background: #ffffff;
  color: #0b5e8c;
}`,
    goal: "await t.wait(600)",
    api: { "/api/weather/Indore": { body: { degrees: 27 } }, "/api/weather/Delhi": { body: { degrees: 14 }, ms: 2000 }, "/api/weather/Puri": { body: { degrees: 30 } } },
    checks: [
      does("The first city loads by itself", `t.text(".degrees") === "…°" && (await t.wait(700), t.text(".degrees") === "27°")`, "An effect also runs when the component appears."),
      does("Another city loads its own weather", `t.click(t.named("Puri")) && t.text(".degrees") === "…°" && (await t.wait(700), t.text(".degrees") === "30°")`, "Put `city` into the list of the effect."),
      does("A late answer changes nothing", `t.click(t.named("Delhi")) && t.click(t.named("Puri")) && (await t.wait(3500), t.text("h2") === "Puri") && t.text(".degrees") === "30°"`, "Ignore the answer when the effect was already tidied up."),
      does("The slow one still works when you wait", `t.click(t.named("Delhi")) && (await t.wait(3500), t.text(".degrees") === "14°")`, "Only answers for an old city are ignored."),
    ],
  },
  {
    id: "react-keys", level: 8, title: "Walk with the arrow keys",
    ask: "The fox walks over a field of 5 by 5. Listen to `keydown` on the `window` in an effect. `ArrowRight` moves `x` one up, `ArrowLeft` one down, `ArrowDown` moves `y` one up and `ArrowUp` one down. It never leaves the field, which goes from 0 to 4. Take the listener away again when the component goes.",
    hints: ["`window.addEventListener(\"keydown\", move)` inside the effect, and `return () => window.removeEventListener(\"keydown\", move);`.", "`setAt((p) => ({ ...p, x: Math.min(4, p.x + 1) }))` always knows the newest place.", "With that, the list at the end can stay empty: `[]`."],
    starter: `import { useEffect, useState } from "react";

export default function App() {
  const [at, setAt] = useState({ x: 2, y: 2 });

  return (
    <>
      <div className="field">
        <span className="fox" style={{ left: at.x * 20 + "%", top: at.y * 20 + "%" }}></span>
      </div>
      <p>Click on the field, then use the arrow keys</p>
    </>
  );
}`,
    css: `body {
  background: #1f3d2b;
}

.field {
  position: relative;
  width: 100%;
  max-width: 340px;
  aspect-ratio: 1;
  overflow: hidden;
  border-radius: 22px;
  background: conic-gradient(#7fb069 25%, #8fbf78 0 50%, #7fb069 0 75%, #8fbf78 0) 0 0 / 40% 40%;
}

.fox {
  position: absolute;
  width: 20%;
  height: 20%;
  transition: left 0.15s, top 0.15s;
}

.fox::before {
  content: "";
  position: absolute;
  inset: 12%;
  clip-path: polygon(0 0, 30% 22%, 70% 22%, 100% 0, 96% 56%, 50% 100%, 4% 56%);
  background:
    radial-gradient(circle at 32% 48%, #2b1a10 0 3px, transparent 3.5px),
    radial-gradient(circle at 68% 48%, #2b1a10 0 3px, transparent 3.5px),
    radial-gradient(circle at 50% 92%, #2b1a10 0 5px, transparent 5.5px),
    linear-gradient(35deg, #ffffff 34%, transparent 34.5%),
    linear-gradient(-35deg, #ffffff 34%, transparent 34.5%),
    #e2711d;
}

p {
  color: #cfe3c4;
}`,
    goal: `t.press("ArrowRight"); t.press("ArrowUp")`,
    checks: [
      does("The four arrows move the fox", `t.press("ArrowRight") && t.one(".fox").style.left === "60%" && t.press("ArrowDown") && t.one(".fox").style.top === "60%" && t.press("ArrowLeft") && t.press("ArrowUp") && t.one(".fox").style.left === "40%" && t.one(".fox").style.top === "40%"`, "Look at `e.key`."),
      does("It never leaves the field", `[1, 2, 3, 4, 5, 6].every(() => t.press("ArrowRight") && t.press("ArrowUp")) && t.one(".fox").style.left === "80%" && t.one(".fox").style.top === "0%"`, "Keep both between 0 and 4 with `Math.min` and `Math.max`."),
      does("Other keys do nothing", `t.press("a") && t.press("Enter") && t.one(".fox").style.left === "40%"`, "Only the four arrows count."),
      does("There is one listener, and it is taken away", `t.press("ArrowRight") && t.press("ArrowRight") && t.ears("keydown") === 1 && t.leave() && t.ears("keydown") === 0`, "Give back a function that removes the same listener."),
    ],
  },
  {
    id: "react-debounce", level: 8, title: "Wait until they stop typing",
    ask: "This search asks the server for every letter. Wait until nobody has typed for `400` milliseconds, and ask only then, at `/api/songs?q=` with the text. For an empty text, ask nothing and show no results.",
    hints: ["In an effect that depends on `text`, start a `setTimeout` of 400.", "Give back `() => clearTimeout(timer)`. Every new letter stops the timer before it."],
    starter: `import { useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const [songs, setSongs] = useState([]);

  function type(e) {
    setText(e.target.value);
    fetch("/api/songs?q=" + e.target.value).then((r) => r.json()).then(setSongs);
  }

  return (
    <div className="find">
      <input aria-label="Search" placeholder="Search songs" value={text} onChange={type} />
      <ul>
        {songs.map((s) => <li key={s}>{s}</li>)}
      </ul>
    </div>
  );
}`,
    css: `body {
  background: #fbe3ec;
}

.find {
  width: 100%;
  max-width: 360px;
}

.find input {
  min-height: 58px;
  padding: 0 22px;
  border: 0;
  border-radius: 20px;
  background: #ffffff;
  font-size: 18px;
}

.find ul {
  margin-top: 14px;
}

.find li {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 64px;
  padding: 0 10px;
  font-weight: 600;
  color: #6b1236;
}

.find li::before {
  content: "";
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: radial-gradient(circle, #fbe3ec 0 5px, #9d174d 5.5px 9px, #be185d 9.5px);
}`,
    goal: `t.type("input", "ra"); await t.wait(1200)`,
    api: { "/api/songs?q=ra": { body: ["Raabta", "Rang Barse", "Raat Akeli Hai"] }, "/api/songs?q=raa": { body: ["Raabta", "Raat Akeli Hai"] } },
    checks: [
      does("Nothing is asked while somebody types", `t.type("input", "r") && (await t.wait(150), t.type("input", "ra")) && (await t.wait(150), t.calls.length === 0)`, "Start a timer, and stop the one before it."),
      does("After a rest it asks once, for the last text", `t.type("input", "r") && t.type("input", "ra") && t.type("input", "raa") && (await t.wait(1300), t.same(t.calls.map((c) => c.path), ["/api/songs?q=raa"]))`, "Tidy up with `clearTimeout`."),
      does("The songs appear", `t.type("input", "ra") && (await t.wait(1300), t.same(t.texts("li"), ["Raabta", "Rang Barse", "Raat Akeli Hai"]))`, "Put the answer into `songs`."),
      does("An empty field asks nothing and shows nothing", `t.type("input", "ra") && (await t.wait(1300), t.type("input", "")) && (await t.wait(1300), t.all("li").length === 0) && t.calls.length === 1`, "When `text` is empty, empty the list and stop there."),
    ],
  },

  {
    id: "react-focus", level: 9, title: "Hold on to an element",
    ask: "A ref holds something without drawing again, such as an element of the page. A click on `Search` should put the cursor into the field. `Clear` empties it and puts the cursor there too.",
    hints: ["`const field = useRef(null);` and then `<input ref={field} … />`.", "The element is in `field.current`: `field.current.focus();`"],
    starter: `import { useRef, useState } from "react";

export default function App() {
  const [text, setText] = useState("");

  return (
    <div className="map">
      <div className="top">
        <input aria-label="Place" placeholder="Where to?" value={text} onChange={(e) => setText(e.target.value)} />
        {text && <button className="clear">Clear</button>}
      </div>
      <button className="search">Search</button>
    </div>
  );
}`,
    css: `.map {
  position: relative;
  width: 100%;
  max-width: 380px;
  height: 420px;
  overflow: hidden;
  padding: 16px;
  border-radius: 28px;
  background:
    radial-gradient(circle at 58% 56%, #dc2626 0 9px, #ffffff 9.5px 13px, #dc262633 13.5px 34px, transparent 34.5px),
    linear-gradient(118deg, transparent 47%, #ffffff 47.2% 51%, transparent 51.2%),
    linear-gradient(28deg, transparent 57%, #ffffff 57.2% 59.6%, transparent 59.8%),
    linear-gradient(82deg, transparent 30%, #ffffff 30.2% 32%, transparent 32.2%),
    radial-gradient(60% 34% at 100% 100%, #a5d3ea 99%, transparent),
    radial-gradient(40% 26% at 10% 82%, #bfe0b0 99%, transparent),
    #ece8de;
}

.top {
  position: relative;
}

.top input {
  min-height: 56px;
  padding-right: 92px;
  border: 0;
  border-radius: 18px;
  box-shadow: 0 10px 24px -16px #1c1917;
}

.clear {
  position: absolute;
  top: 7px;
  right: 7px;
  border: 0;
  background: #f1efe9;
}

.search {
  position: absolute;
  right: 16px;
  bottom: 16px;
  min-height: 54px;
  padding: 0 26px;
  border: 0;
  border-radius: 27px;
  background: #14532d;
  color: #ffffff;
}`,
    goal: `t.type("input", "Sarafa Bazaar")`,
    checks: [
      does("`Search` puts the cursor into the field", `!t.focused("input") && t.click(".search") && t.focused("input")`, "Call `focus()` on `field.current`."),
      does("`Clear` empties the field and goes there too", `t.type("input", "Goa") && t.click(".clear") && t.value("input") === "" && t.focused("input")`, "Two things in one function."),
      uses("The element is held by a ref", /useRef\s*\([\s\S]*\bref\s*:/, "Use `useRef` and `ref={…}`, not `document.querySelector`."),
    ],
  },
  {
    id: "react-use-toggle", level: 9, title: "Your first own hook",
    ask: "The same three lines stand in both switches. A hook of your own can hold them. Write `useToggle(start)`, which gives back a list with two things: the value, and a function that turns it around. Use it in `Switch`, and nowhere else is `useState` needed.",
    hints: ["A hook is a function whose name starts with `use`, and it may use other hooks.", "`return [on, () => setOn((v) => !v)];`", "`const [on, toggle] = useToggle(start);`"],
    starter: `import { useState } from "react";

// Write useToggle here

function Switch({ label, start }) {
  const [on, setOn] = useState(start);

  return (
    <button className={on ? "switch on" : "switch"} onClick={() => setOn(!on)}>
      {label}
      <span></span>
    </button>
  );
}

export default function App() {
  return (
    <div className="settings">
      <Switch label="Sounds" start={true} />
      <Switch label="Reminders" start={false} />
      <Switch label="Dark mode" start={false} />
    </div>
  );
}`,
    css: `body {
  background: #e8eaee;
}

.settings {
  width: 100%;
  max-width: 340px;
  overflow: hidden;
  border-radius: 22px;
  background: #ffffff;
}

.switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 66px;
  padding: 0 20px;
  border: 0;
  border-bottom: 1px solid #eceef2;
  border-radius: 0;
}

.switch:active { transform: none; }
.switch:last-child { border-bottom: 0; }

.switch span {
  width: 54px;
  height: 32px;
  padding: 3px;
  border-radius: 16px;
  background: #cbd0d9;
  transition: background 0.2s;
}

.switch span::before {
  content: "";
  display: block;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #ffffff;
  transition: translate 0.2s;
}

.on span { background: #22a05a; }
.on span::before { translate: 22px; }`,
    goal: `t.click(t.named("Dark mode"))`,
    checks: [
      does("The switches start and turn as before", `t.same(t.all(".switch").map((b) => b.className.trim()), ["switch on", "switch", "switch"]) && t.click(t.named("Reminders")) && t.click(t.named("Sounds")) && t.same(t.all(".switch").map((b) => b.className.trim()), ["switch", "switch on", "switch"])`, "`Switch` uses the value and the function your hook gives back."),
      does("`useToggle` works in any component", `(() => { function Try() { const [v, turn] = useToggle(false); return <button onClick={() => { turn(); turn(); turn(); }}>{v ? "yes" : "no"}</button>; } return t.show(<Try />) && t.text("button") === "no" && t.click("button") && t.text("button") === "yes"; })()`, "Give back `[value, turnAround]`. Use `(v) => !v`, so that several calls in a row work too."),
      uses("`Switch` uses your hook", /function\s+Switch[\s\S]*useToggle\s*\(/, "Call `useToggle(start)` inside `Switch`."),
    ],
  },
  {
    id: "react-use-stored", level: 9, title: "A state that stays",
    ask: "Write a hook `useStored(key, start)`. It works like `useState`, but it also keeps the value in `localStorage` under `key`, and starts with what was kept there. Any value should work, so use `JSON.stringify` and `JSON.parse`. Then use it for the size and the name in `App`.",
    hints: ["The start: `useState(() => { const kept = localStorage.getItem(key); return kept === null ? start : JSON.parse(kept); })`.", "Saving is an effect that depends on `key` and `value`.", "Give back `[value, setValue]`, as `useState` does."],
    starter: `import { useEffect, useState } from "react";

function useStored(key, start) {
  const [value, setValue] = useState(start);
  return [value, setValue];
}

export default function App() {
  const [size, setSize] = useState(20);
  const [name, setName] = useState("");

  return (
    <div className="reader">
      <p style={{ fontSize: size }}>Good evening{name && ", " + name}. The story goes on where you stopped.</p>
      <input aria-label="Name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="keys">
        <button aria-label="Smaller" onClick={() => setSize(size - 2)}>A</button>
        <button aria-label="Larger" onClick={() => setSize(size + 2)}>A</button>
      </div>
    </div>
  );
}`,
    css: `body {
  background: #efe6d5;
}

.reader {
  width: 100%;
  max-width: 380px;
  padding: 32px 28px 24px;
  border-radius: 10px 26px 26px 10px;
  background: #fffaf0;
  box-shadow: inset 7px 0 0 #b08a57, 0 22px 40px -30px #5b4423;
}

.reader p {
  min-height: 150px;
  font-family: Georgia, "Times New Roman", serif;
  line-height: 1.5;
  color: #3b2f1e;
}

.keys {
  display: flex;
  gap: 10px;
  margin-top: 12px;
}

.keys button {
  flex: 1;
  min-height: 52px;
  border: 0;
  background: #ead9bb;
  color: #5b4423;
  font-family: Georgia, serif;
}

.keys button:first-child { font-size: 16px; }
.keys button:last-child { font-size: 26px; }`,
    goal: `t.type("input", "Reva"); t.click("[aria-label=Larger]")`,
    checks: [
      does("The size and the name stay after opening again", `t.click("[aria-label=Larger]") && t.type("input", "Reva") && t.again() && t.one("p").style.fontSize === "22px" && t.value("input") === "Reva"`, "Use `useStored` for both, with two different keys."),
      does("The first time it uses the start value", `t.one("p").style.fontSize === "20px" && t.value("input") === ""`, "`getItem` gives `null` when nothing is kept."),
      does("`useStored` keeps any value", `(() => { function Try() { const [v, setV] = useStored("try", { n: 1 }); return <button onClick={() => setV({ n: v.n + 1 })}>{v.n}</button>; } return t.show(<Try />) && t.text("button") === "1" && t.click("button") && t.show(<Try />) && t.text("button") === "2" && t.same(JSON.parse(localStorage.getItem("try")), { n: 2 }); })()`, "Turn the value into text with `JSON.stringify`, and back with `JSON.parse`."),
      does("`false` and `0` are kept too", `(() => { localStorage.setItem("zero", "0"); function Try() { const [v] = useStored("zero", 5); return <b>{v}</b>; } return t.show(<Try />) && t.text("b") === "0"; })()`, "Ask for `=== null`. With `||` a kept 0 would be lost."),
    ],
  },
  {
    id: "react-reducer", level: 9, title: "Every step can be undone",
    ask: "`useReducer` keeps all rules of a state in one function. The state has `now`, a list of colours, and `past`, the lists before. Finish `reducer` for three actions: `add` puts `action.colour` at the end, `undo` brings back the list before, `clear` empties the list. All but `undo` remember the old list in `past`.",
    hints: ["A reducer gets the old state and an action, and gives back a **new** state.", "`case \"add\": return { past: [...state.past, state.now], now: [...state.now, action.colour] };`", "For `undo`, the last list is `state.past.at(-1)`, and what is left is `state.past.slice(0, -1)`. With an empty past, give back `state`."],
    starter: `import { useReducer } from "react";

const paints = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6"];

function reducer(state, action) {
  switch (action.type) {
    default:
      return state;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, { now: [], past: [] });

  return (
    <div className="weave">
      <div className="cloth">
        {state.now.map((c, i) => <i key={i} style={{ backgroundColor: c }}></i>)}
      </div>
      <div className="paints">
        {paints.map((c) => (
          <button key={c} aria-label={c} style={{ backgroundColor: c }} onClick={() => dispatch({ type: "add", colour: c })}></button>
        ))}
      </div>
      <div className="keys">
        <button disabled={state.past.length === 0} onClick={() => dispatch({ type: "undo" })}>Undo</button>
        <button onClick={() => dispatch({ type: "clear" })}>Clear</button>
      </div>
    </div>
  );
}`,
    css: `body {
  background: #ece7f3;
}

.weave {
  width: 100%;
  max-width: 360px;
  padding: 20px;
  border-radius: 26px;
  background: #ffffff;
}

.cloth {
  display: flex;
  height: 190px;
  overflow: hidden;
  border-radius: 14px;
  background: repeating-linear-gradient(90deg, #efeaf6 0 3px, #f8f5fc 3px 6px);
}

.cloth i {
  flex: 1;
  max-width: 34px;
  animation: weave 0.3s;
}

@keyframes weave {
  from { transform: scaleY(0); }
}

.paints {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 18px 0;
}

.paints button {
  flex: 0 1 50px;
  min-height: 0;
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 50%;
}

.keys {
  display: flex;
  gap: 10px;
}

.keys button { flex: 1; }`,
    goal: `["#ef4444", "#f59e0b", "#ef4444", "#8b5cf6", "#3b82f6", "#8b5cf6", "#f59e0b"].forEach((c) => t.click("[aria-label='" + c + "']"))`,
    checks: [
      does("`add` puts a colour at the end", `t.same(reducer({ now: ["a"], past: [] }, { type: "add", colour: "b" }), { now: ["a", "b"], past: [["a"]] })`, "New list in `now`, old list at the end of `past`."),
      does("`undo` brings back the list before", `t.same(reducer({ now: ["a", "b"], past: [[], ["a"]] }, { type: "undo" }), { now: ["a"], past: [[]] })`, "Take the last one from `past`."),
      does("`undo` with no past changes nothing", `t.same(reducer({ now: ["a"], past: [] }, { type: "undo" }), { now: ["a"], past: [] })`, "Give the state back as it is."),
      does("`clear` empties it, and can be undone", `t.click(".paints button") && t.click(t.named("Clear")) && t.all(".cloth i").length === 0 && t.click(t.named("Undo")) && t.all(".cloth i").length === 1`, "`clear` also remembers the old list."),
      does("The old state is never changed", `(() => { const old = { now: ["a"], past: [[]] }, copy = JSON.stringify(old); ["add", "undo", "clear"].forEach((type) => reducer(old, { type, colour: "z" })); return JSON.stringify(old) === copy; })()`, "Make new lists. Don't use `push` or `pop`."),
    ],
  },
  {
    id: "react-context", level: 9, title: "Reach across the page",
    ask: "The language is chosen at the top and used deep inside. Handing it through every component is tiring. Put it in a **context**. `App` provides `lang`, `Title` and `Order` read it with `useContext`, and `Page` doesn't know about it at all. The words are in `words`.",
    hints: ["`const Lang = createContext(\"en\");` stands outside all components.", "`App` wraps the page: `<Lang value={lang}><Page /></Lang>`.", "Inside: `const lang = useContext(Lang);`, and then `words[lang].title`."],
    starter: `import { createContext, useContext, useState } from "react";

const words = {
  en: { title: "Fresh every morning", order: "Order now" },
  hi: { title: "हर सुबह ताज़ा", order: "अभी मँगाएँ" },
};

function Title() {
  return <h2>{words.en.title}</h2>;
}
function Order() {
  return <button className="order">{words.en.order}</button>;
}
function Page() {
  return (
    <main className="page">
      <Title />
      <Order />
    </main>
  );
}

export default function App() {
  const [lang, setLang] = useState("en");

  return (
    <div className="bakery">
      <div className="langs">
        <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>English</button>
        <button className={lang === "hi" ? "on" : ""} onClick={() => setLang("hi")}>हिन्दी</button>
      </div>
      <Page />
    </div>
  );
}`,
    css: `body {
  background: #f7e7d0;
}

.bakery {
  width: 100%;
  max-width: 360px;
  overflow: hidden;
  border-radius: 28px;
  background: #6f3f1d;
  color: #fff7ea;
}

.langs {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  padding: 14px;
}

.langs button {
  border: 0;
  background: none;
  color: #e9cfae;
}

.langs .on {
  background: #8f5a30;
  color: #ffffff;
}

.page {
  padding: 150px 28px 30px;
  background:
    radial-gradient(74px 44px at 50% 74px, #e0a458 97%, transparent),
    repeating-linear-gradient(68deg, transparent 0 20px, #6f3f1d22 20px 24px);
}

.page h2 {
  font-size: 32px;
}

.order {
  min-height: 52px;
  margin-top: 22px;
  border: 0;
  background: #f4b860;
  color: #4a2609;
}`,
    goal: `t.click(t.named("हिन्दी"))`,
    checks: [
      does("It starts in English", `t.text("h2") === "Fresh every morning" && t.text(".order") === "Order now"`, "The state starts with `en`."),
      does("The choice reaches both places", `t.click(t.named("हिन्दी")) && t.text("h2") === "हर सुबह ताज़ा" && t.text(".order") === "अभी मँगाएँ" && t.click(t.named("English")) && t.text(".order") === "Order now"`, "Read the language with `useContext` in both."),
      uses("It travels through a context", /createContext\s*\([\s\S]*useContext\s*\(/, "Use `createContext` once and `useContext` where the language is needed."),
      uses("`Page` knows nothing about the language", /function\s+Page\s*\(\s*\)/, "`Page` gets no props."),
    ],
  },
  {
    id: "react-memo", level: 9, title: "Don't work twice",
    ask: "`rank` is slow. It should only run when the list or the search changes. Now it also runs when somebody only changes the colour of the page. Keep its result with `useMemo`. The small number shows how often it ran.",
    hints: ["`const best = useMemo(() => rank(films, text), [text]);`", "The list at the end names what the result depends on. `films` never changes, and `night` has nothing to do with it."],
    starter: `import { useMemo, useState } from "react";

const films = [
  { name: "Lagaan", votes: 92 }, { name: "Lootera", votes: 81 }, { name: "Masaan", votes: 95 },
  { name: "Swades", votes: 94 }, { name: "Queen", votes: 89 }, { name: "Barfi", votes: 86 },
];
let runs = 0;

function rank(list, text) {
  runs++; // Think of thousands of films here
  return list.filter((f) => f.name.toLowerCase().includes(text.toLowerCase())).sort((a, b) => b.votes - a.votes);
}

export default function App() {
  const [text, setText] = useState("");
  const [night, setNight] = useState(false);
  const best = rank(films, text);

  return (
    <div className={night ? "films night" : "films"}>
      <div className="top">
        <input aria-label="Search" placeholder="Search films" value={text} onChange={(e) => setText(e.target.value)} />
        <button onClick={() => setNight(!night)}>{night ? "Day" : "Night"}</button>
      </div>
      <ol>
        {best.map((f) => <li key={f.name}>{f.name}<b>{f.votes}</b></li>)}
      </ol>
      <small>Ranked: {runs}</small>
    </div>
  );
}`,
    css: `.films {
  width: 100%;
  max-width: 360px;
  padding: 18px;
  border-radius: 26px;
  background: #ffffff;
  transition: background 0.3s, color 0.3s;
}

.films.night {
  background: #17152b;
  color: #ece9ff;
}

.top {
  display: flex;
  gap: 8px;
}

.night input,
.night button {
  border-color: #3a3560;
  background: #25213f;
  color: #ece9ff;
}

.films ol {
  min-height: 330px;
  margin-top: 12px;
}

.films li {
  display: flex;
  justify-content: space-between;
  padding: 14px 8px;
  border-bottom: 1px solid #8b86a533;
}

.films b { color: #c2410c; }
.night b { color: #fdba74; }
.films small { padding: 0 8px; color: #6b7280; }
.night small { color: #a5a0c8; }`,
    goal: `t.click("button")`,
    checks: [
      does("The films are ranked", `t.same(t.all("li").map((l) => l.firstChild.data), ["Masaan", "Swades", "Lagaan", "Queen", "Barfi", "Lootera"])`, "The result of `rank` is shown as before."),
      does("A change of colour doesn't rank again", `(() => { const before = runs; t.click("button"); t.click("button"); return t.all(".night").length === 0 && runs === before; })()`, "Wrap the call in `useMemo`, and leave `night` out of its list."),
      does("A search does", `(() => { const before = runs; t.type("input", "l"); return runs === before + 1 && t.all("li").length === 2; })()`, "`text` belongs into the list at the end."),
    ],
  },
];
