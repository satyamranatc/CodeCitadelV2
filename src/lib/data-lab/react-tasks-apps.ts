import type { ReactTask } from ".";
import { does } from "./js-checks";

/** Level 10: small apps with everything together. The page stands, the student brings it to life. */
export const REACT_APPS: ReactTask[] = [
  {
    id: "react-app-todo", level: 10, title: "A to-do list you could use",
    ask: "New tasks come **on top**, as `{ id, text, done }`, and spaces alone are not added. A click on the round button turns `done` around, and the cross removes the task. The three filters show `All`, `Open` or `Done`, and the active one has the class `on`. The number on top counts what is open, such as `2 open`. Everything is kept in `localStorage` under `todo`, and is there again after opening the page.",
    hints: ["Two states are enough for the list: `tasks` and `filter`. What is shown is worked out from both.", "A safe id: `Date.now() + Math.random()`, or `crypto.randomUUID()`.", "Start with `useState(() => JSON.parse(localStorage.getItem(\"todo\")) || [])`, and save in an effect that depends on `tasks`."],
    starter: `import { useEffect, useState } from "react";

const filters = ["All", "Open", "Done"];

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("All");

  function add(e) {
    e.preventDefault();
  }

  return (
    <div className="todo">
      <header>
        <h1>Today</h1>
        <p className="count">0 open</p>
      </header>

      <form onSubmit={add}>
        <input aria-label="New task" placeholder="What comes next?" value={text} onChange={(e) => setText(e.target.value)} />
        <button>Add</button>
      </form>

      <div className="filters">
        {filters.map((f) => <button key={f}>{f}</button>)}
      </div>

      <ul>
        {tasks.map((t) => (
          <li key={t.id} className={t.done ? "task done" : "task"}>
            <button className="tick" aria-label={"Done: " + t.text}></button>
            <span>{t.text}</span>
            <button className="cross" aria-label={"Remove " + t.text}>×</button>
          </li>
        ))}
      </ul>
    </div>
  );
}`,
    css: `body {
  background: #eef0fb;
}

.todo {
  width: 100%;
  max-width: 440px;
}

.todo header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.todo h1 {
  font-size: 40px;
  letter-spacing: -0.04em;
}

.count {
  color: #5a6080;
  font-variant-numeric: tabular-nums;
}

.todo form {
  position: relative;
  margin: 18px 0;
}

.todo input {
  min-height: 60px;
  padding: 0 96px 0 20px;
  border: 0;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 14px 30px -24px #312e81;
}

.todo form button {
  position: absolute;
  top: 8px;
  right: 8px;
  min-height: 44px;
  border: 0;
  border-radius: 14px;
  background: #4338ca;
  color: #ffffff;
}

.filters {
  display: flex;
  gap: 6px;
  margin-bottom: 14px;
}

.filters button {
  border: 0;
  border-radius: 21px;
  background: none;
  color: #5a6080;
}

.filters .on {
  background: #ffffff;
  color: #312e81;
}

.task {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 62px;
  margin-bottom: 8px;
  padding: 0 8px 0 16px;
  border-radius: 18px;
  background: #ffffff;
  animation: arrive 0.25s;
}

@keyframes arrive {
  from { opacity: 0; transform: translateY(-10px); }
}

.task span { flex: 1; overflow-wrap: anywhere; }

.tick {
  position: relative;
  flex-shrink: 0;
  width: 30px;
  min-height: 30px;
  padding: 0;
  border: 2px solid #b8bdd8;
  border-radius: 50%;
}

.tick::after { content: ""; position: absolute; inset: -9px; }

.done .tick {
  border-color: #16a34a;
  background: #16a34a;
}

.done .tick::before {
  content: "✓";
  color: #ffffff;
}

.done span {
  color: #7a80a0;
  text-decoration: line-through;
}

.cross {
  width: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: #7a80a0;
  font-size: 22px;
}`,
    goal: `["Water the tulsi", "Call Dadi", "Finish the React level"].forEach((x) => { t.type("input", x); t.send(); }); t.click(".task:last-child .tick")`,
    checks: [
      does("A new task comes on top, and the field is empty again", `t.type("input", "One") && t.send() && t.type("input", "Two") && t.send() && t.same(t.texts(".task span"), ["Two", "One"]) && t.value("input") === ""`, "`setTasks([newTask, ...tasks])`"),
      does("Spaces are not added", `t.type("input", "  ") && t.send() && t.all(".task").length === 0`, "Look at `text.trim()`."),
      does("Tick and cross work on their own task", `t.type("input", "A") && t.send() && t.type("input", "B") && t.send() && t.click("[aria-label='Done: A']") && t.one(".task:nth-child(2)").className.trim() === "task done" && t.all(".done").length === 1 && t.click("[aria-label='Remove B']") && t.same(t.texts(".task span"), ["A"])`, "Use the `id` with `map` and with `filter`."),
      does("The number counts what is open", `t.type("input", "A") && t.send() && t.type("input", "B") && t.send() && t.text(".count") === "2 open" && t.click(".tick") && t.text(".count") === "1 open"`, "Count the tasks that aren't done, whatever the filter shows."),
      does("The filters show the right ones", `t.type("input", "A") && t.send() && t.type("input", "B") && t.send() && t.click("[aria-label='Done: A']") && t.click(t.named("Open")) && t.same(t.texts(".task span"), ["B"]) && t.click(t.named("Done", ".filters button")) && t.same(t.texts(".task span"), ["A"]) && t.click(t.named("All")) && t.all(".task").length === 2`, "Work out the shown list from `tasks` and `filter`."),
      does("The active filter has the class `on`", `t.same(t.texts(".filters .on"), ["All"]) && t.click(t.named("Open")) && t.same(t.texts(".filters .on"), ["Open"])`, "Compare `f === filter`."),
      does("Everything is there after opening it again", `t.type("input", "Stay") && t.send() && t.click(".tick") && t.again() && t.same(t.texts(".task.done span"), ["Stay"])`, "Save `tasks` in an effect, and start with what was saved."),
    ],
  },
  {
    id: "react-app-quiz", level: 10, title: "A quiz with an ending",
    ask: "One question at a time. After a click on an answer, the right one gets the class `right`, a wrong choice gets `wrong`, and all four are `disabled`. Only then `Next` appears. The bar `fill` grows with every answered question. After the last one, show `<h2>3 of 3</h2>` with the points and a button `Again` that starts over.",
    hints: ["Three things to remember: `at`, `chosen`, which is `null` before the click, and `points`.", "The class of an answer: nothing while `chosen` is null, `right` when it is the right one, `wrong` when it is the chosen one.", "The game is over when `at === quiz.length`."],
    starter: `import { useState } from "react";

const quiz = [
  { q: "Which planet has the most moons?", options: ["Mars", "Saturn", "Venus", "Earth"], right: "Saturn" },
  { q: "Who wrote the national anthem of India?", options: ["Tagore", "Premchand", "Nehru", "Iqbal"], right: "Tagore" },
  { q: "How many strings does a guitar have?", options: ["Four", "Five", "Six", "Seven"], right: "Six" },
];

export default function App() {
  const question = quiz[0];

  return (
    <div className="quiz">
      <div className="bar"><div className="fill"></div></div>
      <h2>{question.q}</h2>
      <div className="options">
        {question.options.map((o) => <button key={o}>{o}</button>)}
      </div>
    </div>
  );
}`,
    css: `body {
  background: #1b1642;
}

.quiz {
  width: 100%;
  max-width: 400px;
  color: #ffffff;
}

.bar {
  height: 10px;
  margin-bottom: 34px;
  overflow: hidden;
  border-radius: 5px;
  background: #332b6b;
}

.fill {
  width: 0;
  height: 100%;
  border-radius: 5px;
  background: #facc15;
  transition: width 0.4s;
}

.quiz h2 {
  min-height: 74px;
  font-size: 28px;
}

.options {
  display: grid;
  gap: 10px;
  margin: 22px 0;
}

.options button {
  min-height: 60px;
  padding: 0 20px;
  border: 2px solid #4a4090;
  border-radius: 18px;
  background: #2a2359;
  color: #ffffff;
  text-align: left;
}

.options button:hover:enabled { border-color: #a5a0e0; }
.options button:disabled { opacity: 0.55; }
.options .right:disabled { border-color: #22c55e; background: #166534; opacity: 1; }
.options .wrong:disabled { border-color: #fb7185; background: #9f1239; opacity: 1; animation: shake 0.3s; }

@keyframes shake {
  25% { transform: translateX(-6px); }
  75% { transform: translateX(6px); }
}

.next {
  width: 100%;
  min-height: 56px;
  border: 0;
  border-radius: 18px;
  background: #facc15;
  color: #1b1642;
}

.end {
  padding: 50px 24px 24px;
  border-radius: 28px;
  background: #2a2359;
  text-align: center;
}

.end h2 { font-size: 56px; }`,
    goal: `t.click(t.named("Saturn"))`,
    checks: [
      does("Before a choice nothing is given away", `t.text("h2").startsWith("Which planet") && t.all(".right, .wrong, .next").length === 0 && t.all(".options button:disabled").length === 0`, "The classes only appear after a click."),
      does("The right answer turns green", `t.click(t.named("Saturn")) && t.one(".right").textContent === "Saturn" && t.all(".wrong").length === 0 && t.all(".options button:disabled").length === 4`, "Remember what was chosen."),
      does("A wrong one turns red, and the right one is shown", `t.click(t.named("Mars")) && t.one(".wrong").textContent === "Mars" && t.one(".right").textContent === "Saturn"`, "Two buttons get a class."),
      does("`Next` goes on, and the bar grows", `t.click(t.named("Saturn")) && Math.round(parseFloat(t.one(".fill").style.width)) === 33 && t.click(t.named("Next")) && t.text("h2").startsWith("Who wrote") && t.all(".right, .next").length === 0`, "Give `Next` the class `next`. The bar counts answered questions: `at`, and one more once something is chosen."),
      does("At the end the points are right", `["Saturn", "Nehru", "Six"].every((a) => t.click(t.named(a)) && t.click(t.named("Next"))) && t.text("h2") === "2 of 3" && t.all(".options").length === 0`, "Count a point when the choice is right."),
      does("`Again` starts over", `["Saturn", "Tagore", "Six"].every((a) => t.click(t.named(a)) && t.click(t.named("Next"))) && t.text("h2") === "3 of 3" && t.click(t.named("Again")) && t.text("h2").startsWith("Which planet") && t.click(t.named("Mars")) && t.all(".wrong").length === 1`, "Set all three states back."),
    ],
  },
  {
    id: "react-app-shop", level: 10, title: "A shop with a cart",
    ask: "`Add` puts a thing into the cart. Adding it again only makes its `count` larger. The badge shows how many things are in the cart. Each line in the cart shows `2 × Clay cup` and its price, and the total stands below. From `₹1000` the delivery is free. Until then `.ship` says how much is missing, such as `₹401 more for free delivery`, and from then on `Free delivery`. An empty cart shows `Nothing here yet`.",
    hints: ["The cart can be an object that only knows counts: `{ cup: 2, lamp: 1 }`. Add with `{ ...cart, [id]: (cart[id] || 0) + 1 }`.", "Make the lines from the products: `products.filter((p) => cart[p.id])`.", "The badge, the total and the missing amount are all worked out."],
    starter: `import { useState } from "react";

const products = [
  { id: "cup", name: "Clay cup", price: 249, colour: "#c2703d" },
  { id: "bowl", name: "Blue bowl", price: 599, colour: "#2f6f9f" },
  { id: "vase", name: "Tall vase", price: 899, colour: "#5a7d5a" },
  { id: "plate", name: "Sun plate", price: 399, colour: "#d9a441" },
];

export default function App() {
  return (
    <div className="shop">
      <header><h1>Mitti</h1><span className="badge">0</span></header>

      <div className="grid">
        {products.map((p) => (
          <article key={p.id}>
            <div className={"pot " + p.id} style={{ backgroundColor: p.colour }}></div>
            <h3>{p.name}</h3>
            <p>₹{p.price}</p>
            <button aria-label={"Add " + p.name}>Add</button>
          </article>
        ))}
      </div>

      <section className="cart">
        <h2>Your cart</h2>
        <ul>
          {/* <li><span>2 × Clay cup</span><b>₹498</b></li> */}
        </ul>
        <p className="empty">Nothing here yet</p>
        <p className="ship"></p>
        <p className="total">Total <b>₹0</b></p>
      </section>
    </div>
  );
}`,
    css: `body {
  background: #f6f0e8;
}

.shop {
  width: 100%;
  max-width: 460px;
}

.shop header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
}

.shop h1 {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 38px;
  color: #6b3a1c;
}

.badge {
  display: grid;
  place-items: center;
  min-width: 40px;
  height: 40px;
  padding: 0 10px;
  border-radius: 20px;
  background: #6b3a1c;
  color: #ffffff;
  font-weight: 700;
}

.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.grid article {
  padding: 18px 16px 16px;
  border-radius: 20px;
  background: #ffffff;
}

.pot {
  height: 78px;
  margin: 0 auto 18px;
}

.pot.cup { width: 74px; border-radius: 8px 8px 30px 30px; }
.pot.bowl { width: min(112px, 100%); height: 56px; margin-top: 22px; border-radius: 6px 6px 60px 60px; }
.pot.vase { width: 58px; border-radius: 40% 40% 24px 24px / 60% 60% 16px 16px; }
.pot.plate { width: 78px; border-radius: 50%; box-shadow: inset 0 0 0 13px #ffffff55; }

.grid p { color: #7b6a5a; }

.grid button {
  width: 100%;
  margin-top: 12px;
  border: 0;
  background: #f0e2d0;
  color: #6b3a1c;
}

.cart {
  margin-top: 16px;
  padding: 22px 22px 20px;
  border-radius: 24px;
  background: #ffffff;
}

.cart ul { margin-top: 10px; }

.cart li,
.total {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
}

.empty { padding: 14px 0; color: #7b6a5a; }

.ship {
  margin: 8px 0;
  padding: 11px 14px;
  border-radius: 12px;
  background: #e5f0e3;
  color: #2f5a34;
  font-size: 15px;
  font-weight: 600;
}

.total { font-size: 20px; font-weight: 700; }`,
    goal: `t.click("[aria-label='Add Clay cup']"); t.click("[aria-label='Add Clay cup']"); t.click("[aria-label='Add Sun plate']")`,
    checks: [
      does("The empty cart says so", `t.text(".empty") === "Nothing here yet" && t.text(".badge") === "0" && t.all(".cart li").length === 0`, "Show it only while there is nothing in the cart."),
      does("The first `Add` makes a line", `t.click("[aria-label='Add Blue bowl']") && t.text(".cart li span") === "1 × Blue bowl" && t.text(".cart li b") === "₹599" && t.all(".empty").length === 0`, "Write the count, the sign ×, and the name."),
      does("Adding it again makes the count larger", `t.click("[aria-label='Add Clay cup']") && t.click("[aria-label='Add Clay cup']") && t.all(".cart li").length === 1 && t.text(".cart li span") === "2 × Clay cup" && t.text(".cart li b") === "₹498"`, "Look whether it is in the cart already."),
      does("The badge and the total count everything", `t.click("[aria-label='Add Clay cup']") && t.click("[aria-label='Add Clay cup']") && t.click("[aria-label='Add Sun plate']") && t.text(".badge") === "3" && t.text(".total b") === "₹897"`, "Work both out from the cart."),
      does("It says what is missing for free delivery", `t.click("[aria-label='Add Blue bowl']") && t.text(".ship") === "₹401 more for free delivery" && t.click("[aria-label='Add Sun plate']") && t.text(".ship") === "₹2 more for free delivery"`, "1000 minus the total."),
      does("From ₹1000 the delivery is free", `t.click("[aria-label='Add Tall vase']") && t.click("[aria-label='Add Clay cup']") && t.text(".ship") === "Free delivery"`, "Compare the total with 1000."),
    ],
  },
  {
    id: "react-app-xo", level: 10, title: "Three in a row",
    ask: "Two people play on one screen. `X` begins. A click on an empty field sets the sign of the one whose turn it is. The line above says `X plays` or `O plays`, then `X wins`, `O wins` or `Draw`. The three winning fields have the class `cell win`. After a win nothing can be set any more. `New game` empties the board.",
    hints: ["Remember only the nine fields: `useState(Array(9).fill(\"\"))`. Whose turn it is follows from how many are filled.", "All lines: `[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]`.", "`lines.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c])` finds the winning line."],
    starter: `import { useState } from "react";

const lines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export default function App() {
  const [cells, setCells] = useState(Array(9).fill(""));

  return (
    <div className="game">
      <h2>X plays</h2>
      <div className="board">
        {cells.map((c, i) => (
          <button key={i} aria-label={"Field " + (i + 1)} className="cell">{c}</button>
        ))}
      </div>
      <button className="again">New game</button>
    </div>
  );
}`,
    css: `body {
  background: #ffd9c7;
}

.game {
  width: 100%;
  max-width: 340px;
  text-align: center;
}

.game h2 {
  margin-bottom: 20px;
  font-size: 32px;
  color: #6d1f0a;
}

.board {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  padding: 12px;
  border-radius: 28px;
  background: #e8622c;
}

.cell {
  aspect-ratio: 1;
  padding: 0;
  border: 0;
  border-radius: 18px;
  background: #fff4ee;
  color: #6d1f0a;
  font-size: 58px;
  font-weight: 800;
  line-height: 1;
}

.cell:hover { background: #ffffff; }

.cell.win {
  background: #6d1f0a;
  color: #ffd166;
  animation: hop 0.4s;
}

@keyframes hop {
  50% { transform: translateY(-8px); }
}

.again {
  min-height: 52px;
  margin-top: 22px;
  border: 0;
  border-radius: 26px;
  background: #6d1f0a;
  color: #ffffff;
}`,
    goal: `[1, 2, 5, 3, 9].forEach((n) => t.click("[aria-label='Field " + n + "']"))`,
    checks: [
      does("X and O take turns", `t.text("h2") === "X plays" && t.click("[aria-label='Field 1']") && t.text("h2") === "O plays" && t.click("[aria-label='Field 5']") && t.text("[aria-label='Field 1']") === "X" && t.text("[aria-label='Field 5']") === "O" && t.text("h2") === "X plays"`, "An even number of filled fields means X."),
      does("A filled field stays as it is", `t.click("[aria-label='Field 1']") && t.click("[aria-label='Field 1']") && t.text("[aria-label='Field 1']") === "X" && t.text("h2") === "O plays"`, "Stop when the field already has a sign."),
      does("Three in a row win, in every direction", `[[1, 4, 2, 5, 3], [1, 2, 4, 3, 7], [3, 1, 5, 2, 7]].every((g) => (t.click(".again"), g.forEach((n) => t.click("[aria-label='Field " + n + "']")), t.text("h2") === "X wins")) && t.all(".cell.win").length === 3`, "Look through all eight lines after every move."),
      does("O can win too, and the right fields are marked", `[1, 4, 2, 5, 9, 6].every((n) => t.click("[aria-label='Field " + n + "']")) && t.text("h2") === "O wins" && t.same(t.all(".win").map((b) => b.getAttribute("aria-label")), ["Field 4", "Field 5", "Field 6"])`, "The sign in the winning line says who won."),
      does("After a win nothing more can be set", `[1, 4, 2, 5, 3, 9].every((n) => t.click("[aria-label='Field " + n + "']")) && t.text("[aria-label='Field 9']") === ""`, "Stop when somebody has won."),
      does("Nine fields without a line are a draw", `[1, 2, 3, 5, 4, 6, 8, 7, 9].every((n) => t.click("[aria-label='Field " + n + "']")) && t.text("h2") === "Draw" && t.all(".win").length === 0`, "All fields are filled, and nobody has won."),
      does("`New game` starts again", `t.click("[aria-label='Field 1']") && t.click(".again") && t.text(".board") === "" && t.text("h2") === "X plays"`, "Set nine empty fields."),
    ],
  },
  {
    id: "react-app-money", level: 10, title: "Where does the money go?",
    ask: "Write down money that comes and goes. The form adds a line on top, with a text, an amount and a group. For the group `Income` the amount counts up, for all others down. Lines without a text, or with an amount that isn't above 0, are not added. `.balance` shows what is left, such as `₹18,400`. Below, every group that costs something has a bar, the largest first. The largest bar is `100%` wide, the others in relation to it.",
    hints: ["`toLocaleString(\"en-IN\")` writes 18400 as 18,400.", "Add up each group: go through `groups`, leave out `Income`, and use `filter` and `reduce`.", "Keep the groups that are above 0, sort them, and divide each by the first one."],
    starter: `import { useState } from "react";

const groups = ["Food", "Travel", "Home", "Income"];
const first = [
  { id: 1, text: "Salary", amount: 24000, group: "Income" },
  { id: 2, text: "Rent", amount: 4000, group: "Home" },
  { id: 3, text: "Vegetables", amount: 1600, group: "Food" },
];

export default function App() {
  const [lines, setLines] = useState(first);
  const [form, setForm] = useState({ text: "", amount: "", group: "Food" });
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <div className="money">
      <p>Left this month</p>
      <p className="balance">₹0</p>

      <div className="bars">
        {/* <div className="bar"><span>Home</span><i style={{ width: "100%" }}></i><b>₹4,000</b></div> */}
      </div>

      <form>
        <input name="text" aria-label="Text" placeholder="What for?" value={form.text} onChange={change} />
        <input name="amount" aria-label="Amount" type="number" placeholder="₹" value={form.amount} onChange={change} />
        <select name="group" aria-label="Group" value={form.group} onChange={change}>
          {groups.map((g) => <option key={g}>{g}</option>)}
        </select>
        <button>Add</button>
      </form>

      <ul>
        {lines.map((l) => (
          <li key={l.id}><span>{l.text}<small>{l.group}</small></span><b>₹{l.amount}</b></li>
        ))}
      </ul>
    </div>
  );
}`,
    css: `body {
  background: #e4ece9;
}

.money {
  width: 100%;
  max-width: 420px;
}

.balance {
  margin-bottom: 20px;
  font-size: 56px;
  font-weight: 700;
  line-height: 1.1;
  letter-spacing: -0.045em;
  color: #0b3b34;
  font-variant-numeric: tabular-nums;
}

.bars {
  display: grid;
  gap: 12px;
  padding: 20px;
  border-radius: 22px;
  background: #0b3b34;
  color: #ffffff;
}

.bar {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px;
  font-size: 15px;
}

.bar b { order: 1; }

.bar i {
  order: 2;
  grid-column: 1 / -1;
  height: 10px;
  border-radius: 5px;
  background: #f2b84b;
  transition: width 0.4s;
}

.bar:nth-child(2) i { background: #6ec5b0; }
.bar:nth-child(3) i { background: #ef8b6b; }

.money form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin: 14px 0;
}

.money form input:first-child { grid-column: 1 / -1; }

.money form button {
  grid-column: 1 / -1;
  min-height: 50px;
  border: 0;
  background: #f2b84b;
  color: #3b2a05;
}

.money li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 18px;
  background: #ffffff;
  border-bottom: 1px solid #e4ece9;
}

.money li:first-child { border-radius: 18px 18px 0 0; }
.money li:last-child { border-radius: 0 0 18px 18px; }
.money small { display: block; color: #5c6f6a; }`,
    goal: `t.type("[name=text]", "Bus to Ujjain"); t.type("[name=amount]", "900"); t.type("[name=group]", "Travel"); t.send()`,
    checks: [
      does("What is left is right at the start", `t.text(".balance") === "₹18,400"`, "Income counts up, everything else down."),
      does("A new line comes on top, and the balance follows", `t.type("[name=text]", "Bus") && t.type("[name=amount]", "400") && t.type("[name=group]", "Travel") && t.send() && t.text("li:first-child span").startsWith("Bus") && t.all("li").length === 4 && t.text(".balance") === "₹18,000"`, "Turn the amount into a number with `Number` before you keep it."),
      does("Income makes it more", `t.type("[name=text]", "Tuition") && t.type("[name=amount]", "600") && t.type("[name=group]", "Income") && t.send() && t.text(".balance") === "₹19,000"`, "Look at the group."),
      does("A line that isn't complete is not added", `t.send() && t.type("[name=text]", "Tea") && t.send() && t.type("[name=amount]", "0") && t.send() && t.type("[name=amount]", "-5") && t.send() && t.all("li").length === 3`, "Stop for an empty text and for an amount of 0 or less."),
      does("Each group has its bar, the largest first", `t.same(t.texts(".bar span"), ["Home", "Food"]) && t.same(t.texts(".bar b"), ["₹4,000", "₹1,600"]) && t.same(t.all(".bar i").map((i) => i.style.width), ["100%", "40%"])`, "Divide by the largest group, and leave out groups with nothing."),
      does("The bars change their order", `t.type("[name=text]", "Feast") && t.type("[name=amount]", "6400") && t.send() && t.same(t.texts(".bar span"), ["Food", "Home"]) && t.same(t.all(".bar i").map((i) => i.style.width), ["100%", "50%"])`, "Work them out again from `lines` each time."),
    ],
  },
  {
    id: "react-app-memory", level: 10, title: "Find the pairs",
    ask: "Eight cards lie face down. A click turns one over, and it gets the class `card up`. When two are open and show the same sign, they stay open. When they don't, both turn back after `800` milliseconds, and until then no other card can be opened. `.moves` counts every pair you try, such as `Moves: 3`. When all are found, the heading says `You did it`. `Mix again` starts over.",
    hints: ["Remember three things: `found`, a list of signs, `open`, a list of positions, and `moves`.", "A card is up when `open.includes(i) || found.includes(card)`.", "An effect that depends on `open` looks at two open cards. It uses `setTimeout` for a wrong pair, and tidies up with `clearTimeout`."],
    starter: `import { useEffect, useState } from "react";

const cards = ["♥", "♣", "★", "♦", "♣", "♦", "♥", "★"];

export default function App() {
  const [open, setOpen] = useState([]);
  const [found, setFound] = useState([]);
  const [moves, setMoves] = useState(0);

  return (
    <div className="memory">
      <h2>Find the pairs</h2>
      <p className="moves">Moves: {moves}</p>
      <div className="cards">
        {cards.map((card, i) => (
          <button key={i} aria-label={"Card " + (i + 1)} className="card">
            <span>{card}</span>
          </button>
        ))}
      </div>
      <button className="mix">Mix again</button>
    </div>
  );
}`,
    css: `body {
  background: #123c3a;
}

.memory {
  width: 100%;
  max-width: 380px;
  color: #ffffff;
  text-align: center;
}

.memory h2 { font-size: 32px; }
.moves { margin: 4px 0 22px; color: #9fd3c7; }

.cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.card {
  position: relative;
  aspect-ratio: 3 / 4;
  padding: 0;
  border: 0;
  border-radius: 14px;
  background: repeating-linear-gradient(45deg, #e76f51 0 8px, #d95f41 8px 16px);
  transition: rotate 0.35s;
  rotate: y 0deg;
}

.card span {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: 14px;
  background: #fff8ec;
  color: #123c3a;
  font-size: 40px;
  opacity: 0;
  rotate: y 180deg;
}

.card.up { rotate: y 180deg; }
.card.up span { opacity: 1; }

.mix {
  min-height: 50px;
  margin-top: 26px;
  border: 0;
  border-radius: 25px;
  background: #f4a261;
  color: #3d1f08;
}`,
    goal: `t.click("[aria-label='Card 1']"); t.click("[aria-label='Card 7']"); t.click("[aria-label='Card 3']")`,
    checks: [
      does("A click turns one card over", `t.all(".up").length === 0 && t.click("[aria-label='Card 2']") && t.one("[aria-label='Card 2']").className.trim() === "card up" && t.all(".up").length === 1`, "Put its position into `open`."),
      does("A pair stays open", `t.click("[aria-label='Card 1']") && t.click("[aria-label='Card 7']") && (await t.wait(1500), t.all(".up").length === 2) && t.text(".moves") === "Moves: 1"`, "Remember the sign in `found`."),
      does("Two different ones turn back after a moment", `t.click("[aria-label='Card 1']") && t.click("[aria-label='Card 2']") && (await t.wait(600), t.all(".up").length === 2) && (await t.wait(900), t.all(".up").length === 0) && t.text(".moves") === "Moves: 1"`, "Empty `open` after 800 milliseconds."),
      does("No third card opens in between", `t.click("[aria-label='Card 1']") && t.click("[aria-label='Card 2']") && t.click("[aria-label='Card 3']") && t.all(".up").length === 2`, "Stop when two are open."),
      does("The same card twice is not a pair", `t.click("[aria-label='Card 1']") && t.click("[aria-label='Card 1']") && t.text(".moves") === "Moves: 0" && t.all(".up").length === 1`, "Stop when the card is already up."),
      does("All pairs found, and it says so", `(await [[1, 7], [2, 5], [3, 8], [4, 6]].reduce((p, pair) => p.then(async () => { pair.forEach((n) => t.click("[aria-label='Card " + n + "']")); await t.wait(1000); }), Promise.resolve()), t.text("h2") === "You did it") && t.text(".moves") === "Moves: 4"`, "There are half as many signs as cards."),
      does("`Mix again` starts over", `t.click("[aria-label='Card 1']") && t.click("[aria-label='Card 7']") && t.click(".mix") && t.all(".up").length === 0 && t.text(".moves") === "Moves: 0" && t.text("h2") === "Find the pairs"`, "Set all three states back."),
    ],
  },
];
