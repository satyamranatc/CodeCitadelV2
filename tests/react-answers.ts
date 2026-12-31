/** A model answer for every React question. They stay here, so they never reach a student's browser. `npm run practice:react` runs each of them. */
export const REACT_ANSWERS: Record<string, string> = {
  "react-hello": `export default function App() {
  return <h1>Hello, React!</h1>;
}`,
  "react-parent": `export default function App() {
  return (
    <div className="card">
      <h2>Asha Verma</h2>
      <p>Learning React in Indore</p>
    </div>
  );
}`,
  "react-braces": `export default function App() {
  const city = "Indore";
  const degrees = 31;
  const feels = degrees + 3;

  return (
    <div className="weather">
      <h2>{city}</h2>
      <p className="now">{degrees}°</p>
      <p className="feels">Feels like {feels}°</p>
    </div>
  );
}`,
  "react-fix": `export default function App() {
  return (
    <div className="ticket">
      <h2>Night Train</h2>
      <p>Indore to Mumbai<br />Platform 4</p>
      <label htmlFor="seat">Your seat</label>
      <input id="seat" value="B2, window" readOnly />
    </div>
  );
}`,
  "react-style": `export default function App() {
  const percent = 64;

  return (
    <div className="download">
      <h3>React course, video 12</h3>
      <p className="number">{percent}%</p>
      <div className="bar">
        <div className="fill" style={{ width: percent + "%" }}></div>
      </div>
    </div>
  );
}`,
  "react-star": `function Star() {
  return <span className="star">★</span>;
}

export default function App() {
  return (
    <div className="film">
      <div className="poster">Dune</div>
      <h2>Dune</h2>
      <p className="stars"><Star /><Star /><Star /><Star /><Star /></p>
      <p className="votes">1,204 people voted</p>
    </div>
  );
}`,
  "react-prop": `function Person({ name }) {
  return (
    <li className="person">
      <span className="circle">{name[0]}</span>
      {name}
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
  "react-props": `function Mug({ name, price, colour }) {
  return (
    <div className="mug">
      <div className="picture" style={{ backgroundColor: colour }}></div>
      <h3>{name}</h3>
      <p>₹{price}</p>
    </div>
  );
}

export default function App() {
  return (
    <div className="shelf">
      <Mug name="Sunrise" price={299} colour="#fb923c" />
      <Mug name="Forest" price={349} colour="#15803d" />
      <Mug name="Night" price={399} colour="#1e3a8a" />
    </div>
  );
}`,
  "react-default": `function Button({ label, kind = "plain" }) {
  return <button className={"button " + kind}>{label}</button>;
}

export default function App() {
  return (
    <div className="dialog">
      <h2>Delete this photo?</h2>
      <p>You can bring it back within 30 days.</p>
      <div className="actions">
        <Button label="Keep it" />
        <Button label="Delete" kind="danger" />
      </div>
    </div>
  );
}`,
  "react-children": `function Card({ title, children }) {
  return (
    <section className="card">
      <h3>{title}</h3>
      <div className="inside">{children}</div>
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
  "react-object": `const next = { from: "IDR", to: "BLR", time: "06:40", gate: 4 };

function Pass({ flight }) {
  return (
    <div className="pass">
      <div className="route">
        <strong className="from">{flight.from}</strong>
        <span className="line"></span>
        <strong className="to">{flight.to}</strong>
      </div>
      <dl>
        <div><dt>Leaves</dt><dd className="time">{flight.time}</dd></div>
        <div><dt>Gate</dt><dd className="gate">{flight.gate}</dd></div>
      </dl>
    </div>
  );
}

export default function App() {
  return <Pass flight={next} />;
}`,
  "react-and": `function Plant({ name, stock }) {
  return (
    <div className="plant">
      <div className="picture">
        {stock === 0 && <span className="badge">Sold out</span>}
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
  "react-either": `function Friend({ name, online }) {
  return (
    <li className={online ? "friend online" : "friend"}>
      <span className="circle">{name[0]}</span>
      <div>
        <strong>{name}</strong>
        <small>{online ? "Online" : "Away"}</small>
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
  "react-map": `const songs = ["Kun Faya Kun", "Ilahi", "Iktara", "Phir Se Ud Chala"];

export default function App() {
  return (
    <div className="player">
      <h2>Evening drive</h2>
      <ol className="songs">
        {songs.map((song) => (
          <li key={song} className="song">{song}</li>
        ))}
      </ol>
    </div>
  );
}`,
  "react-objects": `const team = [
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
      {team.map((person) => (
        <Member key={person.id} name={person.name} job={person.job} />
      ))}
    </div>
  );
}`,
  "react-empty": `function Inbox({ messages }) {
  if (messages.length === 0) return <p className="empty">You are all caught up</p>;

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
  "react-filter": `const dishes = [
  { id: "a", name: "Paneer Tikka", price: 240, veg: true },
  { id: "b", name: "Chicken Biryani", price: 310, veg: false },
  { id: "c", name: "Dal Bafla", price: 180, veg: true },
  { id: "d", name: "Fish Curry", price: 290, veg: false },
  { id: "e", name: "Poha Jalebi", price: 90, veg: true },
];

function Menu({ dishes, onlyVeg }) {
  const shown = onlyVeg ? dishes.filter((dish) => dish.veg) : dishes;

  return (
    <div className="menu">
      <p className="count">{shown.length} dishes</p>
      <ul>
        {shown.map((dish) => (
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
  "react-bill": `const order = [
  { id: 1, name: "Masala Dosa", count: 2, price: 120 },
  { id: 2, name: "Filter Coffee", count: 3, price: 60 },
  { id: 3, name: "Gulab Jamun", count: 1, price: 60 },
];

function Bill({ items }) {
  const total = items.reduce((sum, item) => sum + item.count * item.price, 0);

  return (
    <table className="bill">
      <tbody>
        {items.map((item) => (
          <tr key={item.id}>
            <td>{item.name}</td>
            <td>{item.count}</td>
            <td>₹{item.count * item.price}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr><td colSpan="2">Total</td><td className="total">₹{total}</td></tr>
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
  "react-like": `import { useState } from "react";

export default function App() {
  const [liked, setLiked] = useState(false);

  return (
    <figure className="post">
      <div className="photo"></div>
      <figcaption>
        <span>Patalpani, after the rain</span>
        <button className={liked ? "heart on" : "heart"} aria-label="Like" onClick={() => setLiked(!liked)}>♥ <b>{liked ? 129 : 128}</b></button>
      </figcaption>
    </figure>
  );
}`,
  "react-counter": `import { useState } from "react";

export default function App() {
  const price = 250;
  const [count, setCount] = useState(1);

  return (
    <div className="booking">
      <h2>Lantern Festival</h2>
      <p>Saturday, 7 pm, Rajwada</p>
      <div className="stepper">
        <button aria-label="Fewer" disabled={count === 1} onClick={() => setCount(count - 1)}>−</button>
        <output>{count}</output>
        <button aria-label="More" disabled={count === 6} onClick={() => setCount(count + 1)}>+</button>
      </div>
      <p className="total">₹{count * price}</p>
    </div>
  );
}`,
  "react-lamp": `import { useState } from "react";

export default function App() {
  const [on, setOn] = useState(false);

  return (
    <div className={on ? "room lit" : "room"}>
      <div className="lamp"></div>
      <button onClick={() => setOn(!on)}>{on ? "Turn off" : "Turn on"}</button>
    </div>
  );
}`,
  "react-colour": `import { useState } from "react";

const colours = [
  { name: "Coral", code: "#f4694c" },
  { name: "Ocean", code: "#1f6fb2" },
  { name: "Moss", code: "#5d8a4a" },
  { name: "Ink", code: "#2b2d42" },
];

export default function App() {
  const [picked, setPicked] = useState(colours[0]);

  return (
    <div className="shop">
      <div className="shirt" style={{ backgroundColor: picked.code }}></div>
      <h2>The everyday shirt</h2>
      <p>{picked.name}</p>
      <div className="dots">
        {colours.map((c) => (
          <button
            key={c.name}
            aria-label={c.name}
            className={c.name === picked.name ? "dot picked" : "dot"}
            style={{ backgroundColor: c.code }}
            onClick={() => setPicked(c)}
          ></button>
        ))}
      </div>
    </div>
  );
}`,
  "react-updates": `import { useState } from "react";

export default function App() {
  const [points, setPoints] = useState(0);

  function addThree() {
    setPoints((p) => p + 1);
    setPoints((p) => p + 1);
    setPoints((p) => p + 1);
  }

  return (
    <div className="score">
      <p className="points">{points}</p>
      <p>points for your team</p>
      <button onClick={addThree}>Add 3</button>
    </div>
  );
}`,
  "react-slides": `import { useState } from "react";

const places = [
  { name: "Mandu", text: "A palace between two lakes", sky: "#f59e6c", hill: "#8a3b12" },
  { name: "Pachmarhi", text: "Green hills and cold mornings", sky: "#a7d8c9", hill: "#1f5f4a" },
  { name: "Orchha", text: "Old stone by a slow river", sky: "#f6d28b", hill: "#8a6a1f" },
];

export default function App() {
  const [at, setAt] = useState(0);
  const place = places[at];
  const go = (by) => setAt((at + by + places.length) % places.length);

  return (
    <section className="slides">
      <div className="view" style={{ "--sky": place.sky, "--hill": place.hill }}>
        <h2>{place.name}</h2>
        <p>{place.text}</p>
      </div>
      <div className="bar">
        <button onClick={() => go(-1)}>Back</button>
        <span className="dots">
          {places.map((p, i) => <i key={p.name} className={i === at ? "on" : ""}></i>)}
        </span>
        <button onClick={() => go(1)}>Next</button>
      </div>
    </section>
  );
}`,
  "react-type": `import { useState } from "react";

export default function App() {
  const [name, setName] = useState("");

  return (
    <>
      <div className="badge">
        <small>Hello, I am</small>
        <strong>{name || "Your name"}</strong>
      </div>
      <input aria-label="Name" placeholder="Type your name" value={name} onChange={(e) => setName(e.target.value)} />
    </>
  );
}`,
  "react-limit": `import { useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const left = 80 - text.length;

  return (
    <div className="write">
      <textarea aria-label="Post" rows="4" placeholder="What did you learn today?" value={text} onChange={(e) => setText(e.target.value)}></textarea>
      <div className="foot">
        <small className={left < 0 ? "left over" : "left"}>{left} left</small>
        <button disabled={text === "" || left < 0}>Post</button>
      </div>
    </div>
  );
}`,
  "react-tip": `import { useState } from "react";

export default function App() {
  const bill = 1200;
  const [tip, setTip] = useState(10);
  const [people, setPeople] = useState(4);
  const each = Math.round((bill * (1 + tip / 100)) / people);

  return (
    <div className="split">
      <p>Each person pays</p>
      <p className="each">₹{each}</p>
      <label>
        Tip <b className="tip">{tip}%</b>
        <input type="range" aria-label="Tip" min="0" max="30" step="5" value={tip} onChange={(e) => setTip(Number(e.target.value))} />
      </label>
      <label>
        People <b className="people">{people}</b>
        <input type="range" aria-label="People" min="1" max="10" value={people} onChange={(e) => setPeople(Number(e.target.value))} />
      </label>
    </div>
  );
}`,
  "react-pizza": `import { useState } from "react";

const sizes = { small: 199, medium: 349, large: 499 };

export default function App() {
  const [size, setSize] = useState("small");
  const [cheese, setCheese] = useState(false);
  const price = sizes[size] + (cheese ? 50 : 0);

  return (
    <div className="order">
      <div className={cheese ? "pizza cheesy" : "pizza"}></div>
      <label>
        Size
        <select value={size} onChange={(e) => setSize(e.target.value)}>
          <option value="small">Small</option>
          <option value="medium">Medium</option>
          <option value="large">Large</option>
        </select>
      </label>
      <label className="tick">
        <input type="checkbox" checked={cheese} onChange={(e) => setCheese(e.target.checked)} />
        Extra cheese
      </label>
      <button>Order for ₹{price}</button>
    </div>
  );
}`,
  "react-fields": `import { useState } from "react";

export default function App() {
  const [trip, setTrip] = useState({ from: "Indore", to: "", date: "" });

  function change(e) {
    setTrip({ ...trip, [e.target.name]: e.target.value });
  }

  return (
    <form className="trip">
      <label>From <input name="from" value={trip.from} onChange={change} /></label>
      <label>To <input name="to" value={trip.to} onChange={change} /></label>
      <label>Date <input name="date" type="date" value={trip.date} onChange={change} /></label>
      <p className="sum">{trip.from} to {trip.to || "…"}, {trip.date || "any day"}</p>
    </form>
  );
}`,
  "react-submit": `import { useState } from "react";

export default function App() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState(false);
  const [sent, setSent] = useState(false);

  function send(e) {
    e.preventDefault();
    if (!email.includes("@")) return setError(true);
    setError(false);
    setSent(true);
  }

  return (
    <section className="letter">
      <h2>One small lesson, every Monday</h2>
      {sent ? (
        <p className="done">Thank you. We wrote to {email}</p>
      ) : (
        <form onSubmit={send}>
          <input aria-label="Email" placeholder="you@mail.in" value={email} onChange={(e) => setEmail(e.target.value)} />
          {error && <p className="error">Please check the email</p>}
          <button>Send it to me</button>
        </form>
      )}
    </section>
  );
}`,
  "react-password": `import { useState } from "react";

const words = ["Too weak", "Weak", "Good", "Strong"];

export default function App() {
  const [text, setText] = useState("");
  const [shown, setShown] = useState(false);
  const points = [text.length >= 8, /\\d/.test(text), /[A-Z]/.test(text)].filter(Boolean).length;

  return (
    <div className="lock">
      <h2>New password</h2>
      <div className="field">
        <input type={shown ? "text" : "password"} aria-label="Password" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="button" onClick={() => setShown(!shown)}>{shown ? "Hide" : "Show"}</button>
      </div>
      <div className={"meter s" + points}><i></i><i></i><i></i></div>
      <p className="word">{words[points]}</p>
    </div>
  );
}`,
  "react-add": `import { useState } from "react";

export default function App() {
  const [items, setItems] = useState(["Milk", "Bread"]);
  const [text, setText] = useState("");

  function add(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setItems([...items, text.trim()]);
    setText("");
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
  "react-remove": `import { useState } from "react";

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
      {tags.length === 0 ? <p className="none">No filters</p> : (
        <ul>
          {tags.map((tag) => (
            <li key={tag.id}>
              {tag.name}
              <button aria-label={"Remove " + tag.name} onClick={() => setTags(tags.filter((t) => t.id !== tag.id))}>×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}`,
  "react-done": `import { useState } from "react";

export default function App() {
  const [habits, setHabits] = useState([
    { id: 1, name: "Walk for 20 minutes", done: true },
    { id: 2, name: "Read ten pages", done: false },
    { id: 3, name: "Practise the sitar", done: false },
    { id: 4, name: "Sleep before eleven", done: false },
  ]);
  const done = habits.filter((h) => h.done).length;

  function turn(id) {
    setHabits(habits.map((h) => (h.id === id ? { ...h, done: !h.done } : h)));
  }

  return (
    <div className="day">
      <p className="count">{done} of {habits.length}</p>
      <div className="bar"><div className="fill" style={{ width: (done / habits.length) * 100 + "%" }}></div></div>
      {habits.map((h) => (
        <button key={h.id} className={h.done ? "habit done" : "habit"} onClick={() => turn(h.id)}>
          {h.name}
        </button>
      ))}
    </div>
  );
}`,
  "react-quantity": `import { useState } from "react";

export default function App() {
  const [cart, setCart] = useState([
    { id: "tea", name: "Assam tea", price: 180, count: 2 },
    { id: "honey", name: "Forest honey", price: 320, count: 1 },
  ]);
  const total = cart.reduce((sum, x) => sum + x.price * x.count, 0);

  function change(id, by) {
    setCart(cart.map((x) => (x.id === id ? { ...x, count: x.count + by } : x)).filter((x) => x.count > 0));
  }

  return (
    <div className="cart">
      <ul>
        {cart.map((x) => (
          <li key={x.id}>
            <div><strong>{x.name}</strong><small>₹{x.price}</small></div>
            <button aria-label={"Less " + x.id} onClick={() => change(x.id, -1)}>−</button>
            <b>{x.count}</b>
            <button aria-label={"More " + x.id} onClick={() => change(x.id, 1)}>+</button>
          </li>
        ))}
      </ul>
      <p className="total">Total <strong>₹{total}</strong></p>
      <button className="pay" disabled={cart.length === 0}>Pay</button>
    </div>
  );
}`,
  "react-rename": `import { useState } from "react";

export default function App() {
  const [folders, setFolders] = useState([
    { id: 1, name: "Photos" },
    { id: 2, name: "College" },
    { id: 3, name: "Music" },
  ]);
  const [editing, setEditing] = useState(null);
  const [text, setText] = useState("");

  function open(f) {
    setEditing(f.id);
    setText(f.name);
  }
  function save() {
    setFolders(folders.map((f) => (f.id === editing ? { ...f, name: text } : f)));
    setEditing(null);
  }

  return (
    <ul className="folders">
      {folders.map((f) => (
        <li key={f.id}>
          {editing === f.id ? (
            <>
              <input aria-label="Name" value={text} onChange={(e) => setText(e.target.value)} />
              <button onClick={save}>Save</button>
            </>
          ) : (
            <>
              <span>{f.name}</span>
              <button onClick={() => open(f)}>Rename</button>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}`,
  "react-search": `import { useState } from "react";

const books = [
  { id: 1, title: "Godaan", by: "Premchand" },
  { id: 2, title: "Malgudi Days", by: "R. K. Narayan" },
  { id: 3, title: "The Guide", by: "R. K. Narayan" },
  { id: 4, title: "Gitanjali", by: "Rabindranath Tagore" },
];

export default function App() {
  const [text, setText] = useState("");
  const found = books.filter((b) => (b.title + " " + b.by).toLowerCase().includes(text.toLowerCase()));

  return (
    <div className="shelf">
      <input aria-label="Search" placeholder="Title or writer" value={text} onChange={(e) => setText(e.target.value)} />
      {found.length === 0 && <p className="none">No book for “{text}”</p>}
      <ul>
        {found.map((b) => (
          <li key={b.id}><strong>{b.title}</strong><small>{b.by}</small></li>
        ))}
      </ul>
    </div>
  );
}`,
  "react-sort": `import { useState } from "react";

const players = [
  { id: 1, name: "Smriti", runs: 412, sixes: 9 },
  { id: 2, name: "Harman", runs: 388, sixes: 17 },
  { id: 3, name: "Jemimah", runs: 451, sixes: 6 },
  { id: 4, name: "Deepti", runs: 206, sixes: 4 },
];
const columns = ["name", "runs", "sixes"];

export default function App() {
  const [by, setBy] = useState(null);
  const [down, setDown] = useState(false);
  const shown = [...players];
  if (by) shown.sort((a, b) => (a[by] < b[by] ? -1 : 1) * (down ? -1 : 1));

  function sort(column) {
    setDown(column === by ? !down : false);
    setBy(column);
  }

  return (
    <table className="players">
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c}><button className={c !== by ? "" : down ? "down" : "up"} onClick={() => sort(c)}>{c}</button></th>
          ))}
        </tr>
      </thead>
      <tbody>
        {shown.map((p) => (
          <tr key={p.id}><td>{p.name}</td><td>{p.runs}</td><td>{p.sixes}</td></tr>
        ))}
      </tbody>
    </table>
  );
}`,
  "react-lift": `import { useState } from "react";

function Field({ label, value, onChange }) {
  return (
    <label className="field">
      {label}
      <input type="number" aria-label={label} value={Math.round(value)} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export default function App() {
  const [celsius, setCelsius] = useState(20);

  return (
    <div className="convert">
      <Field label="Celsius" value={celsius} onChange={setCelsius} />
      <span className="same">=</span>
      <Field label="Fahrenheit" value={celsius * 9 / 5 + 32} onChange={(f) => setCelsius((f - 32) * 5 / 9)} />
    </div>
  );
}`,
  "react-tell": `import { useState } from "react";

function Adder({ onAdd }) {
  const [text, setText] = useState("");

  function send(e) {
    e.preventDefault();
    onAdd(text);
    setText("");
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
      <h2>{wishes.length} wishes</h2>
      <ul>{wishes.map((w, i) => <li key={i}>{w}</li>)}</ul>
      <Adder onAdd={(wish) => setWishes([...wishes, wish])} />
    </div>
  );
}`,
  "react-tabs": `import { useState } from "react";

function Tabs({ items }) {
  const [active, setActive] = useState(0);

  return (
    <div className="tabs">
      <div className="row">
        {items.map((item, i) => (
          <button key={item.label} className={i === active ? "tab on" : "tab"} onClick={() => setActive(i)}>{item.label}</button>
        ))}
      </div>
      <div className="panel">{items[active].content}</div>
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
  "react-accordion": `import { useState } from "react";

const faq = [
  { id: 1, q: "Do I need a laptop?", a: "Yes. Any laptop from the last eight years is fine." },
  { id: 2, q: "What if I miss a class?", a: "Every class is recorded. You can watch it the same evening." },
  { id: 3, q: "Will I get a certificate?", a: "Yes, after your last project." },
];

function Question({ q, a, open, onToggle }) {
  return (
    <li className={open ? "question open" : "question"}>
      <button onClick={onToggle}>{q}</button>
      {open && <p>{a}</p>}
    </li>
  );
}

export default function App() {
  const [openId, setOpenId] = useState(null);

  return (
    <ul className="faq">
      {faq.map((f) => (
        <Question key={f.id} q={f.q} a={f.a} open={openId === f.id} onToggle={() => setOpenId(openId === f.id ? null : f.id)} />
      ))}
    </ul>
  );
}`,
  "react-stars": `import { useState } from "react";

function Stars({ value, onChange }) {
  const [over, setOver] = useState(0);

  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          aria-label={n + (n === 1 ? " star" : " stars")}
          className={n <= (over || value) ? "on" : ""}
          onClick={() => onChange(n)}
          onMouseEnter={() => setOver(n)}
          onMouseLeave={() => setOver(0)}
        >★</button>
      ))}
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
  "react-dialog": `import { useState } from "react";

function Dialog({ open, onClose, children }) {
  if (!open) return null;

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <h2>Your plan: Free</h2>
      <button className="buy" onClick={() => setOpen(true)}>See Pro</button>
      <Dialog open={open} onClose={() => setOpen(false)}>
        <h2>Go Pro</h2>
        <p>All projects, for ₹99 a month. You can stop at any time.</p>
        <button className="later" onClick={() => setOpen(false)}>Not now</button>
      </Dialog>
    </>
  );
}`,
  "react-title": `import { useEffect, useState } from "react";

export default function App() {
  const [unread, setUnread] = useState(2);

  useEffect(() => {
    document.title = unread ? "(" + unread + ") Chat" : "Chat";
  }, [unread]);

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
  "react-stopwatch": `import { useEffect, useState } from "react";

export default function App() {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);

  function reset() {
    setSeconds(0);
    setRunning(false);
  }

  return (
    <div className={running ? "watch running" : "watch"}>
      <div className="dial"><span className="time">{seconds}</span></div>
      <div className="keys">
        <button onClick={reset}>Reset</button>
        <button className="go" onClick={() => setRunning(!running)}>{running ? "Stop" : "Start"}</button>
      </div>
    </div>
  );
}`,
  "react-remember": `import { useEffect, useState } from "react";

export default function App() {
  const [note, setNote] = useState(() => localStorage.getItem("note") || "");

  useEffect(() => {
    localStorage.setItem("note", note);
  }, [note]);

  return (
    <div className="diary">
      <h2>Today</h2>
      <textarea aria-label="Note" rows="7" placeholder="Dear diary…" value={note} onChange={(e) => setNote(e.target.value)}></textarea>
      <p>{note.length} letters</p>
    </div>
  );
}`,
  "react-fetch": `import { useEffect, useState } from "react";

function People({ url }) {
  const [people, setPeople] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error("No answer");
        return r.json();
      })
      .then(setPeople)
      .catch(() => setError(true));
  }, [url]);

  if (error) return <p className="error">Something went wrong</p>;
  if (people === null) return <p className="wait">Loading</p>;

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
  "react-race": `import { useEffect, useState } from "react";

const cities = ["Indore", "Delhi", "Puri"];

export default function App() {
  const [city, setCity] = useState("Indore");
  const [degrees, setDegrees] = useState(null);

  useEffect(() => {
    let old = false;
    setDegrees(null);
    fetch("/api/weather/" + city)
      .then((r) => r.json())
      .then((d) => {
        if (!old) setDegrees(d.degrees);
      });
    return () => { old = true; };
  }, [city]);

  return (
    <div className="sky">
      <h2>{city}</h2>
      <p className="degrees">{degrees ?? "…"}°</p>
      <div className="cities">
        {cities.map((c) => (
          <button key={c} className={c === city ? "on" : ""} onClick={() => setCity(c)}>{c}</button>
        ))}
      </div>
    </div>
  );
}`,
  "react-keys": `import { useEffect, useState } from "react";

const steps = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
const inside = (n) => Math.max(0, Math.min(4, n));

export default function App() {
  const [at, setAt] = useState({ x: 2, y: 2 });

  useEffect(() => {
    function move(e) {
      const step = steps[e.key];
      if (!step) return;
      e.preventDefault();
      setAt((p) => ({ x: inside(p.x + step[0]), y: inside(p.y + step[1]) }));
    }
    window.addEventListener("keydown", move);
    return () => window.removeEventListener("keydown", move);
  }, []);

  return (
    <>
      <div className="field">
        <span className="fox" style={{ left: at.x * 20 + "%", top: at.y * 20 + "%" }}></span>
      </div>
      <p>Click on the field, then use the arrow keys</p>
    </>
  );
}`,
  "react-debounce": `import { useEffect, useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const [songs, setSongs] = useState([]);

  useEffect(() => {
    if (!text) {
      setSongs([]);
      return;
    }
    const timer = setTimeout(() => {
      fetch("/api/songs?q=" + text).then((r) => r.json()).then(setSongs);
    }, 400);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div className="find">
      <input aria-label="Search" placeholder="Search songs" value={text} onChange={(e) => setText(e.target.value)} />
      <ul>
        {songs.map((s) => <li key={s}>{s}</li>)}
      </ul>
    </div>
  );
}`,
  "react-focus": `import { useRef, useState } from "react";

export default function App() {
  const [text, setText] = useState("");
  const field = useRef(null);

  function clear() {
    setText("");
    field.current.focus();
  }

  return (
    <div className="map">
      <div className="top">
        <input ref={field} aria-label="Place" placeholder="Where to?" value={text} onChange={(e) => setText(e.target.value)} />
        {text && <button className="clear" onClick={clear}>Clear</button>}
      </div>
      <button className="search" onClick={() => field.current.focus()}>Search</button>
    </div>
  );
}`,
  "react-use-toggle": `import { useState } from "react";

function useToggle(start) {
  const [on, setOn] = useState(start);
  return [on, () => setOn((v) => !v)];
}

function Switch({ label, start }) {
  const [on, toggle] = useToggle(start);

  return (
    <button className={on ? "switch on" : "switch"} onClick={toggle}>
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
  "react-use-stored": `import { useEffect, useState } from "react";

function useStored(key, start) {
  const [value, setValue] = useState(() => {
    const kept = localStorage.getItem(key);
    return kept === null ? start : JSON.parse(kept);
  });

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);

  return [value, setValue];
}

export default function App() {
  const [size, setSize] = useStored("size", 20);
  const [name, setName] = useStored("name", "");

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
  "react-reducer": `import { useReducer } from "react";

const paints = ["#ef4444", "#f59e0b", "#10b981", "#3b82f6", "#8b5cf6"];

function reducer(state, action) {
  switch (action.type) {
    case "add":
      return { past: [...state.past, state.now], now: [...state.now, action.colour] };
    case "clear":
      return { past: [...state.past, state.now], now: [] };
    case "undo":
      if (state.past.length === 0) return state;
      return { past: state.past.slice(0, -1), now: state.past.at(-1) };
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
  "react-context": `import { createContext, useContext, useState } from "react";

const words = {
  en: { title: "Fresh every morning", order: "Order now" },
  hi: { title: "हर सुबह ताज़ा", order: "अभी मँगाएँ" },
};
const Lang = createContext("en");

function Title() {
  const lang = useContext(Lang);
  return <h2>{words[lang].title}</h2>;
}
function Order() {
  const lang = useContext(Lang);
  return <button className="order">{words[lang].order}</button>;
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
      <Lang value={lang}>
        <Page />
      </Lang>
    </div>
  );
}`,
  "react-memo": `import { useMemo, useState } from "react";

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
  const best = useMemo(() => rank(films, text), [text]);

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
  "react-app-todo": `import { useEffect, useState } from "react";

const filters = ["All", "Open", "Done"];

export default function App() {
  const [tasks, setTasks] = useState(() => JSON.parse(localStorage.getItem("todo")) || []);
  const [text, setText] = useState("");
  const [filter, setFilter] = useState("All");
  const shown = tasks.filter((t) => filter === "All" || t.done === (filter === "Done"));

  useEffect(() => {
    localStorage.setItem("todo", JSON.stringify(tasks));
  }, [tasks]);

  function add(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setTasks([{ id: Date.now() + Math.random(), text: text.trim(), done: false }, ...tasks]);
    setText("");
  }
  const turn = (id) => setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id) => setTasks(tasks.filter((t) => t.id !== id));

  return (
    <div className="todo">
      <header>
        <h1>Today</h1>
        <p className="count">{tasks.filter((t) => !t.done).length} open</p>
      </header>

      <form onSubmit={add}>
        <input aria-label="New task" placeholder="What comes next?" value={text} onChange={(e) => setText(e.target.value)} />
        <button>Add</button>
      </form>

      <div className="filters">
        {filters.map((f) => <button key={f} className={f === filter ? "on" : ""} onClick={() => setFilter(f)}>{f}</button>)}
      </div>

      <ul>
        {shown.map((t) => (
          <li key={t.id} className={t.done ? "task done" : "task"}>
            <button className="tick" aria-label={"Done: " + t.text} onClick={() => turn(t.id)}></button>
            <span>{t.text}</span>
            <button className="cross" aria-label={"Remove " + t.text} onClick={() => remove(t.id)}>×</button>
          </li>
        ))}
      </ul>
    </div>
  );
}`,
  "react-app-quiz": `import { useState } from "react";

const quiz = [
  { q: "Which planet has the most moons?", options: ["Mars", "Saturn", "Venus", "Earth"], right: "Saturn" },
  { q: "Who wrote the national anthem of India?", options: ["Tagore", "Premchand", "Nehru", "Iqbal"], right: "Tagore" },
  { q: "How many strings does a guitar have?", options: ["Four", "Five", "Six", "Seven"], right: "Six" },
];

export default function App() {
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [points, setPoints] = useState(0);
  const question = quiz[at];

  function choose(option) {
    setChosen(option);
    if (option === question.right) setPoints(points + 1);
  }
  function next() {
    setAt(at + 1);
    setChosen(null);
  }
  function again() {
    setAt(0);
    setChosen(null);
    setPoints(0);
  }
  function look(option) {
    if (chosen === null) return "";
    if (option === question.right) return "right";
    return option === chosen ? "wrong" : "";
  }

  if (!question) {
    return (
      <div className="quiz end">
        <h2>{points} of {quiz.length}</h2>
        <button className="next" onClick={again}>Again</button>
      </div>
    );
  }

  return (
    <div className="quiz">
      <div className="bar"><div className="fill" style={{ width: ((at + (chosen ? 1 : 0)) / quiz.length) * 100 + "%" }}></div></div>
      <h2>{question.q}</h2>
      <div className="options">
        {question.options.map((o) => (
          <button key={o} className={look(o)} disabled={chosen !== null} onClick={() => choose(o)}>{o}</button>
        ))}
      </div>
      {chosen && <button className="next" onClick={next}>Next</button>}
    </div>
  );
}`,
  "react-app-shop": `import { useState } from "react";

const products = [
  { id: "cup", name: "Clay cup", price: 249, colour: "#c2703d" },
  { id: "bowl", name: "Blue bowl", price: 599, colour: "#2f6f9f" },
  { id: "vase", name: "Tall vase", price: 899, colour: "#5a7d5a" },
  { id: "plate", name: "Sun plate", price: 399, colour: "#d9a441" },
];

export default function App() {
  const [cart, setCart] = useState({});
  const lines = products.filter((p) => cart[p.id]);
  const count = lines.reduce((sum, p) => sum + cart[p.id], 0);
  const total = lines.reduce((sum, p) => sum + cart[p.id] * p.price, 0);
  const add = (id) => setCart({ ...cart, [id]: (cart[id] || 0) + 1 });

  return (
    <div className="shop">
      <header><h1>Mitti</h1><span className="badge">{count}</span></header>

      <div className="grid">
        {products.map((p) => (
          <article key={p.id}>
            <div className={"pot " + p.id} style={{ backgroundColor: p.colour }}></div>
            <h3>{p.name}</h3>
            <p>₹{p.price}</p>
            <button aria-label={"Add " + p.name} onClick={() => add(p.id)}>Add</button>
          </article>
        ))}
      </div>

      <section className="cart">
        <h2>Your cart</h2>
        <ul>
          {lines.map((p) => (
            <li key={p.id}><span>{cart[p.id]} × {p.name}</span><b>₹{cart[p.id] * p.price}</b></li>
          ))}
        </ul>
        {count === 0 && <p className="empty">Nothing here yet</p>}
        <p className="ship">{total >= 1000 ? "Free delivery" : "₹" + (1000 - total) + " more for free delivery"}</p>
        <p className="total">Total <b>₹{total}</b></p>
      </section>
    </div>
  );
}`,
  "react-app-xo": `import { useState } from "react";

const lines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export default function App() {
  const [cells, setCells] = useState(Array(9).fill(""));
  const filled = cells.filter(Boolean).length;
  const turn = filled % 2 === 0 ? "X" : "O";
  const row = lines.find(([a, b, c]) => cells[a] && cells[a] === cells[b] && cells[a] === cells[c]);

  let news = turn + " plays";
  if (row) news = cells[row[0]] + " wins";
  else if (filled === 9) news = "Draw";

  function set(i) {
    if (cells[i] || row) return;
    setCells(cells.map((c, n) => (n === i ? turn : c)));
  }

  return (
    <div className="game">
      <h2>{news}</h2>
      <div className="board">
        {cells.map((c, i) => (
          <button key={i} aria-label={"Field " + (i + 1)} className={row && row.includes(i) ? "cell win" : "cell"} onClick={() => set(i)}>{c}</button>
        ))}
      </div>
      <button className="again" onClick={() => setCells(Array(9).fill(""))}>New game</button>
    </div>
  );
}`,
  "react-app-money": `import { useState } from "react";

const groups = ["Food", "Travel", "Home", "Income"];
const first = [
  { id: 1, text: "Salary", amount: 24000, group: "Income" },
  { id: 2, text: "Rent", amount: 4000, group: "Home" },
  { id: 3, text: "Vegetables", amount: 1600, group: "Food" },
];
const money = (n) => "₹" + n.toLocaleString("en-IN");

export default function App() {
  const [lines, setLines] = useState(first);
  const [form, setForm] = useState({ text: "", amount: "", group: "Food" });
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const sum = (group) => lines.filter((l) => l.group === group).reduce((all, l) => all + l.amount, 0);
  const costs = groups
    .filter((g) => g !== "Income")
    .map((g) => ({ group: g, amount: sum(g) }))
    .filter((c) => c.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const balance = sum("Income") - costs.reduce((all, c) => all + c.amount, 0);

  function add(e) {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.text.trim() || !(amount > 0)) return;
    setLines([{ id: Date.now() + Math.random(), text: form.text.trim(), amount, group: form.group }, ...lines]);
    setForm({ ...form, text: "", amount: "" });
  }

  return (
    <div className="money">
      <p>Left this month</p>
      <p className="balance">{money(balance)}</p>

      <div className="bars">
        {costs.map((c) => (
          <div key={c.group} className="bar">
            <span>{c.group}</span>
            <i style={{ width: (c.amount / costs[0].amount) * 100 + "%" }}></i>
            <b>{money(c.amount)}</b>
          </div>
        ))}
      </div>

      <form onSubmit={add}>
        <input name="text" aria-label="Text" placeholder="What for?" value={form.text} onChange={change} />
        <input name="amount" aria-label="Amount" type="number" placeholder="₹" value={form.amount} onChange={change} />
        <select name="group" aria-label="Group" value={form.group} onChange={change}>
          {groups.map((g) => <option key={g}>{g}</option>)}
        </select>
        <button>Add</button>
      </form>

      <ul>
        {lines.map((l) => (
          <li key={l.id}><span>{l.text}<small>{l.group}</small></span><b>{l.group === "Income" ? "+" : "−"} {money(l.amount)}</b></li>
        ))}
      </ul>
    </div>
  );
}`,
  "react-app-memory": `import { useEffect, useState } from "react";

const cards = ["♥", "♣", "★", "♦", "♣", "♦", "♥", "★"];

export default function App() {
  const [open, setOpen] = useState([]);
  const [found, setFound] = useState([]);
  const [moves, setMoves] = useState(0);
  const isUp = (i) => open.includes(i) || found.includes(cards[i]);

  useEffect(() => {
    if (open.length < 2) return;
    const [a, b] = open;
    if (cards[a] === cards[b]) {
      setFound((f) => [...f, cards[a]]);
      setOpen([]);
      return;
    }
    const timer = setTimeout(() => setOpen([]), 800);
    return () => clearTimeout(timer);
  }, [open]);

  function turn(i) {
    if (open.length === 2 || isUp(i)) return;
    if (open.length === 1) setMoves(moves + 1);
    setOpen([...open, i]);
  }
  function mix() {
    setOpen([]);
    setFound([]);
    setMoves(0);
  }

  return (
    <div className="memory">
      <h2>{found.length === cards.length / 2 ? "You did it" : "Find the pairs"}</h2>
      <p className="moves">Moves: {moves}</p>
      <div className="cards">
        {cards.map((card, i) => (
          <button key={i} aria-label={"Card " + (i + 1)} className={isUp(i) ? "card up" : "card"} onClick={() => turn(i)}>
            <span>{card}</span>
          </button>
        ))}
      </div>
      <button className="mix" onClick={mix}>Mix again</button>
    </div>
  );
}`,
};
