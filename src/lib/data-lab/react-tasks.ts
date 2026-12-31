import type { ReactTask } from ".";
import { does, uses } from "./js-checks";
import { REACT_APPS } from "./react-tasks-apps";
import { REACT_MORE } from "./react-tasks-more";
import { REACT_STATE } from "./react-tasks-state";

/** Levels 1 to 3 of the React practice: components, props, lists and conditions. The styles are ready, so every answer is about React and looks finished. */
const FIRST: ReactTask[] = [
  {
    id: "react-hello", level: 1, title: "Your first component",
    ask: "A component is a function that gives back what the page should show. Let `App` give back a heading `<h1>` that says `Hello, React!`.",
    hints: ["Right now `App` gives back `null`, which means nothing. Put a tag there instead.", "`return <h1>Hello, React!</h1>;`"],
    starter: `export default function App() {
  return null;
}`,
    css: `body {
  background: #eef2ff;
}

h1 {
  margin-top: 40px;
  padding: 30px 38px;
  border-radius: 24px;
  background: #ffffff;
  color: #3730a3;
  font-size: 40px;
  text-align: center;
  box-shadow: 0 20px 40px -24px #4f46e599;
}`,
    goal: "",
    checks: [does("The page shows an `<h1>` that says `Hello, React!`", `t.text("h1") === "Hello, React!"`, "Copy the words exactly, with the comma and the exclamation mark.")],
  },
  {
    id: "react-parent", level: 1, title: "One parent for two things",
    ask: "A component gives back **one** thing. This one tries to give back two, so nothing works. Put both inside one `<div className=\"card\">`.",
    hints: ["Open the `<div>` before the heading and close it after the paragraph.", "In JSX a class is written `className`, because `class` already means something else in JavaScript."],
    starter: `export default function App() {
  return (
    <h2>Asha Verma</h2>
    <p>Learning React in Indore</p>
  );
}`,
    css: `.card {
  position: relative;
  overflow: hidden;
  width: 100%;
  max-width: 320px;
  padding: 128px 24px 28px;
  border-radius: 22px;
  background: #ffffff;
  text-align: center;
  box-shadow: 0 18px 40px -24px #0f172a66;
}

.card::before {
  content: "";
  position: absolute;
  inset: 0 0 auto;
  height: 76px;
  background: #0f766e;
}

.card::after {
  content: "A";
  position: absolute;
  top: 34px;
  left: 50%;
  display: grid;
  place-items: center;
  width: 80px;
  height: 80px;
  margin-left: -40px;
  border: 5px solid #ffffff;
  border-radius: 50%;
  background: #ccfbf1;
  color: #0f766e;
  font-size: 30px;
  font-weight: 700;
}

.card p {
  margin-top: 4px;
  color: #5b6472;
}`,
    goal: "",
    checks: [
      does("There is one box with the class `card`", `t.all(".card").length === 1`, "Write `<div className=\"card\">` around both."),
      does("The heading and the paragraph are inside it", `t.text(".card h2") === "Asha Verma" && t.text(".card p") === "Learning React in Indore"`, "Close the `</div>` after the paragraph."),
    ],
  },
  {
    id: "react-braces", level: 1, title: "Values inside JSX",
    ask: "Curly brackets put a value from your code into the page. The card shows fixed words now. Let it show `city`, `degrees` and `feels` instead.",
    hints: ["`<h2>{city}</h2>` shows what `city` holds.", "The sign for degrees stays outside the brackets: `{degrees}°`."],
    starter: `export default function App() {
  const city = "Indore";
  const degrees = 31;
  const feels = degrees + 3;

  return (
    <div className="weather">
      <h2>City</h2>
      <p className="now">0°</p>
      <p className="feels">Feels like 0°</p>
    </div>
  );
}`,
    css: `body {
  background: #e0f2fe;
}

.weather {
  width: 100%;
  max-width: 300px;
  padding: 26px 28px 30px;
  border-radius: 28px;
  background: #0369a1;
  color: #ffffff;
}

.weather::before {
  content: "";
  float: right;
  width: 58px;
  height: 58px;
  border-radius: 50%;
  background: #fde047;
  box-shadow: 0 0 0 10px #fde04733;
}

.now {
  margin-top: 34px;
  font-size: 84px;
  font-weight: 300;
  line-height: 1;
  letter-spacing: -0.05em;
}

.feels {
  margin-top: 8px;
  color: #bae6fd;
}`,
    goal: "",
    checks: [
      does("The card shows the city and both numbers", `t.text("h2") === "Indore" && t.text(".now") === "31°" && t.text(".feels") === "Feels like 34°"`, "Put each name in curly brackets."),
      does("It also fits for another city", `t.text("h2") === "Shimla" && t.text(".now") === "8°" && t.text(".feels") === "Feels like 11°"`, "The values have to come from the names, not from typed words.", { given: { city: `"Shimla"`, degrees: "8" } }),
    ],
  },
  {
    id: "react-fix", level: 1, title: "From HTML to JSX",
    ask: "Somebody pasted plain HTML into a component. JSX is a little stricter. Fix it: `class` becomes `className`, `for` becomes `htmlFor`, `readonly` becomes `readOnly`, and tags with nothing inside close themselves.",
    hints: ["Two tags here have nothing inside: `<br>` and `<input>`. They become `<br />` and `<input … />`.", "`<label htmlFor=\"seat\">` belongs to the field with `id=\"seat\"`."],
    starter: `export default function App() {
  return (
    <div class="ticket">
      <h2>Night Train</h2>
      <p>Indore to Mumbai<br>Platform 4</p>
      <label for="seat">Your seat</label>
      <input id="seat" value="B2, window" readonly>
    </div>
  );
}`,
    css: `body {
  background: #fdf2e9;
}

.ticket {
  position: relative;
  width: 100%;
  max-width: 330px;
  padding: 26px 26px 28px;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 18px 36px -26px #7c2d1299;
}

.ticket::before,
.ticket::after {
  content: "";
  position: absolute;
  top: 118px;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: #fdf2e9;
}

.ticket::before { left: -12px; }
.ticket::after { right: -12px; }

.ticket p {
  margin: 6px 0 20px;
  padding-bottom: 24px;
  border-bottom: 2px dashed #f0d9c6;
  color: #6b5a4e;
}

.ticket label {
  display: block;
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #9a3412;
}`,
    goal: "",
    checks: [
      does("The ticket has its class back", `t.all(".ticket").length === 1`, "Change `class` to `className`."),
      does("The label belongs to the field", `t.one("label").htmlFor === "seat"`, "Change `for` to `htmlFor`."),
      does("The field can only be read", `t.one("input").readOnly`, "Change `readonly` to `readOnly`."),
      does("React has nothing to complain about", `t.all("br").length === 1 && !t.warned("Invalid DOM property")`, "Look at the messages under the page."),
    ],
  },
  {
    id: "react-style", level: 1, title: "A style from a number",
    ask: "The bar should be as full as `percent` says. Give the box with the class `fill` a `style` with a `width`, such as `64%`. Show the number above it too.",
    hints: ["`style` takes an object, so there are two pairs of brackets: `style={{ width: … }}`.", "Join the number and the sign: `percent + \"%\"`."],
    starter: `export default function App() {
  const percent = 64;

  return (
    <div className="download">
      <h3>React course, video 12</h3>
      <p className="number">0%</p>
      <div className="bar">
        <div className="fill"></div>
      </div>
    </div>
  );
}`,
    css: `.download {
  width: 100%;
  max-width: 360px;
  padding: 24px;
  border: 1px solid #e4e7ec;
  border-radius: 20px;
  background: #ffffff;
}

.number {
  margin: 14px 0 10px;
  font-size: 44px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.04em;
  color: #be185d;
}

.bar {
  height: 12px;
  overflow: hidden;
  border-radius: 6px;
  background: #fce7f3;
}

.fill {
  width: 0;
  height: 100%;
  border-radius: 6px;
  background: #db2777;
  transition: width 0.6s;
}`,
    goal: "",
    checks: [
      does("The bar is `64%` wide and the number says so", `t.one(".fill").style.width === "64%" && t.text(".number") === "64%"`, "The width needs its percent sign."),
      does("With another number the bar follows", `t.one(".fill").style.width === "25%" && t.text(".number") === "25%"`, "Use `percent` in both places.", { given: { percent: "25" } }),
    ],
  },
  {
    id: "react-star", level: 1, title: "A tag of your own",
    ask: "Your own component can be used like a tag. Write a component `Star` that gives back `<span className=\"star\">★</span>`. Then put **five** of them inside the paragraph with the class `stars`.",
    hints: ["Write `function Star() { return … }` above `App`. The capital letter matters.", "You use it as `<Star />`."],
    starter: `// Write the component Star here

export default function App() {
  return (
    <div className="film">
      <div className="poster">Dune</div>
      <h2>Dune</h2>
      <p className="stars"></p>
      <p className="votes">1,204 people voted</p>
    </div>
  );
}`,
    css: `body {
  background: #1c1917;
}

.film {
  width: 100%;
  max-width: 260px;
  color: #fafaf9;
}

.poster {
  display: grid;
  place-items: end start;
  height: 300px;
  margin-bottom: 18px;
  padding: 20px;
  border-radius: 20px;
  background: radial-gradient(circle at 70% 28%, #fed7aa 0 42px, transparent 43px), #c2410c;
  font-size: 46px;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.stars {
  min-height: 34px;
  margin-top: 4px;
}

.star {
  margin-right: 3px;
  font-size: 24px;
  color: #fbbf24;
}

.votes {
  font-size: 14px;
  color: #a8a29e;
}`,
    goal: "",
    checks: [
      does("`Star` gives back one star", `t.show(<Star />) && t.all("span.star").length === 1 && t.text(".star") === "★"`, "It gives back `<span className=\"star\">★</span>`."),
      does("The film has five stars", `t.all(".stars .star").length === 5`, "Put them between `<p className=\"stars\">` and `</p>`."),
      uses("They are made with your own tag", /cc\$\.h\(\s*Star\b/, "Write `<Star />` and not the `<span>` itself."),
    ],
  },

  {
    id: "react-prop", level: 2, title: "Tell it a name",
    ask: "Props are what you hand to a component. `Person` always shows Asha. Let it take a prop `name`, show that name, and show its first letter in the circle.",
    hints: ["Props arrive as an object, and you can open it at once: `function Person({ name })`.", "The first letter is `name[0]`."],
    starter: `function Person() {
  return (
    <li className="person">
      <span className="circle">A</span>
      Asha
    </li>
  );
}

export default function App() {
  return (
    <ul className="people">
      <Person name="Asha" />
      <Person name="Kabir" />
      <Person name="Meera" />
    </ul>
  );
}`,
    css: `.people {
  width: 100%;
  max-width: 320px;
  padding: 8px;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 16px 36px -28px #0f172a88;
}

.person {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 10px 12px;
  border-radius: 14px;
  font-weight: 600;
}

.person:hover {
  background: #f5f3ff;
}

.circle {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #ede9fe;
  color: #6d28d9;
}

.person:nth-child(2) .circle { background: #dcfce7; color: #15803d; }
.person:nth-child(3) .circle { background: #ffedd5; color: #c2410c; }`,
    goal: "",
    checks: [
      does("The three people have their own names", `t.same(t.texts(".person"), ["AAsha", "KKabir", "MMeera"])`, "Put `{name}` where Asha stands, and `{name[0]}` in the circle."),
      does("Any other name works too", `t.show(<Person name="Zoya" />) && t.text(".circle") === "Z" && t.text(".person") === "ZZoya"`, "Nothing in `Person` may be fixed."),
    ],
  },
  {
    id: "react-props", level: 2, title: "Three props, three mugs",
    ask: "Finish `Mug`. It gets `name`, `price` and `colour`. Show the name, show the price as `₹299`, and paint the box with the class `picture` in that colour. Then let `App` show three mugs: `Sunrise` for 299 in `#fb923c`, `Forest` for 349 in `#15803d` and `Night` for 399 in `#1e3a8a`.",
    hints: ["A number is handed over in curly brackets: `price={299}`.", "The colour is a style: `style={{ backgroundColor: colour }}`."],
    starter: `function Mug({ name, price, colour }) {
  return (
    <div className="mug">
      <div className="picture"></div>
      <h3></h3>
      <p></p>
    </div>
  );
}

export default function App() {
  return (
    <div className="shelf">
      <Mug name="Sunrise" price={299} colour="#fb923c" />
    </div>
  );
}`,
    css: `.shelf {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
  gap: 14px;
  width: 100%;
  max-width: 520px;
}

.mug {
  padding: 12px 12px 16px;
  border-radius: 20px;
  background: #ffffff;
}

.picture {
  position: relative;
  height: 112px;
  margin: 18px 34px 24px 18px;
  border-radius: 8px 8px 26px 26px;
}

.picture::after {
  content: "";
  position: absolute;
  top: 20px;
  right: -26px;
  width: 30px;
  height: 48px;
  border: 9px solid #d6d3d1;
  border-left: 0;
  border-radius: 0 20px 20px 0;
}

.mug p {
  color: #57606d;
}`,
    goal: "",
    checks: [
      does("Three mugs with their names and prices", `t.same(t.texts(".mug h3"), ["Sunrise", "Forest", "Night"]) && t.same(t.texts(".mug p"), ["₹299", "₹349", "₹399"])`, "Write `<Mug … />` three times, each with its own values."),
      does("Each picture has its own colour", `t.show(<Mug name="Red" price={1} colour="rgb(1, 2, 3)" />) && t.one(".picture").style.backgroundColor === "rgb(1, 2, 3)"`, "Give the box `picture` a `style` with `backgroundColor`."),
      does("Any other mug works too", `t.show(<Mug name="Plain" price={99} colour="red" />) && t.text("h3") === "Plain" && t.text("p") === "₹99"`, "Use the props, and no fixed words."),
    ],
  },
  {
    id: "react-default", level: 2, title: "A value for when nothing is said",
    ask: "`Button` gets a `label` and a `kind`. Its class should be `button` and the kind, such as `button danger`. When nobody says a kind, it is `plain`. In `App`, make the first button plain by leaving `kind` out, and the second one `danger`.",
    hints: ["A default stands right in the brackets: `{ label, kind = \"plain\" }`.", "`className={\"button \" + kind}`. Mind the space."],
    starter: `function Button({ label, kind }) {
  return <button className="button">{label}</button>;
}

export default function App() {
  return (
    <div className="dialog">
      <h2>Delete this photo?</h2>
      <p>You can bring it back within 30 days.</p>
      <div className="actions">
        <Button label="Keep it" />
        <Button label="Delete" />
      </div>
    </div>
  );
}`,
    css: `body {
  background: #d4d8df;
}

.dialog {
  width: 100%;
  max-width: 340px;
  margin-top: 24px;
  padding: 26px 24px 22px;
  border-radius: 24px;
  background: #ffffff;
  box-shadow: 0 30px 60px -30px #0f172a;
}

.dialog p {
  margin: 8px 0 24px;
  color: #5b6472;
}

.actions {
  display: flex;
  gap: 10px;
}

.button {
  flex: 1;
  min-height: 48px;
  border: 0;
  border-radius: 14px;
}

.plain { background: #eceef2; }
.plain:hover { background: #e1e4ea; }
.danger { background: #dc2626; color: #ffffff; }
.danger:hover { background: #b91c1c; }
.primary { background: #2563eb; color: #ffffff; }`,
    goal: "",
    checks: [
      does("Without a kind the button is `plain`", `t.show(<Button label="Hi" />) && t.one("button").className.trim() === "button plain" && t.text("button") === "Hi"`, "Give `kind` a default value."),
      does("With a kind it gets that class", `t.show(<Button label="Go" kind="primary" />) && t.one("button").className.trim() === "button primary"`, "Join `\"button \"` and `kind`."),
      does("The dialog has a plain and a red button", `t.same(t.all(".actions button").map((b) => b.className.trim()), ["button plain", "button danger"])`, "Only the second one gets `kind=\"danger\"`."),
    ],
  },
  {
    id: "react-children", level: 2, title: "Whatever stands inside",
    ask: "What you write between `<Card>` and `</Card>` arrives as the prop `children`. Let `Card` show its `title` in an `<h3>`, and the children below it in the box with the class `inside`.",
    hints: ["Take two props: `function Card({ title, children })`.", "`<div className=\"inside\">{children}</div>`"],
    starter: `function Card() {
  return (
    <section className="card">
      <h3></h3>
      <div className="inside"></div>
    </section>
  );
}

export default function App() {
  return (
    <>
      <Card title="Today">
        <p>Read one chapter about props.</p>
      </Card>
      <Card title="This week">
        <ul>
          <li>Build a card</li>
          <li>Show it to a friend</li>
        </ul>
      </Card>
    </>
  );
}`,
    css: `body {
  background: #fefce8;
}

.card {
  width: 100%;
  max-width: 360px;
  overflow: hidden;
  border: 1px solid #ece4b4;
  border-radius: 18px;
  background: #ffffff;
}

.card h3 {
  padding: 14px 20px;
  background: #fef08a;
  color: #713f12;
}

.inside {
  padding: 16px 20px 20px;
}

.inside li {
  position: relative;
  padding: 4px 0 4px 26px;
}

.inside li::before {
  content: "";
  position: absolute;
  top: 9px;
  left: 0;
  width: 14px;
  height: 14px;
  border: 2px solid #ca8a04;
  border-radius: 5px;
}`,
    goal: "",
    checks: [
      does("Both cards have their titles", `t.same(t.texts(".card h3"), ["Today", "This week"])`, "Show `{title}` in the `<h3>`."),
      does("What was written inside is there", `t.text(".card .inside p") === "Read one chapter about props." && t.all(".card .inside li").length === 2`, "Show `{children}` in the box `inside`."),
      does("Any card with anything inside works", `t.show(<Card title="Mine"><b>Hello</b></Card>) && t.text("h3") === "Mine" && t.text(".inside b") === "Hello"`, "Nothing in `Card` may be fixed."),
    ],
  },
  {
    id: "react-object", level: 2, title: "Hand over a whole object",
    ask: "A flight has many details, so it travels as one object. Let `Pass` take a prop `flight` and show `flight.from`, `flight.to`, `flight.time` and `flight.gate` in their places. Then hand `next` over in `App`.",
    hints: ["`function Pass({ flight })`, and then `{flight.from}`.", "In `App`: `<Pass flight={next} />`."],
    starter: `const next = { from: "IDR", to: "BLR", time: "06:40", gate: 4 };

function Pass() {
  return (
    <div className="pass">
      <div className="route">
        <strong className="from">AAA</strong>
        <span className="line"></span>
        <strong className="to">BBB</strong>
      </div>
      <dl>
        <div><dt>Leaves</dt><dd className="time">00:00</dd></div>
        <div><dt>Gate</dt><dd className="gate">0</dd></div>
      </dl>
    </div>
  );
}

export default function App() {
  return <Pass />;
}`,
    css: `body {
  background: #ecfeff;
}

.pass {
  width: 100%;
  max-width: 360px;
  overflow: hidden;
  border-radius: 24px;
  background: #ffffff;
  box-shadow: 0 22px 44px -30px #155e75;
}

.route {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 30px 26px;
  background: #155e75;
  color: #ffffff;
}

.route strong {
  font-size: 38px;
  line-height: 1;
  letter-spacing: 0.02em;
}

.line {
  position: relative;
  flex: 1;
  border-top: 2px dashed #67e8f9;
}

.line::after {
  content: "";
  position: absolute;
  top: -8px;
  left: calc(50% - 7px);
  border: 7px solid transparent;
  border-left: 13px solid #67e8f9;
}

.pass dl {
  display: grid;
  grid-template-columns: auto auto;
  gap: 20px;
  padding: 20px 26px 24px;
}

.pass dt { font-size: 14px; color: #5b6472; }
.pass dd { font-size: 26px; font-weight: 700; }`,
    goal: "",
    checks: [
      does("The pass shows the next flight", `t.text(".from") === "IDR" && t.text(".to") === "BLR" && t.text(".time") === "06:40" && t.text(".gate") === "4"`, "Hand it over in `App` with `flight={next}`."),
      does("It fits any flight", `t.show(<Pass flight={{ from: "DEL", to: "GOI", time: "21:15", gate: 12 }} />) && t.same([".from", ".to", ".time", ".gate"].map(t.text), ["DEL", "GOI", "21:15", "12"])`, "Read every detail from `flight`, not from `next`."),
    ],
  },

  {
    id: "react-and", level: 3, title: "Only when it is true",
    ask: "`Plant` gets a `name` and how many are in `stock`. When the stock is `0`, show `<span className=\"badge\">Sold out</span>` inside the box `picture`. Otherwise show no badge at all.",
    hints: ["`condition && <tag />` shows the tag only when the condition is true.", "`{stock === 0 && <span className=\"badge\">Sold out</span>}`"],
    starter: `function Plant({ name, stock }) {
  return (
    <div className="plant">
      <div className="picture">
      </div>
      <h3>{name}</h3>
    </div>
  );
}

export default function App() {
  return (
    <div className="shelf">
      <Plant name="Snake plant" stock={4} />
      <Plant name="Red fern" stock={0} />
    </div>
  );
}`,
    css: `.shelf {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
  width: 100%;
  max-width: 420px;
}

.plant h3 {
  padding: 12px 4px;
}

.picture {
  position: relative;
  height: 170px;
  border-radius: 20px;
  background: #e7e5e4;
}

.picture::before,
.picture::after {
  content: "";
  position: absolute;
  left: calc(50% - 45px);
  width: 90px;
}

.picture::before {
  --leaf: #166534;
  bottom: 62px;
  height: 96px;
  background:
    radial-gradient(10px 48px at 50% 50%, var(--leaf) 97%, transparent),
    radial-gradient(9px 38px at 30% 62%, #4d9f6f 97%, transparent),
    radial-gradient(9px 38px at 70% 62%, #4d9f6f 97%, transparent),
    radial-gradient(8px 27px at 12% 74%, var(--leaf) 97%, transparent),
    radial-gradient(8px 27px at 88% 74%, var(--leaf) 97%, transparent);
}

.picture::after {
  bottom: 22px;
  height: 46px;
  clip-path: polygon(4% 0, 96% 0, 82% 100%, 18% 100%);
  background: #c2703d;
}

.plant:nth-child(2) .picture::before { --leaf: #b4532a; }

.badge {
  position: absolute;
  top: 12px;
  left: 12px;
  padding: 4px 11px;
  border-radius: 20px;
  background: #1c1917;
  color: #ffffff;
  font-size: 13px;
  font-weight: 600;
}`,
    goal: "",
    checks: [
      does("With no stock the badge is there", `t.show(<Plant name="A" stock={0} />) && t.text(".picture .badge") === "Sold out"`, "Compare: `stock === 0`."),
      does("With stock there is no badge", `t.show(<Plant name="A" stock={3} />) && t.all(".badge").length === 0 && t.text(".picture") === ""`, "The badge may only be there when the stock is 0."),
      does("No stray `0` stands on the page", `t.show(<Plant name="A" stock={0} />) && t.text(".picture") === "Sold out"`, "`{stock && …}` would show the number 0. Compare it with 0 instead."),
    ],
  },
  {
    id: "react-either", level: 3, title: "One or the other",
    ask: "`Friend` gets a `name` and `online`, which is true or false. When it is true, the class is `friend online` and the small text says `Online`. When it is false, the class is `friend` and the text says `Away`.",
    hints: ["`condition ? one : other` gives one of two values, and it works inside JSX.", "`className={online ? \"friend online\" : \"friend\"}`"],
    starter: `function Friend({ name, online }) {
  return (
    <li className="friend">
      <span className="circle">{name[0]}</span>
      <div>
        <strong>{name}</strong>
        <small></small>
      </div>
    </li>
  );
}

export default function App() {
  return (
    <ul className="friends">
      <Friend name="Tara" online={true} />
      <Friend name="Dev" online={false} />
      <Friend name="Ishaan" online={true} />
    </ul>
  );
}`,
    css: `.friends {
  width: 100%;
  max-width: 320px;
  border-radius: 20px;
  background: #ffffff;
  box-shadow: 0 16px 36px -28px #0f172a88;
}

.friend {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
}

.friend + .friend {
  border-top: 1px solid #eef0f3;
}

.friend strong { display: block; }
.friend small { font-size: 14px; color: #6b7280; }

.circle {
  position: relative;
  display: grid;
  place-items: center;
  width: 46px;
  height: 46px;
  border-radius: 50%;
  background: #e5e7eb;
  color: #4b5563;
  font-weight: 700;
}

.circle::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  width: 13px;
  height: 13px;
  border: 3px solid #ffffff;
  border-radius: 50%;
  background: #9ca3af;
}

.online .circle { background: #dcfce7; color: #166534; }
.online .circle::after { background: #22c55e; }
.online small { color: #15803d; }`,
    goal: "",
    checks: [
      does("Somebody online looks and says so", `t.show(<Friend name="Tara" online={true} />) && t.one("li").className.trim() === "friend online" && t.text("small") === "Online"`, "Choose the class and the text with `online ? … : …`."),
      does("Somebody away does too", `t.show(<Friend name="Dev" online={false} />) && t.one("li").className.trim() === "friend" && t.text("small") === "Away"`, "After the colon stands what is used when it is false."),
    ],
  },
  {
    id: "react-map", level: 3, title: "A list from an array",
    ask: "Show every song of the array as `<li className=\"song\">` inside the list. Use `map`, and give every `<li>` a `key`. The title itself is a good key here.",
    hints: ["Curly brackets, then `songs.map((song) => …)`.", "`<li key={song} className=\"song\">{song}</li>`"],
    starter: `const songs = ["Kun Faya Kun", "Ilahi", "Iktara", "Phir Se Ud Chala"];

export default function App() {
  return (
    <div className="player">
      <h2>Evening drive</h2>
      <ol className="songs">
      </ol>
    </div>
  );
}`,
    css: `body {
  background: #14121f;
}

.player {
  width: 100%;
  max-width: 340px;
  padding: 24px 12px 12px;
  border-radius: 24px;
  background: #221e35;
  color: #f5f3ff;
}

.player h2 {
  padding: 0 14px 14px;
}

.songs {
  counter-reset: song;
}

.song {
  display: flex;
  align-items: center;
  gap: 16px;
  min-height: 52px;
  padding: 0 14px;
  border-radius: 12px;
  counter-increment: song;
}

.song::before {
  content: counter(song);
  width: 16px;
  color: #a79fd0;
  font-variant-numeric: tabular-nums;
}

.song::after {
  content: "";
  width: 4px;
  height: 4px;
  margin-left: auto;
  border-radius: 50%;
  background: #a79fd0;
  box-shadow: -7px 0 #a79fd0, 7px 0 #a79fd0;
}

.song:first-child {
  background: #6d5ef0;
}

.song:first-child::before { color: #ffffff; }`,
    goal: "",
    checks: [
      does("All four songs are in the list, in order", `t.same(t.texts(".songs li.song"), ["Kun Faya Kun", "Ilahi", "Iktara", "Phir Se Ud Chala"])`, "Turn every song into one `<li className=\"song\">`."),
      does("Other songs work too", `t.same(t.texts(".songs .song"), ["One", "Two"])`, "The list has to come from the array.", { given: { songs: `["One", "Two"]` } }),
      does("Every item has its own `key`", `t.all(".song").length > 1 && !t.warned("key")`, "Put `key={song}` on the `<li>`."),
    ],
  },
  {
    id: "react-objects", level: 3, title: "A team from data",
    ask: "Each person is an object with an `id`, a `name` and a `job`. Show a `<Member />` for each of them. Hand over the name and the job, and use the `id` as the `key`.",
    hints: ["`team.map((person) => <Member … />)`", "`<Member key={person.id} name={person.name} job={person.job} />`"],
    starter: `const team = [
  { id: 1, name: "Nisha Rao", job: "Design" },
  { id: 2, name: "Arjun Patel", job: "Code" },
  { id: 3, name: "Sara Khan", job: "Words" },
  { id: 4, name: "Nisha Rao", job: "Music" },
];

function Member({ name, job }) {
  return (
    <article className="member">
      <span className="face"></span>
      <h3>{name}</h3>
      <p>{job}</p>
    </article>
  );
}

export default function App() {
  return (
    <div className="team">
    </div>
  );
}`,
    css: `body {
  background: #f0fdf4;
}

.team {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  width: 100%;
  max-width: 400px;
}

.member {
  padding: 22px 14px;
  border-radius: 20px;
  background: #ffffff;
  text-align: center;
}

.member p {
  color: #166534;
}

.face {
  position: relative;
  display: block;
  overflow: hidden;
  width: 76px;
  height: 76px;
  margin: 0 auto 14px;
  border-radius: 50%;
  background: #86efac;
}

.face::before,
.face::after {
  content: "";
  position: absolute;
  left: 50%;
  border-radius: 50%;
  background: #14532d;
  translate: -50%;
}

.face::before { top: 17px; width: 26px; height: 26px; }
.face::after { top: 48px; width: 54px; height: 54px; }
.member:nth-child(2) .face { background: #fdba74; }
.member:nth-child(3) .face { background: #c4b5fd; }
.member:nth-child(4) .face { background: #7dd3fc; }`,
    goal: "",
    checks: [
      does("The four people are there", `t.same(t.texts(".team .member h3"), ["Nisha Rao", "Arjun Patel", "Sara Khan", "Nisha Rao"]) && t.same(t.texts(".team .member p"), ["Design", "Code", "Words", "Music"])`, "Hand `name` and `job` to every `Member`."),
      does("Every one has a `key` of its own", `t.all(".member").length > 1 && !t.warned("key")`, "Two people have the same name, so only the `id` is a safe key."),
    ],
  },
  {
    id: "react-empty", level: 3, title: "When there is nothing",
    ask: "An empty list should not look broken. When `messages` has nothing in it, let `Inbox` give back `<p className=\"empty\">You are all caught up</p>`. Otherwise it shows the list, as it does now.",
    hints: ["A component may give something back early, before its last `return`.", "`if (messages.length === 0) return <p className=\"empty\">You are all caught up</p>;`"],
    starter: `function Inbox({ messages }) {
  return (
    <ul className="inbox">
      {messages.map((m) => (
        <li key={m.id}>
          <strong>{m.from}</strong>
          <span>{m.text}</span>
        </li>
      ))}
    </ul>
  );
}

export default function App() {
  const messages = [];

  return (
    <div className="phone">
      <h2>Messages</h2>
      <Inbox messages={messages} />
    </div>
  );
}`,
    css: `.phone {
  width: 100%;
  max-width: 320px;
  min-height: 420px;
  padding: 26px 20px;
  border: 8px solid #111827;
  border-radius: 38px;
  background: #ffffff;
}

.inbox {
  margin-top: 14px;
}

.inbox li {
  padding: 12px 0;
  border-bottom: 1px solid #eef0f3;
}

.inbox span {
  display: block;
  color: #5b6472;
}

.empty {
  margin-top: 74px;
  text-align: center;
  color: #5b6472;
}

.empty::before {
  content: "";
  display: block;
  width: 96px;
  height: 66px;
  margin: 0 auto 22px;
  border-radius: 14px;
  background: conic-gradient(from -52deg at 50% 58%, #a5b4fc 104deg, #e0e7ff 0);
}`,
    goal: "",
    checks: [
      does("With no messages it says so", `t.show(<Inbox messages={[]} />) && t.text(".empty") === "You are all caught up" && t.all("ul").length === 0`, "Look at `messages.length`."),
      does("With messages the list is there", `t.show(<Inbox messages={[{ id: 1, from: "Asha", text: "Hi" }, { id: 2, from: "Dev", text: "Yo" }]} />) && t.all(".inbox li").length === 2 && t.all(".empty").length === 0`, "Keep the list for when there is something."),
    ],
  },
  {
    id: "react-filter", level: 3, title: "Only some of them",
    ask: "`Menu` gets the `dishes` and `onlyVeg`. When `onlyVeg` is true, show only the dishes whose `veg` is true. Otherwise show all. Above the list, `.count` says how many there are, such as `3 dishes`.",
    hints: ["Make the shorter list first, above the `return`: `const shown = …`.", "`const shown = onlyVeg ? dishes.filter((d) => d.veg) : dishes;` Then use `shown` in both places."],
    starter: `const dishes = [
  { id: "a", name: "Paneer Tikka", price: 240, veg: true },
  { id: "b", name: "Chicken Biryani", price: 310, veg: false },
  { id: "c", name: "Dal Bafla", price: 180, veg: true },
  { id: "d", name: "Fish Curry", price: 290, veg: false },
  { id: "e", name: "Poha Jalebi", price: 90, veg: true },
];

function Menu({ dishes, onlyVeg }) {
  return (
    <div className="menu">
      <p className="count">{dishes.length} dishes</p>
      <ul>
        {dishes.map((dish) => (
          <li key={dish.id} className={dish.veg ? "dish veg" : "dish"}>
            <span>{dish.name}</span>
            <strong>₹{dish.price}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function App() {
  return <Menu dishes={dishes} onlyVeg={true} />;
}`,
    css: `body {
  background: #fff7ed;
}

.menu {
  width: 100%;
  max-width: 360px;
}

.count {
  margin-bottom: 10px;
  color: #7c5a3c;
}

.dish {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 60px;
  margin-bottom: 10px;
  padding: 0 18px;
  border-radius: 16px;
  background: #ffffff;
  font-weight: 600;
}

.dish strong {
  margin-left: auto;
  color: #9a3412;
}

.dish::before {
  content: "";
  width: 18px;
  height: 18px;
  border: 2px solid #b91c1c;
  border-radius: 4px;
  background: radial-gradient(circle, #b91c1c 0 4px, transparent 4.5px);
}

.veg::before {
  border-color: #15803d;
  background: radial-gradient(circle, #15803d 0 4px, transparent 4.5px);
}`,
    goal: "",
    checks: [
      does("With `onlyVeg` there are only green dishes", `t.show(<Menu dishes={dishes} onlyVeg={true} />) && t.all(".dish").length === 3 && t.all(".dish.veg").length === 3`, "Filter by `dish.veg`."),
      does("Without it all five are there", `t.show(<Menu dishes={dishes} onlyVeg={false} />) && t.all(".dish").length === 5`, "Only filter when `onlyVeg` is true."),
      does("The number above always fits", `t.show(<Menu dishes={dishes} onlyVeg={true} />) && t.text(".count") === "3 dishes" && t.show(<Menu dishes={dishes} onlyVeg={false} />) && t.text(".count") === "5 dishes"`, "Count the list you really show."),
    ],
  },
  {
    id: "react-bill", level: 3, title: "A bill that adds itself up",
    ask: "Finish `Bill`. Every item becomes a row with its `name`, its `count` and what it costs together, which is `count` times `price`. The last row shows the total of everything. Write money as `₹480`.",
    hints: ["Work out the total above the `return`, with `reduce` or a loop.", "`const total = items.reduce((sum, i) => sum + i.count * i.price, 0);`"],
    starter: `const order = [
  { id: 1, name: "Masala Dosa", count: 2, price: 120 },
  { id: 2, name: "Filter Coffee", count: 3, price: 60 },
  { id: 3, name: "Gulab Jamun", count: 1, price: 60 },
];

function Bill({ items }) {
  return (
    <table className="bill">
      <tbody>
        {/* one <tr> for each item, with three <td> */}
      </tbody>
      <tfoot>
        <tr><td colSpan="2">Total</td><td className="total">₹0</td></tr>
      </tfoot>
    </table>
  );
}

export default function App() {
  return (
    <div className="paper">
      <h2>Café Malwa</h2>
      <Bill items={order} />
    </div>
  );
}`,
    css: `body {
  background: #d6d3d1;
}

.paper {
  width: 100%;
  max-width: 320px;
  padding: 28px 24px 34px;
  background: #ffffff;
  font-family: ui-monospace, Menlo, monospace;
  filter: drop-shadow(0 14px 18px #44403c40);
  mask: conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) 50% / 16px 100%;
}

.paper h2 {
  margin-bottom: 18px;
  text-align: center;
  letter-spacing: 0;
}

.bill {
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
}

.bill td {
  padding: 7px 0;
}

.bill td:nth-child(2) { text-align: center; }
.bill td:last-child { text-align: right; }

.bill tfoot td {
  padding-top: 14px;
  border-top: 2px dashed #a8a29e;
  font-size: 18px;
  font-weight: 700;
}`,
    goal: "",
    checks: [
      does("Every item has its row", `t.same(t.texts("tbody tr").map((r) => r.replace(/\\s/g, "")), ["MasalaDosa2₹240", "FilterCoffee3₹180", "GulabJamun1₹60"])`, "Three `<td>`: the name, the count, and `₹` with count times price."),
      does("The total is `₹480`", `t.text(".total") === "₹480"`, "Add up count times price of every item."),
      does("Another order adds up too", `t.show(<Bill items={[{ id: 9, name: "Tea", count: 5, price: 15 }]} />) && t.all("tbody tr").length === 1 && t.text(".total") === "₹75"`, "Use the prop `items`, not `order`."),
    ],
  },
];

export const REACT_TASKS: ReactTask[] = [...FIRST, ...REACT_STATE, ...REACT_MORE, ...REACT_APPS];
