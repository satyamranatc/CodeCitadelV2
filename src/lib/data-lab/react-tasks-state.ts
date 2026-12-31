import type { ReactTask } from ".";
import { does, uses } from "./js-checks";

/** Levels 4 to 6: components that remember, forms, and lists that change. */
export const REACT_STATE: ReactTask[] = [
  {
    id: "react-like", level: 4, title: "A heart that remembers",
    ask: "State is what a component remembers. Make a state `liked` that starts with `false`. A click on the heart turns it around. When it is liked, the button has the class `heart on` and the number shows `129`. Otherwise the class is `heart` and the number is `128`.",
    hints: ["`const [liked, setLiked] = useState(false);` stands inside the component, at the top.", "`onClick={() => setLiked(!liked)}`", "The number is `{liked ? 129 : 128}`."],
    starter: `import { useState } from "react";

export default function App() {
  return (
    <figure className="post">
      <div className="photo"></div>
      <figcaption>
        <span>Patalpani, after the rain</span>
        <button className="heart" aria-label="Like">♥ <b>128</b></button>
      </figcaption>
    </figure>
  );
}`,
    css: `.post {
  width: 100%;
  max-width: 360px;
  overflow: hidden;
  border-radius: 24px;
  background: #ffffff;
  box-shadow: 0 20px 44px -30px #0f172a;
}

.photo {
  height: 230px;
  background:
    radial-gradient(circle at 76% 26%, #fef9c3 0 26px, transparent 27px),
    linear-gradient(152deg, transparent 58%, #14532d 58.4%),
    linear-gradient(206deg, transparent 52%, #166534 52.4%),
    linear-gradient(168deg, transparent 46%, #4d9f6f 46.4%),
    #bae6fd;
}

.post figcaption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 14px 14px 20px;
  font-weight: 600;
}

.heart {
  flex-shrink: 0;
  border-color: transparent;
  background: #f3f4f6;
  color: #6b7280;
}

.heart.on {
  background: #ffe4e6;
  color: #e11d48;
  animation: pop 0.3s;
}

@keyframes pop {
  40% { transform: scale(1.18); }
}`,
    goal: `t.click(".heart")`,
    checks: [
      does("At first it is not liked", `t.one("button").className.trim() === "heart" && t.text("button b") === "128"`, "The state starts with `false`."),
      does("One click likes it", `t.click("button") && t.one("button").className.trim() === "heart on" && t.text("button b") === "129"`, "Change the state in `onClick`, and choose the class and the number from it."),
      does("A second click takes it back", `t.click("button") && t.click("button") && t.one("button").className.trim() === "heart" && t.text("button b") === "128"`, "`!liked` turns true into false and back."),
      uses("`liked` is a state", /useState\(/, "Use `useState`. A normal variable is forgotten, and nothing is drawn again."),
    ],
  },
  {
    id: "react-counter", level: 4, title: "How many tickets?",
    ask: "Let the two buttons change the number of tickets. It starts at `1`, never goes below `1` and never above `6`. At the end of each side the button is `disabled`. The price is `₹250` for each ticket, so the total changes too.",
    hints: ["One state is enough: the count. The total is worked out from it.", "`<button disabled={count === 1} onClick={() => setCount(count - 1)}>`"],
    starter: `import { useState } from "react";

export default function App() {
  const price = 250;

  return (
    <div className="booking">
      <h2>Lantern Festival</h2>
      <p>Saturday, 7 pm, Rajwada</p>
      <div className="stepper">
        <button aria-label="Fewer">−</button>
        <output>1</output>
        <button aria-label="More">+</button>
      </div>
      <p className="total">₹250</p>
    </div>
  );
}`,
    css: `body {
  background: #2e1065;
}

.booking {
  width: 100%;
  max-width: 320px;
  padding: 30px 26px;
  border-radius: 28px;
  background: #4c1d95;
  color: #ede9fe;
  text-align: center;
}

.booking h2 {
  color: #ffffff;
}

.stepper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 28px 0 22px;
  padding: 8px;
  border-radius: 20px;
  background: #3b1580;
}

.stepper button {
  width: 56px;
  min-height: 56px;
  padding: 0;
  border: 0;
  border-radius: 14px;
  background: #fbbf24;
  color: #2e1065;
  font-size: 26px;
}

.stepper output {
  color: #ffffff;
  font-size: 40px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.total {
  font-size: 22px;
  font-weight: 700;
  color: #fde68a;
}`,
    goal: `t.click("[aria-label=More]"); t.click("[aria-label=More]")`,
    checks: [
      does("Plus and minus change the number", `t.click("[aria-label=More]") && t.click("[aria-label=More]") && t.text("output") === "3" && t.click("[aria-label=Fewer]") && t.text("output") === "2"`, "Give each button an `onClick` that sets a new count."),
      does("The total follows", `t.text(".total") === "₹250" && t.click("[aria-label=More]") && t.text(".total") === "₹500"`, "The total is `count * price`."),
      does("It never goes below 1", `t.one("[aria-label=Fewer]").disabled && t.click("[aria-label=Fewer]") && t.text("output") === "1"`, "Switch the button off with `disabled` when the count is 1."),
      does("It never goes above 6", `[1, 2, 3, 4, 5, 6, 7, 8].every(() => t.click("[aria-label=More]")) && t.text("output") === "6" && t.one("[aria-label=More]").disabled`, "Switch the button off when the count is 6."),
    ],
  },
  {
    id: "react-lamp", level: 4, title: "Light in the room",
    ask: "The room has a lamp. When it is on, the box has the class `room lit` and the button says `Turn off`. When it is off, the class is `room` and the button says `Turn on`. It starts dark.",
    hints: ["Remember one thing only: `const [on, setOn] = useState(false);`.", "The class and the words both come from `on`."],
    starter: `import { useState } from "react";

export default function App() {
  return (
    <div className="room">
      <div className="lamp"></div>
      <button>Turn on</button>
    </div>
  );
}`,
    css: `body {
  background: #0b1020;
}

.room {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 340px;
  height: 400px;
  padding-bottom: 28px;
  border-radius: 28px;
  background: #171e33;
  transition: background 0.5s;
}

.room.lit {
  background: radial-gradient(circle at 50% 38%, #fff7d6, #fde9a8 34%, #f3c969 78%);
}

.lamp {
  position: relative;
  width: 4px;
  height: 96px;
  background: #475069;
}

.lamp::before {
  content: "";
  position: absolute;
  top: 92px;
  left: -62px;
  width: 128px;
  height: 66px;
  border-radius: 64px 64px 10px 10px;
  background: #475069;
}

.lamp::after {
  content: "";
  position: absolute;
  top: 146px;
  left: -16px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #2a3350;
}

.lit .lamp,
.lit .lamp::before { background: #7c2d12; }
.lit .lamp::after { background: #ffffff; box-shadow: 0 0 60px 26px #ffffffcc; }

.room button {
  min-width: 140px;
  border: 0;
  background: #2f3956;
  color: #e5e9f5;
}

.lit button { background: #7c2d12; color: #ffffff; }`,
    goal: `t.click("button")`,
    checks: [
      does("It starts dark", `t.one(".room").className.trim() === "room" && t.text("button") === "Turn on"`, "Start with `false`."),
      does("The button turns the light on", `t.click("button") && t.one(".room").className.trim() === "room lit" && t.text("button") === "Turn off"`, "Choose the class and the words with `on ? … : …`."),
      does("And off again", `t.click("button") && t.click("button") && t.one(".room").className.trim() === "room" && t.text("button") === "Turn on"`, "Turn the state around with `!on`."),
    ],
  },
  {
    id: "react-colour", level: 4, title: "Pick a colour",
    ask: "The shirt should have the colour that was picked. Remember the picked colour, starting with the first one. Give the box `shirt` that colour as `backgroundColor`, show its name in the `<p>`, and give the picked button the class `dot picked`. The others stay `dot`.",
    hints: ["Remember the whole colour: `const [picked, setPicked] = useState(colours[0]);`.", "Inside `map`: `onClick={() => setPicked(c)}`.", "`className={c.name === picked.name ? \"dot picked\" : \"dot\"}`"],
    starter: `import { useState } from "react";

const colours = [
  { name: "Coral", code: "#f4694c" },
  { name: "Ocean", code: "#1f6fb2" },
  { name: "Moss", code: "#5d8a4a" },
  { name: "Ink", code: "#2b2d42" },
];

export default function App() {
  return (
    <div className="shop">
      <div className="shirt"></div>
      <h2>The everyday shirt</h2>
      <p>Coral</p>
      <div className="dots">
        {colours.map((c) => (
          <button key={c.name} aria-label={c.name} className="dot" style={{ backgroundColor: c.code }}></button>
        ))}
      </div>
    </div>
  );
}`,
    css: `body {
  background: #f1ede6;
}

.shop {
  width: 100%;
  max-width: 340px;
  text-align: center;
}

.shirt {
  width: 240px;
  height: 230px;
  margin: 10px auto 26px;
  background-color: #c9c3b8;
  clip-path: polygon(31% 0, 38% 7%, 50% 10%, 62% 7%, 69% 0, 100% 17%, 89% 41%, 78% 35%, 79% 100%, 21% 100%, 22% 35%, 11% 41%, 0 17%);
  transition: background-color 0.35s;
}

.shop p {
  margin-top: 2px;
  color: #6b6459;
}

.dots {
  display: flex;
  justify-content: center;
  gap: 16px;
  margin-top: 22px;
}

.dot {
  flex-shrink: 0;
  width: 44px;
  min-height: 44px;
  padding: 0;
  border: 4px solid #f1ede6;
  border-radius: 50%;
}

.dot.picked {
  box-shadow: 0 0 0 3px #2b2d42;
}`,
    goal: `t.click("[aria-label=Ocean]")`,
    checks: [
      does("It starts with the first colour", `t.one(".shirt").style.backgroundColor === "rgb(244, 105, 76)" && t.text("p") === "Coral" && t.one("[aria-label=Coral]").className.trim() === "dot picked"`, "Start the state with `colours[0]`."),
      does("A click changes the shirt and the name", `t.click("[aria-label=Moss]") && t.one(".shirt").style.backgroundColor === "rgb(93, 138, 74)" && t.text("p") === "Moss"`, "Give every dot an `onClick`."),
      does("Only one dot is picked", `t.click("[aria-label=Ink]") && t.all(".dot.picked").length === 1 && t.one("[aria-label=Ink]").className.trim() === "dot picked"`, "Compare the dot's name with the picked one."),
    ],
  },
  {
    id: "react-updates", level: 4, title: "Three at once",
    ask: "This button should add 3 points, one after another. It calls `setPoints(points + 1)` three times, and still only one point is added. Every call sees the old number. Fix it by handing over a **function** that gets the newest number.",
    hints: ["`setPoints((p) => p + 1)` asks React for the newest value each time.", "Do that in all three lines."],
    starter: `import { useState } from "react";

export default function App() {
  const [points, setPoints] = useState(0);

  function addThree() {
    setPoints(points + 1);
    setPoints(points + 1);
    setPoints(points + 1);
  }

  return (
    <div className="score">
      <p className="points">{points}</p>
      <p>points for your team</p>
      <button onClick={addThree}>Add 3</button>
    </div>
  );
}`,
    css: `body {
  background: #052e2b;
}

.score {
  width: 100%;
  max-width: 300px;
  padding: 36px 24px 28px;
  border-radius: 30px;
  background: #0a4a45;
  color: #a7f3d0;
  text-align: center;
}

.points {
  color: #ffffff;
  font-size: 120px;
  font-weight: 800;
  line-height: 1;
  letter-spacing: -0.05em;
  font-variant-numeric: tabular-nums;
}

.score button {
  width: 100%;
  min-height: 54px;
  margin-top: 30px;
  border: 0;
  border-radius: 16px;
  background: #34d399;
  color: #052e2b;
}`,
    goal: `t.click("button"); t.click("button")`,
    checks: [
      does("One click adds 3", `t.click("button") && t.text(".points") === "3"`, "Hand over a function: `(p) => p + 1`."),
      does("Two clicks add 6", `t.click("button") && t.click("button") && t.text(".points") === "6"`, "Every click adds three."),
      uses("The new value is worked out from the newest one", /setPoints\s*\(\s*(?:\(\s*\w+\s*\)|\w+)\s*=>/, "`setPoints(points + 3)` would work here too, but this question is about the other way. Use `setPoints((p) => …)`."),
    ],
  },
  {
    id: "react-slides", level: 4, title: "Next, and around again",
    ask: "Show one place at a time. `Next` goes one further, and after the last place it starts again with the first. `Back` goes the other way, and before the first comes the last. The small dots have the class `on` for the place you are at.",
    hints: ["Remember only the position, `at`. The place is `places[at]`.", "`(at + 1) % places.length` comes back to 0 by itself.", "Going back: `(at - 1 + places.length) % places.length`."],
    starter: `import { useState } from "react";

const places = [
  { name: "Mandu", text: "A palace between two lakes", sky: "#f59e6c", hill: "#8a3b12" },
  { name: "Pachmarhi", text: "Green hills and cold mornings", sky: "#a7d8c9", hill: "#1f5f4a" },
  { name: "Orchha", text: "Old stone by a slow river", sky: "#f6d28b", hill: "#8a6a1f" },
];

export default function App() {
  const place = places[0];

  return (
    <section className="slides">
      <div className="view" style={{ "--sky": place.sky, "--hill": place.hill }}>
        <h2>{place.name}</h2>
        <p>{place.text}</p>
      </div>
      <div className="bar">
        <button>Back</button>
        <span className="dots">
          {places.map((p) => <i key={p.name} className=""></i>)}
        </span>
        <button>Next</button>
      </div>
    </section>
  );
}`,
    css: `.slides {
  width: 100%;
  max-width: 420px;
  overflow: hidden;
  border-radius: 26px;
  background: #ffffff;
}

.view {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  height: 280px;
  padding: 24px;
  color: #ffffff;
  background:
    radial-gradient(circle at 74% 30%, #ffffffcc 0 30px, transparent 31px),
    radial-gradient(120% 70% at 18% 108%, var(--hill) 70%, transparent 70.4%),
    radial-gradient(110% 72% at 92% 112%, var(--hill) 70%, transparent 70.4%),
    var(--sky);
}

.view h2 {
  font-size: 34px;
}

.bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px;
}

.dots {
  display: flex;
  gap: 8px;
}

.dots i {
  width: 9px;
  height: 9px;
  border-radius: 5px;
  background: #d1d5db;
  transition: width 0.25s;
}

.dots .on {
  width: 26px;
  background: #111827;
}`,
    goal: `t.click(t.named("Next"))`,
    checks: [
      does("`Next` shows the next place", `t.click(t.named("Next")) && t.text("h2") === "Pachmarhi" && t.text(".view p") === "Green hills and cold mornings"`, "Remember the position and add 1."),
      does("After the last comes the first", `[1, 2, 3].every(() => t.click(t.named("Next"))) && t.text("h2") === "Mandu"`, "Use `%` with the length of the list."),
      does("`Back` from the first shows the last", `t.click(t.named("Back")) && t.text("h2") === "Orchha" && t.click(t.named("Back")) && t.text("h2") === "Pachmarhi"`, "Add the length before you take the rest, or `-1 % 3` stays below 0."),
      does("The right dot is on", `t.click(t.named("Next")) && t.same(t.all(".dots i").map((i) => i.className.trim()), ["", "on", ""])`, "`map` also gives you the position: `places.map((p, i) => …)`."),
    ],
  },

  {
    id: "react-type", level: 5, title: "A badge that writes itself",
    ask: "What somebody types should appear on the badge at once. Remember the name in a state, give it to the field as `value`, and change it in `onChange`. While the field is empty, the badge says `Your name`.",
    hints: ["`<input value={name} onChange={(e) => setName(e.target.value)} />`", "`{name || \"Your name\"}` shows the second one while the first is empty."],
    starter: `import { useState } from "react";

export default function App() {
  return (
    <>
      <div className="badge">
        <small>Hello, I am</small>
        <strong>Your name</strong>
      </div>
      <input aria-label="Name" placeholder="Type your name" />
    </>
  );
}`,
    css: `body {
  background: #fde8e8;
}

.badge {
  width: 100%;
  max-width: 340px;
  overflow: hidden;
  border-radius: 24px;
  background: #c81e1e;
  color: #ffffff;
  text-align: center;
  box-shadow: 0 24px 44px -30px #7f1d1d;
}

.badge small {
  display: block;
  padding: 18px 0 14px;
  font-size: 18px;
  font-weight: 600;
}

.badge strong {
  display: grid;
  place-items: center;
  min-height: 132px;
  margin-bottom: 22px;
  padding: 10px 20px;
  background: #ffffff;
  color: #111827;
  font-family: "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive;
  font-size: 40px;
  line-height: 1.1;
  overflow-wrap: anywhere;
}

input {
  max-width: 340px;
}`,
    goal: `t.type("input", "Satya")`,
    checks: [
      does("What is typed appears on the badge", `t.type("input", "Meera") && t.text("strong") === "Meera"`, "Change the state in `onChange` and show it in the `<strong>`."),
      does("An empty field shows `Your name`", `t.text("strong") === "Your name" && t.type("input", "A") && t.type("input", "") && t.text("strong") === "Your name"`, "Use `||` for the words that stand in."),
      does("The field shows the state", `t.type("input", "Dev") && t.value("input") === "Dev" && !t.warned("onChange")`, "Give the field `value={name}` too."),
    ],
  },
  {
    id: "react-limit", level: 5, title: "Only 80 letters",
    ask: "A short post may have 80 letters. Show how many are **left** in the small text, such as `72 left`. When there are more than 80, the small text has the class `left over`, otherwise `left`. The button is `disabled` when the text is empty or too long.",
    hints: ["Only the text is a state. The rest is worked out: `const left = 80 - text.length;`.", "`disabled={text === \"\" || left < 0}`"],
    starter: `import { useState } from "react";

export default function App() {
  return (
    <div className="write">
      <textarea aria-label="Post" rows="4" placeholder="What did you learn today?"></textarea>
      <div className="foot">
        <small className="left">80 left</small>
        <button>Post</button>
      </div>
    </div>
  );
}`,
    css: `.write {
  width: 100%;
  max-width: 420px;
  padding: 16px;
  border: 1px solid #e2e5ea;
  border-radius: 22px;
  background: #ffffff;
}

.write textarea {
  display: block;
  border: 0;
  padding: 6px 8px;
  font-size: 20px;
  line-height: 1.4;
  resize: none;
  outline: 0;
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  padding: 12px 0 0 8px;
  border-top: 1px solid #eef0f3;
}

.left {
  font-size: 15px;
  color: #6b7280;
  font-variant-numeric: tabular-nums;
}

.left.over {
  color: #dc2626;
  font-weight: 700;
}

.foot button {
  border: 0;
  border-radius: 22px;
  background: #1d4ed8;
  color: #ffffff;
}`,
    goal: `t.type("textarea", "Today I made a component that remembers things.")`,
    checks: [
      does("It counts what is left", `t.text("small") === "80 left" && t.type("textarea", "Hello") && t.text("small") === "75 left"`, "80 minus the length of the text."),
      does("Too long is red", `t.type("textarea", "x".repeat(83)) && t.text("small") === "-3 left" && t.one("small").className.trim() === "left over"`, "Add the class `over` when less than 0 are left."),
      does("Exactly 80 is still fine", `t.type("textarea", "x".repeat(80)) && t.one("small").className.trim() === "left" && !t.one("button").disabled`, "0 left is not too long."),
      does("The button is off for an empty or too long text", `t.one("button").disabled && t.type("textarea", "x".repeat(81)) && t.one("button").disabled && t.type("textarea", "ok") && !t.one("button").disabled`, "Two reasons, joined with `||`."),
    ],
  },
  {
    id: "react-tip", level: 5, title: "Split the bill",
    ask: "Two sliders: the tip in percent, and how many people pay. The bill is `₹1200`. Show the chosen values in `.tip` as `10%` and in `.people` as `4`. The large number is what **each** person pays, rounded with `Math.round`. It starts with 10% and 4 people.",
    hints: ["What a field gives you is always text. Turn it into a number: `Number(e.target.value)`.", "`Math.round((bill * (1 + tip / 100)) / people)`"],
    starter: `import { useState } from "react";

export default function App() {
  const bill = 1200;

  return (
    <div className="split">
      <p>Each person pays</p>
      <p className="each">₹0</p>
      <label>
        Tip <b className="tip">10%</b>
        <input type="range" aria-label="Tip" min="0" max="30" step="5" />
      </label>
      <label>
        People <b className="people">4</b>
        <input type="range" aria-label="People" min="1" max="10" />
      </label>
    </div>
  );
}`,
    css: `body {
  background: #ecfdf5;
}

.split {
  width: 100%;
  max-width: 340px;
  padding: 28px 26px 30px;
  border-radius: 28px;
  background: #ffffff;
  box-shadow: 0 24px 48px -36px #064e3b;
}

.split p {
  color: #57706a;
}

.split .each {
  margin-bottom: 22px;
  color: #065f46;
  font-size: 64px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}

.split label {
  display: block;
  margin-top: 18px;
  font-weight: 600;
}

.split b {
  float: right;
  color: #047857;
}

.split input {
  width: 100%;
  height: 28px;
  margin-top: 6px;
  accent-color: #059669;
}`,
    goal: `t.type("[aria-label=Tip]", "15")`,
    checks: [
      does("It starts with 10% and 4 people, so `₹330`", `t.text(".each") === "₹330" && t.value("[aria-label=Tip]") === "10" && t.value("[aria-label=People]") === "4"`, "1200 and 10% more is 1320. Divided by 4 that is 330."),
      does("The tip changes the number", `t.type("[aria-label=Tip]", "25") && t.text(".tip") === "25%" && t.text(".each") === "₹375"`, "Change the state in `onChange`."),
      does("The people change it too", `t.type("[aria-label=People]", "7") && t.text(".people") === "7" && t.text(".each") === "₹189"`, "Round the result with `Math.round`."),
      does("Both work together", `t.type("[aria-label=Tip]", "0") && t.type("[aria-label=People]", "10") && t.text(".each") === "₹120"`, "Use both states in one calculation."),
    ],
  },
  {
    id: "react-pizza", level: 5, title: "Build a pizza",
    ask: "The size costs what stands in `sizes`, and extra cheese costs `₹50` more. Remember the size and whether cheese is ticked. Show the price in the button, such as `Order for ₹249`. When cheese is ticked, the pizza has the class `pizza cheesy`, otherwise `pizza`.",
    hints: ["A `<select>` works like a text field: `value` and `onChange`.", "For a box to tick it is `checked={cheese}` and `e.target.checked`.", "`const price = sizes[size] + (cheese ? 50 : 0);`"],
    starter: `import { useState } from "react";

const sizes = { small: 199, medium: 349, large: 499 };

export default function App() {
  return (
    <div className="order">
      <div className="pizza"></div>
      <label>
        Size
        <select>
          <option value="small">Small</option>
          <option value="medium">Medium</option>
          <option value="large">Large</option>
        </select>
      </label>
      <label className="tick">
        <input type="checkbox" />
        Extra cheese
      </label>
      <button>Order for ₹199</button>
    </div>
  );
}`,
    css: `body {
  background: #fff4e3;
}

.order {
  width: 100%;
  max-width: 320px;
}

.pizza {
  width: 220px;
  height: 220px;
  margin: 0 auto 26px;
  border: 16px solid #d08a3e;
  border-radius: 50%;
  background:
    radial-gradient(circle at 32% 30%, #a61e1e 0 17px, transparent 18px),
    radial-gradient(circle at 68% 36%, #a61e1e 0 17px, transparent 18px),
    radial-gradient(circle at 40% 70%, #a61e1e 0 17px, transparent 18px),
    radial-gradient(circle at 74% 72%, #a61e1e 0 15px, transparent 16px),
    #e2572b;
  transition: background-color 0.4s;
}

.pizza.cheesy {
  background-color: #fbc94a;
}

.order label {
  display: block;
  margin-bottom: 14px;
  font-weight: 600;
}

.order select {
  margin-top: 6px;
}

.order .tick {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
}

.tick input {
  width: 22px;
  height: 22px;
  accent-color: #c2410c;
}

.order button {
  width: 100%;
  min-height: 54px;
  border: 0;
  border-radius: 16px;
  background: #c2410c;
  color: #ffffff;
}`,
    goal: `t.type("select", "medium"); t.click("input")`,
    checks: [
      does("It starts small and without cheese", `t.text("button") === "Order for ₹199" && t.value("select") === "small" && t.one(".pizza").className.trim() === "pizza"`, "Start with `\"small\"` and `false`."),
      does("The size changes the price", `t.type("select", "large") && t.text("button") === "Order for ₹499"`, "Look the price up: `sizes[size]`."),
      does("Cheese adds ₹50 and shows on the pizza", `t.click("input") && t.text("button") === "Order for ₹249" && t.one(".pizza").className.trim() === "pizza cheesy"`, "Use `e.target.checked`."),
      does("Both work together, and cheese can go again", `t.click("input") && t.type("select", "medium") && t.text("button") === "Order for ₹399" && t.click("input") && t.text("button") === "Order for ₹349"`, "Work the price out from both states."),
    ],
  },
  {
    id: "react-fields", level: 5, title: "One state for the whole form",
    ask: "Three fields, one state: an object with `from`, `to` and `date`. Every field has a `name`, so **one** function `change` can serve all of them. It copies the old object and changes only the field that was typed in. The sentence below shows all three.",
    hints: ["`e.target.name` tells which field it was.", "`setTrip({ ...trip, [e.target.name]: e.target.value });`", "Each field gets `value={trip.from}` and so on, and `onChange={change}`."],
    starter: `import { useState } from "react";

export default function App() {
  const [trip, setTrip] = useState({ from: "Indore", to: "", date: "" });

  function change(e) {
    // Copy the old trip and change one field
  }

  return (
    <form className="trip">
      <label>From <input name="from" /></label>
      <label>To <input name="to" /></label>
      <label>Date <input name="date" type="date" /></label>
      <p className="sum">{trip.from} to {trip.to || "…"}, {trip.date || "any day"}</p>
    </form>
  );
}`,
    css: `body {
  background: #e8f0fe;
}

.trip {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  width: 100%;
  max-width: 400px;
  padding: 24px;
  border-radius: 24px;
  background: #ffffff;
}

.trip label {
  font-size: 14px;
  font-weight: 600;
  color: #46526a;
}

.trip label:nth-child(3) {
  grid-column: 1 / -1;
}

.trip input {
  margin-top: 5px;
  color: #111827;
  font-size: 16px;
}

.sum {
  grid-column: 1 / -1;
  padding: 15px 18px;
  border-radius: 14px;
  background: #1a56db;
  color: #ffffff;
  font-weight: 600;
}`,
    goal: `t.type("[name=to]", "Udaipur"); t.type("[name=date]", "2027-01-15")`,
    checks: [
      does("The first field already says `Indore`", `t.value("[name=from]") === "Indore"`, "Give every field its `value` from `trip`."),
      does("Every field changes its own part", `t.type("[name=to]", "Goa") && t.type("[name=date]", "2027-02-01") && t.text(".sum") === "Indore to Goa, 2027-02-01"`, "Use `[e.target.name]` in square brackets as the name inside the object."),
      does("The other fields stay as they are", `t.type("[name=from]", "Ujjain") && t.type("[name=to]", "Puri") && t.value("[name=from]") === "Ujjain" && t.text(".sum") === "Ujjain to Puri, any day"`, "Copy the old object first: `{ ...trip, … }`."),
      uses("One function serves all of them", /\[\s*(?:e|event|ev|evt)?\.?(?:target\.)?name\s*\]\s*:/, "Write `[e.target.name]: e.target.value`."),
    ],
  },
  {
    id: "react-submit", level: 5, title: "Send the form",
    ask: "When the form is sent, look at the email. Without an `@` show `<p className=\"error\">Please check the email</p>` under the field. With one, show `<p className=\"done\">Thank you. We wrote to asha@mail.in</p>` in place of the form, with the email that was typed. Don't let the page load again.",
    hints: ["`<form onSubmit={send}>` also answers the Enter key.", "The first line of `send` is `e.preventDefault();`.", "Two more states help: `error` and `sent`. Both start with `false`."],
    starter: `import { useState } from "react";

export default function App() {
  const [email, setEmail] = useState("");

  return (
    <section className="letter">
      <h2>One small lesson, every Monday</h2>
      <form>
        <input aria-label="Email" placeholder="you@mail.in" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button>Send it to me</button>
      </form>
    </section>
  );
}`,
    css: `body {
  background: #faf5ff;
}

.letter {
  width: 100%;
  max-width: 400px;
  padding: 36px 28px 30px;
  border-radius: 28px;
  background: #581c87;
  color: #ffffff;
}

.letter h2 {
  margin-bottom: 22px;
  font-size: 28px;
}

.letter input {
  min-height: 52px;
  border: 0;
  color: #111827;
}

.letter button {
  width: 100%;
  min-height: 52px;
  margin-top: 10px;
  border: 0;
  background: #f0abfc;
  color: #4a044e;
}

.error {
  margin-top: 8px;
  color: #fecdd3;
  font-weight: 600;
}

.done {
  padding: 18px 20px;
  border-radius: 16px;
  background: #6b21a8;
  font-size: 18px;
  overflow-wrap: anywhere;
}`,
    goal: `t.type("input", "asha"); t.send()`,
    checks: [
      does("Nothing is shown before it is sent", `t.all(".error, .done").length === 0 && t.type("input", "asha") && t.all(".error").length === 0`, "Look at the email in `onSubmit`, not while typing."),
      does("Without an `@` it says so", `t.type("input", "asha") && t.send() && t.text(".error") === "Please check the email" && t.all("form").length === 1`, "Use `email.includes(\"@\")`."),
      does("A good email says thank you", `t.type("input", "dev@mail.in") && t.send() && t.text(".done") === "Thank you. We wrote to dev@mail.in" && t.all("form").length === 0`, "Show either the form or the thank you."),
      does("After a mistake it can still be sent", `t.type("input", "dev") && t.send() && t.type("input", "dev@x.in") && t.send() && t.all(".error").length === 0 && t.all(".done").length === 1`, "The second try looks at the email again."),
      does("The page doesn't load again", `t.type("input", "a@b.c") && t.send() && !t.left`, "Call `e.preventDefault()`."),
    ],
  },
  {
    id: "react-password", level: 5, title: "How strong is it?",
    ask: "A password gets one point for each of these: 8 letters or more, a digit, and a capital letter. The box `meter` has the class `meter s0`, `meter s1`, `meter s2` or `meter s3`, and `.word` says `Too weak`, `Weak`, `Good` or `Strong`. The button shows and hides the password, and its words change between `Show` and `Hide`.",
    hints: ["Count with a list: `[a, b, c].filter(Boolean).length`.", "`/\\d/.test(text)` finds a digit, `/[A-Z]/.test(text)` a capital letter.", "The field has `type={shown ? \"text\" : \"password\"}`."],
    starter: `import { useState } from "react";

const words = ["Too weak", "Weak", "Good", "Strong"];

export default function App() {
  return (
    <div className="lock">
      <h2>New password</h2>
      <div className="field">
        <input type="password" aria-label="Password" />
        <button type="button">Show</button>
      </div>
      <div className="meter s0"><i></i><i></i><i></i></div>
      <p className="word">Too weak</p>
    </div>
  );
}`,
    css: `body {
  background: #e7e9ee;
}

.lock {
  width: 100%;
  max-width: 360px;
  padding: 28px 24px;
  border-radius: 24px;
  background: #ffffff;
}

.field {
  position: relative;
  margin: 18px 0 14px;
}

.field input {
  min-height: 52px;
  padding-right: 84px;
}

.field button {
  position: absolute;
  top: 5px;
  right: 5px;
  border: 0;
  background: #eef0f4;
}

.meter {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
}

.meter i {
  height: 8px;
  border-radius: 4px;
  background: #e2e5ea;
  transition: background 0.25s;
}

.s1 i:nth-child(1) { background: #ef4444; }
.s2 i:nth-child(-n + 2) { background: #f59e0b; }
.s3 i { background: #16a34a; }

.word {
  margin-top: 10px;
  color: #4b5563;
  font-weight: 600;
}`,
    goal: `t.type("input", "mango2027"); t.click("button")`,
    checks: [
      does("An empty field is too weak", `t.one(".meter").className.trim() === "meter s0" && t.text(".word") === "Too weak"`, "No rule is kept, so there are 0 points."),
      does("Each rule gives one point", `t.same(["abc", "abc1", "Abc1", "Abcdefg1"].map((p) => t.type("input", p) && t.text(".word")), ["Too weak", "Weak", "Good", "Strong"])`, "Eight letters or more, a digit, a capital letter."),
      does("The meter shows the same", `t.type("input", "longenough") && t.one(".meter").className.trim() === "meter s1" && t.type("input", "Longenough2") && t.one(".meter").className.trim() === "meter s3"`, "The class is `\"meter s\" + points`."),
      does("The button shows and hides", `t.one("input").type === "password" && t.click("button") && t.one("input").type === "text" && t.text("button") === "Hide" && t.click("button") && t.one("input").type === "password" && t.text("button") === "Show"`, "Change the `type` of the field."),
    ],
  },

  {
    id: "react-add", level: 6, title: "Add to the list",
    ask: "Pressing `Add` puts what was typed at the end of the list and empties the field. Spaces alone are not added. React only draws again when it gets a **new** array, so don't use `push`.",
    hints: ["`setItems([...items, text])` makes a new array with one more.", "`if (!text.trim()) return;` stops for spaces."],
    starter: `import { useState } from "react";

export default function App() {
  const [items, setItems] = useState(["Milk", "Bread"]);
  const [text, setText] = useState("");

  function add(e) {
    e.preventDefault();
  }

  return (
    <div className="note">
      <h2>Shopping</h2>
      <ul>
        {items.map((item, i) => <li key={i}>{item}</li>)}
      </ul>
      <form onSubmit={add}>
        <input aria-label="New item" placeholder="What else?" value={text} onChange={(e) => setText(e.target.value)} />
        <button>Add</button>
      </form>
    </div>
  );
}`,
    css: `body {
  background: #dfe7dc;
}

.note {
  width: 100%;
  max-width: 340px;
  padding: 26px 24px 20px;
  border-radius: 6px 6px 26px 6px;
  background: #fffbe0;
  box-shadow: 0 20px 34px -26px #3f4a1c;
}

.note ul {
  margin: 14px 0 20px;
}

.note li {
  padding: 11px 2px;
  border-bottom: 1px solid #e9dfa6;
  animation: drop 0.25s;
}

@keyframes drop {
  from { opacity: 0; transform: translateY(-8px); }
}

.note form {
  display: flex;
  gap: 8px;
}

.note input {
  border-color: #e0d48f;
}

.note button {
  border: 0;
  background: #4d6b2f;
  color: #ffffff;
}`,
    goal: `t.type("input", "Mangoes"); t.send()`,
    checks: [
      does("A new item comes last", `t.type("input", "Eggs") && t.send() && t.same(t.texts("li"), ["Milk", "Bread", "Eggs"])`, "Make a new array: `[...items, text]`."),
      does("The field is empty again", `t.type("input", "Eggs") && t.send() && t.value("input") === ""`, "Set the text back to `\"\"`."),
      does("Spaces are not added", `t.type("input", "   ") && t.send() && t.all("li").length === 2 && t.send() && t.all("li").length === 2`, "Look at `text.trim()` first."),
      does("Two in a row work", `t.type("input", "A") && t.send() && t.type("input", "B") && t.send() && t.same(t.texts("li"), ["Milk", "Bread", "A", "B"])`, "Copy the old items every time."),
    ],
  },
  {
    id: "react-remove", level: 6, title: "Take one out",
    ask: "The cross on each tag removes that tag, and only that one. When none is left, show `<p className=\"none\">No filters</p>` instead of the list.",
    hints: ["`filter` keeps what you want to keep: everything whose id is another one.", "`setTags(tags.filter((t) => t.id !== tag.id))`"],
    starter: `import { useState } from "react";

export default function App() {
  const [tags, setTags] = useState([
    { id: 1, name: "Under ₹500" },
    { id: 2, name: "Cotton" },
    { id: 3, name: "Blue" },
    { id: 4, name: "Size M" },
  ]);

  return (
    <div className="filters">
      <h3>Your filters</h3>
      <ul>
        {tags.map((tag) => (
          <li key={tag.id}>
            {tag.name}
            <button aria-label={"Remove " + tag.name}>×</button>
          </li>
        ))}
      </ul>
    </div>
  );
}`,
    css: `.filters {
  width: 100%;
  max-width: 400px;
  padding: 24px;
  border-radius: 22px;
  background: #ffffff;
}

.filters ul {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 14px;
}

.filters li {
  display: flex;
  align-items: center;
  padding-left: 16px;
  border-radius: 24px;
  background: #e0e7ff;
  color: #312e81;
  font-weight: 600;
}

.filters button {
  width: 44px;
  min-height: 44px;
  padding: 0 4px 2px 0;
  border: 0;
  border-radius: 50%;
  background: none;
  color: #4f46e5;
  font-size: 22px;
}

.filters button:hover {
  background: #c7d2fe;
}

.none {
  margin-top: 12px;
  color: #6b7280;
}`,
    goal: "",
    checks: [
      does("The cross removes its own tag", `t.click("[aria-label='Remove Cotton']") && t.same(t.texts("li").map((x) => x.replace("×", "")), ["Under ₹500", "Blue", "Size M"])`, "Keep every tag whose `id` is another one."),
      does("More can go, one after another", `t.click("[aria-label='Remove Size M']") && t.click("[aria-label='Remove Under ₹500']") && t.all("li").length === 2`, "Each click works on the newest list."),
      does("With none left it says so", `t.all("li").length === 4 && [1, 2, 3, 4].every(() => t.click("li button")) && t.text(".none") === "No filters"`, "Look at `tags.length === 0`."),
    ],
  },
  {
    id: "react-done", level: 6, title: "Tick it off",
    ask: "A click on a habit turns its `done` around. Only that habit changes. The bar on top shows how many are done, such as `1 of 4`, and the box `fill` gets that share as its `width`, such as `25%`.",
    hints: ["`map` makes a new list where one thing is different.", "`habits.map((h) => (h.id === id ? { ...h, done: !h.done } : h))`", "Work out the number from the list. It needs no state of its own."],
    starter: `import { useState } from "react";

export default function App() {
  const [habits, setHabits] = useState([
    { id: 1, name: "Walk for 20 minutes", done: true },
    { id: 2, name: "Read ten pages", done: false },
    { id: 3, name: "Practise the sitar", done: false },
    { id: 4, name: "Sleep before eleven", done: false },
  ]);

  return (
    <div className="day">
      <p className="count">0 of 4</p>
      <div className="bar"><div className="fill"></div></div>
      {habits.map((h) => (
        <button key={h.id} className={h.done ? "habit done" : "habit"}>
          {h.name}
        </button>
      ))}
    </div>
  );
}`,
    css: `body {
  background: #fdf6ee;
}

.day {
  width: 100%;
  max-width: 360px;
}

.count {
  font-size: 34px;
  font-weight: 700;
  letter-spacing: -0.03em;
}

.bar {
  height: 10px;
  margin: 10px 0 22px;
  overflow: hidden;
  border-radius: 5px;
  background: #f1e2cf;
}

.fill {
  width: 0;
  height: 100%;
  border-radius: 5px;
  background: #ea7317;
  transition: width 0.35s;
}

.habit {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  min-height: 62px;
  margin-bottom: 10px;
  padding: 0 18px;
  border: 0;
  border-radius: 18px;
  background: #ffffff;
  text-align: left;
}

.habit::before {
  content: "";
  flex-shrink: 0;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 2px solid #d9c7b0;
  border-radius: 50%;
}

.habit.done {
  background: #fbe6d1;
  color: #9a5b1c;
  text-decoration: line-through;
}

.habit.done::before {
  content: "✓";
  border-color: #ea7317;
  background: #ea7317;
  color: #ffffff;
}`,
    goal: `t.click(".habit:nth-of-type(2)")`,
    checks: [
      does("A click turns one habit around", `t.click(t.named("Practise the sitar")) && t.same(t.all(".habit").map((h) => h.className.trim()), ["habit done", "habit", "habit done", "habit"])`, "Change only the one whose `id` was clicked."),
      does("A done one can be taken back", `t.click(t.named("Walk for 20 minutes")) && t.all(".done").length === 0`, "`done: !h.done`"),
      does("The number is right", `t.text(".count") === "1 of 4" && t.click(t.named("Read ten pages")) && t.text(".count") === "2 of 4"`, "Count with `habits.filter((h) => h.done).length`."),
      does("The bar is as wide as the share", `t.one(".fill").style.width === "25%" && t.click(t.named("Read ten pages")) && t.click(t.named("Practise the sitar")) && t.one(".fill").style.width === "75%"`, "Done, divided by all, times 100, and the percent sign."),
    ],
  },
  {
    id: "react-quantity", level: 6, title: "More of this, less of that",
    ask: "Plus and minus change the `count` of one thing in the cart. When a count reaches `0`, the thing leaves the cart. The total below is always right, and the button is `disabled` when the cart is empty.",
    hints: ["Write one function for both: `change(id, by)`, with `by` as 1 or -1.", "First change with `map`, then throw out the empty ones with `filter((x) => x.count > 0)`."],
    starter: `import { useState } from "react";

export default function App() {
  const [cart, setCart] = useState([
    { id: "tea", name: "Assam tea", price: 180, count: 2 },
    { id: "honey", name: "Forest honey", price: 320, count: 1 },
  ]);

  return (
    <div className="cart">
      <ul>
        {cart.map((x) => (
          <li key={x.id}>
            <div><strong>{x.name}</strong><small>₹{x.price}</small></div>
            <button aria-label={"Less " + x.id}>−</button>
            <b>{x.count}</b>
            <button aria-label={"More " + x.id}>+</button>
          </li>
        ))}
      </ul>
      <p className="total">Total <strong>₹0</strong></p>
      <button className="pay">Pay</button>
    </div>
  );
}`,
    css: `body {
  background: #eef2ee;
}

.cart {
  width: 100%;
  max-width: 380px;
  padding: 12px 22px 22px;
  border-radius: 24px;
  background: #ffffff;
}

.cart li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 0;
  border-bottom: 1px solid #edf0ed;
}

.cart li div { flex: 1; }
.cart small { display: block; color: #64706a; font-size: 14px; }

.cart li button {
  flex-shrink: 0;
  width: 44px;
  min-height: 44px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #e6f0e8;
  color: #1f5132;
  font-size: 20px;
}

.cart b {
  min-width: 22px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.total {
  display: flex;
  justify-content: space-between;
  padding: 20px 0 16px;
}

.total strong { font-size: 24px; }

.pay {
  width: 100%;
  min-height: 54px;
  border: 0;
  border-radius: 16px;
  background: #1f5132;
  color: #ffffff;
}`,
    goal: `t.click("[aria-label='More honey']")`,
    checks: [
      does("The total is right at the start", `t.text(".total strong") === "₹680"`, "Add up price times count of everything."),
      does("Plus and minus change one thing", `t.click("[aria-label='More honey']") && t.same(t.texts("li b"), ["2", "2"]) && t.click("[aria-label='Less tea']") && t.same(t.texts("li b"), ["1", "2"]) && t.text(".total strong") === "₹820"`, "Copy the thing and change only its `count`."),
      does("At 0 it leaves the cart", `t.click("[aria-label='Less honey']") && t.all("li").length === 1 && t.text(".total strong") === "₹360"`, "Keep only what has a count above 0."),
      does("An empty cart can't be paid", `!t.one(".pay").disabled && t.click("[aria-label='Less honey']") && t.click("[aria-label='Less tea']") && t.click("[aria-label='Less tea']") && t.all("li").length === 0 && t.text(".total strong") === "₹0" && t.one(".pay").disabled`, "Switch the button off when `cart.length` is 0."),
    ],
  },
  {
    id: "react-rename", level: 6, title: "Change a name in place",
    ask: "A click on `Rename` turns the name of that folder into a field, with the old name in it. `Save` keeps what was typed and shows the text again. Only one folder is open at a time.",
    hints: ["Remember **which** one is open: `const [editing, setEditing] = useState(null);` holds an id.", "Remember what is typed: `const [text, setText] = useState(\"\");`. Fill it when `Rename` is pressed.", "`Save` makes a new list with `map`, and sets `editing` back to `null`."],
    starter: `import { useState } from "react";

export default function App() {
  const [folders, setFolders] = useState([
    { id: 1, name: "Photos" },
    { id: 2, name: "College" },
    { id: 3, name: "Music" },
  ]);

  return (
    <ul className="folders">
      {folders.map((f) => (
        <li key={f.id}>
          <span>{f.name}</span>
          <button>Rename</button>
        </li>
      ))}
    </ul>
  );
}`,
    css: `body {
  background: #e3edf7;
}

.folders {
  width: 100%;
  max-width: 400px;
}

.folders li {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 72px;
  margin-bottom: 10px;
  padding: 0 14px 0 20px;
  border-radius: 18px;
  background: #ffffff;
}

.folders li::before {
  content: "";
  flex-shrink: 0;
  width: 38px;
  height: 28px;
  border-radius: 3px 7px 7px 7px;
  background: #4d9de0;
  box-shadow: inset 0 7px 0 #2f7fc4;
}

.folders span {
  flex: 1;
  font-weight: 600;
}

.folders input {
  flex: 1;
  min-width: 0;
}

.folders button {
  flex-shrink: 0;
  border: 0;
  background: #eaf3fb;
  color: #1f5f99;
}`,
    goal: `t.click("li:nth-child(2) button")`,
    checks: [
      does("`Rename` opens a field with the old name", `t.click("li:nth-child(2) button") && t.value("li:nth-child(2) input") === "College" && t.text("li:nth-child(2) button") === "Save"`, "Show an `<input>` in place of the `<span>` when `editing === f.id`."),
      does("Only one folder is open", `t.click("li:nth-child(1) button") && t.click("li:nth-child(3) button") && t.all("input").length === 1 && t.value("input") === "Music"`, "One state holds the id of the open one."),
      does("`Save` keeps the new name", `t.click("li:nth-child(1) button") && t.type("input", "Holidays") && t.click("li:nth-child(1) button") && t.all("input").length === 0 && t.same(t.texts("span"), ["Holidays", "College", "Music"])`, "Change the name of that one folder with `map`, then close it."),
    ],
  },
  {
    id: "react-search", level: 6, title: "Find it while you type",
    ask: "Show only the books whose title **or** writer has the typed letters in it. Large and small letters don't matter. When nothing fits, show `<p className=\"none\">No book for “xyz”</p>` with what was typed.",
    hints: ["Only the typed text is a state. The shorter list is worked out each time.", "Join title and writer, make both sides small with `toLowerCase()`, and ask with `includes`."],
    starter: `import { useState } from "react";

const books = [
  { id: 1, title: "Godaan", by: "Premchand" },
  { id: 2, title: "Malgudi Days", by: "R. K. Narayan" },
  { id: 3, title: "The Guide", by: "R. K. Narayan" },
  { id: 4, title: "Gitanjali", by: "Rabindranath Tagore" },
];

export default function App() {
  return (
    <div className="shelf">
      <input aria-label="Search" placeholder="Title or writer" />
      <ul>
        {books.map((b) => (
          <li key={b.id}><strong>{b.title}</strong><small>{b.by}</small></li>
        ))}
      </ul>
    </div>
  );
}`,
    css: `body {
  background: #f4ece1;
}

.shelf {
  width: 100%;
  max-width: 380px;
}

.shelf input {
  min-height: 54px;
  border: 0;
  border-radius: 27px;
  padding-inline: 24px;
}

.shelf ul {
  margin-top: 18px;
}

.shelf li {
  margin-bottom: 8px;
  padding: 14px 20px;
  border-left: 10px solid #9c4221;
  border-radius: 4px 14px 14px 4px;
  background: #ffffff;
}

.shelf li:nth-child(2n) { border-color: #2c5f5b; }
.shelf li:nth-child(3n) { border-color: #6b4c9a; }

.shelf small {
  display: block;
  color: #7a6a58;
  font-size: 14px;
}

.none {
  margin-top: 40px;
  text-align: center;
  color: #7a6a58;
}`,
    goal: `t.type("input", "nara")`,
    checks: [
      does("At first all books are there", `t.all("li").length === 4 && t.all(".none").length === 0`, "An empty search fits everything."),
      does("It finds a part of a title, in any size of letters", `t.type("input", "GUI") && t.same(t.texts("li strong"), ["The Guide"])`, "Make both small with `toLowerCase()`."),
      does("It finds the writer too", `t.type("input", "narayan") && t.all("li").length === 2`, "Look in `title` and in `by`."),
      does("When nothing fits, it says so", `t.type("input", "xyz") && t.all("li").length === 0 && t.text(".none") === "No book for “xyz”" && t.type("input", "") && t.all("li").length === 4`, "Show the typed text inside the sentence."),
    ],
  },
  {
    id: "react-sort", level: 6, title: "Sort by any column",
    ask: "A click on a heading sorts the table by it, from small to large. A second click on the **same** heading turns the order around. The active heading has the class `up` or `down`. At the start nothing is sorted. Don't change the list `players` itself.",
    hints: ["Remember two things: `by`, which is the name of the column or `null`, and `down`, which is true or false.", "`[...players].sort(…)` sorts a copy.", "`a[by] < b[by] ? -1 : 1` works for words and for numbers."],
    starter: `import { useState } from "react";

const players = [
  { id: 1, name: "Smriti", runs: 412, sixes: 9 },
  { id: 2, name: "Harman", runs: 388, sixes: 17 },
  { id: 3, name: "Jemimah", runs: 451, sixes: 6 },
  { id: 4, name: "Deepti", runs: 206, sixes: 4 },
];
const columns = ["name", "runs", "sixes"];

export default function App() {
  return (
    <table className="players">
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c}><button>{c}</button></th>
          ))}
        </tr>
      </thead>
      <tbody>
        {players.map((p) => (
          <tr key={p.id}><td>{p.name}</td><td>{p.runs}</td><td>{p.sixes}</td></tr>
        ))}
      </tbody>
    </table>
  );
}`,
    css: `body {
  background: #0c2340;
}

.players {
  width: 100%;
  max-width: 420px;
  overflow: hidden;
  border-radius: 20px;
  border-spacing: 0;
  background: #ffffff;
}

.players th {
  padding: 0;
  background: #1d4a7e;
}

.players th button {
  width: 100%;
  min-height: 52px;
  border: 0;
  border-radius: 0;
  background: none;
  color: #dbeafe;
  text-align: right;
  text-transform: capitalize;
}

.players th:first-child button,
.players td:first-child { text-align: left; }

.players .up,
.players .down { color: #fde047; }
.players .up::after { content: " ↑"; }
.players .down::after { content: " ↓"; }

.players td {
  padding: 14px 16px;
  border-top: 1px solid #e8edf3;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.players td:first-child { font-weight: 600; }`,
    goal: `t.click(t.named("runs")); t.click(t.named("runs"))`,
    checks: [
      does("Nothing is sorted at the start", `t.same(t.texts("tbody td:first-child"), ["Smriti", "Harman", "Jemimah", "Deepti"]) && t.all(".up, .down").length === 0`, "Start `by` with `null`."),
      does("A click sorts from small to large", `t.click(t.named("runs")) && t.same(t.texts("tbody td:nth-child(2)"), ["206", "388", "412", "451"]) && t.one("th:nth-child(2) button").className.trim() === "up"`, "Sort a copy by that column."),
      does("The same heading again turns it around", `t.click(t.named("sixes")) && t.click(t.named("sixes")) && t.same(t.texts("tbody td:nth-child(3)"), ["17", "9", "6", "4"]) && t.one("th:nth-child(3) button").className.trim() === "down"`, "When `by` is already this column, turn `down` around."),
      does("Another heading starts from small again", `t.click(t.named("runs")) && t.click(t.named("runs")) && t.click(t.named("name")) && t.same(t.texts("tbody td:first-child"), ["Deepti", "Harman", "Jemimah", "Smriti"]) && t.all(".up, .down").length === 1`, "Set `down` back to `false` for a new column."),
      does("`players` itself stays as it was", `t.click(t.named("runs")) && t.same(players.map((p) => p.id), [1, 2, 3, 4])`, "`sort` changes the list it works on. Copy it first with `[...players]`."),
    ],
  },
];
