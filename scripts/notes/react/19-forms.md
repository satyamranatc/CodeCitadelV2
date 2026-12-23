# Forms
part: Stage 3: State and hooks
> Who owns what's typed, you or the browser? Controlled fields, one function for all, and kind messages.
---
## Who's holding the pen?
Two ways to fill in a form at an office. Either the official says "Here, write", and in the end he reads what you've written. Or he sits at the computer, you *tell* him each word, he types it, and turns the screen towards you.

In the first case the paper knows the answer. In the second *he* does, all the time, and he can say at once: "One digit is missing."

React knows both. The second is called **controlled**.

```app
import { useState } from "react";

export default function App() {
  const [name, setName] = useState("");
  return (
    <>
      <label>Name <input value={name} onChange={(e) => setName(e.target.value)} /></label>
      <p>{name ? `Hello, ${name}! ${name.length} letters.` : "Who are you?"}</p>
      <button onClick={() => setName("")}>Clear</button>
    </>
  );
}
%%
%%
type Name=Diya
see Hello, Diya! 4 letters
click Clear
see Who are you?
```

It goes in a circle: you type, `onChange`, state, new picture, `value`. The field shows only what's in the state. Leave out `onChange`, and nobody can type any more. Try it in your own project once, it's a strange feeling.

## Many fields, one function
Ten fields, ten `useState`? No. One object, and the name of the field tells you which one is meant:

```app
import { useState } from "react";

export default function App() {
  const [form, setForm] = useState({ name: "", batch: "morning", news: false });

  function change(e) {
    const { name, type, value, checked } = e.target;
    setForm((old) => ({ ...old, [name]: type === "checkbox" ? checked : value }));
  }

  return (
    <form className="grid">
      <label>Name <input name="name" value={form.name} onChange={change} /></label>
      <label>Batch{" "}
        <select name="batch" value={form.batch} onChange={change}>
          <option value="morning">Morning</option>
          <option value="evening">Evening</option>
        </select>
      </label>
      <label><input type="checkbox" name="news" checked={form.news} onChange={change} />Tell me about new courses</label>
      <pre>{JSON.stringify(form)}</pre>
    </form>
  );
}
%%
.grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; justify-items: start; } pre { background: #f1f6f6; padding: 10px; border-radius: 10px; white-space: pre-wrap; overflow-wrap: anywhere; margin: 0; }
%%
type Name=Asha
type Batch=evening
click Tell me about new courses
see {"name":"Asha","batch":"evening","news":true}
```

`[name]` in square brackets is from chapter 4. A checkbox has `checked` and not `value`.

## Checking kindly
*When* do you say that something's wrong? Not at the first letter. The person has only just begun. Only when they leave the field, and when they send.

```app
import { useState } from "react";

function check(form) {
  const wrong = {};
  if (!form.name.trim()) wrong.name = "What may we call you?";
  if (!/^[6-9]\d{9}$/.test(form.phone)) wrong.phone = `Ten digits please. You have ${form.phone.length}.`;
  return wrong;
}

export default function App() {
  const [form, setForm] = useState({ name: "", phone: "" });
  const [seen, setSeen] = useState({});
  const [done, setDone] = useState(false);
  const wrong = check(form);

  const field = (name, label) => (
    <div>
      <label htmlFor={name}>{label}</label>
      <input
        id={name} name={name} value={form[name]}
        aria-invalid={Boolean(seen[name] && wrong[name])} aria-describedby={`${name}-help`}
        onChange={(e) => setForm({ ...form, [name]: e.target.value })}
        onBlur={() => setSeen({ ...seen, [name]: true })}
      />
      <small id={`${name}-help`}>{seen[name] && wrong[name]}</small>
    </div>
  );

  function send(e) {
    e.preventDefault();
    setSeen({ name: true, phone: true });
    if (Object.keys(wrong).length === 0) setDone(true);
  }

  if (done) return <p>Thank you, {form.name}. We'll call you.</p>;
  return <form onSubmit={send}>{field("name", "Name")}{field("phone", "Mobile")}<button>Send</button></form>;
}
%%
form > div { margin-bottom: 12px; } label, small { display: block; } small { color: #a3211a; min-height: 1.4em; } input { width: 100%; margin: 4px 0 0; } [aria-invalid="true"] { border-color: #a3211a; }
%%
click Send
see What may we call you?
see You have 0
type Name=Asha
type Mobile=9826012345
click Send
see Thank you, Asha
```

Have you noticed? `wrong` isn't a state. It can be *worked out* from the form. Date of birth, not age.

## Leaving it to the paper
If you only need the values when sending, you needn't hold anything in the state:

```jsx
function send(e) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.currentTarget));
}

<input name="email" defaultValue={user.email} />
```

This is called **uncontrolled**. `defaultValue` instead of `value`: "Begin with this, and then it's yours."

| | Controlled | Uncontrolled |
|---|---|---|
| Who knows the value | Your state | The browser |
| Good for | Live hints, dependent fields | Simple forms, files |
| Code | More | Less |

A file field can never be controlled. The browser doesn't let anybody fill it in for you, and that's a good thing.

::: mistake
`useState()` without a starting value, and then `value={name}`. At first it's `undefined`, later text, and React warns: *changing an uncontrolled input to be controlled*. Always begin with `""`.
:::

::: class
A good teacher doesn't take away the notebook after the first word: "Wrong!" She waits until the child looks up. Then she says exactly what's missing, not only *that* something is.
:::

### A "stupid" question: does it draw again with every letter? Isn't that slow?
Yes, and no. A picture takes a thousandth of a second. You'd need a very large form to notice, and for that there are libraries in chapter 42.

## Check yourself
::: ask What makes a field "controlled"?
`value` comes from the state, and `onChange` writes into the state.
:::
::: ask Why e.target.name in square brackets?
It takes the value of the variable as the field name. So one function serves all fields.
:::
::: ask Why don't the messages belong in the state?
They can be worked out from the values. In the state they could disagree with them.
:::
::: ask Interview: controlled or uncontrolled?
Controlled if something depends on what's being typed: hints, formatting, other fields. Uncontrolled with `FormData` if I need the values only when sending. The server checks again in either case.
:::
::: try Build a form that only shows "Which college?" if "I'm a student" is ticked.
And if somebody unticks it again, should the college stay or go? There's no right answer. But you must have decided.
:::

::: remember
Who's holding the pen? One function, many fields. Begin with an empty text. And don't scold at the first letter.
:::
