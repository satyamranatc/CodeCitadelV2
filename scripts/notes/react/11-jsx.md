# JSX
part: Stage 2: First steps in React
> HTML in JavaScript? What it really is, and the five rules that are different.
---
## A form with blank spaces
"Dear ______, your batch begins on ______." The office has a sheet like that. The sentence stands there, only the holes are filled in each time.

JSX is that sheet. It looks like HTML, and wherever something changes, there's a hole with curly brackets.

```app
export default function App() {
  const name = "Asha";
  const marks = [78, 92, 85];

  return (
    <div>
      <h2>Hello, {name}!</h2>
      <p>Your best: {Math.max(...marks)}</p>
      <p>Tests written: {marks.length}</p>
    </div>
  );
}
%%
%%
see Hello, Asha!
see best: 92
```

Between `{` and `}` you may write *anything that gives a value*. So a calculation, a function call, a ternary. No `if`, no `for`: they don't give a value. That's why chapter 1 made such a fuss about it.

## It isn't HTML
The browser never sees JSX. Before that, it's translated:

@art compare
{"left":{"title":"You write","sub":"JSX","points":["`<h2 className=\"big\">Hi</h2>`"]},"right":{"title":"The browser gets","sub":"JavaScript","points":["`jsx(\"h2\", { className: \"big\", children: \"Hi\" })`","And that gives an object: `{ type: \"h2\", props: { … } }`"]}}
So every piece of JSX is a value. You can put it into a variable, into a list, and return it.
@end

This one thought explains everything else. Why `return` can only give *one* element? Because a function gives back one value. Why `class` is called `className`? Because `class` already means something else in JavaScript.

## The five rules
**1. One box around everything.** If you don't want an extra `div`, take the empty box `<>…</>`, called a **fragment**:

```app
export default function App() {
  return (
    <>
      <h3>Python</h3>
      <p>In the evening, from January</p>
    </>
  );
}
%%
%%
see Python
```

**2. Everything is closed.** `<br />`, `<img />`, `<input />`.

**3. Some names are different:**

| HTML | JSX |
|---|---|
| `class` | `className` |
| `for` | `htmlFor` |
| `onclick` | `onClick` |
| `tabindex` | `tabIndex` |
| `aria-label`, `data-id` | stay the same |

**4. `style` is an object:** two pairs of brackets. The outer one is the hole, the inner one is the object.

```app
export default function App() {
  const done = 70;
  return (
    <div style={{ background: "#e3f1f1", borderRadius: 99 }}>
      <div className="bar" style={{ width: `${done}%` }}>{done}%</div>
    </div>
  );
}
%%
.bar { background: #006d6d; color: white; padding: 4px 12px; border-radius: 99px; text-align: right; font-weight: 600; }
%%
see 70%
```

Use it only for values that are *calculated*. The rest belongs in CSS.

**5. Comments** are written like this: `{/* so */}`.

## What appears, and what doesn't?
```app
export default function App() {
  return (
    <ul>
      <li>Text: {"tea"}</li>
      <li>Number: {0}</li>
      <li>true: {true}</li>
      <li>null: {null}</li>
      <li>List: {["a", "b"].join(", ")}</li>
    </ul>
  );
}
%%
%%
see Number: 0
see List: a, b
not null: null
```

`true`, `false`, `null` and `undefined` leave the place empty. That's practical: in chapter 15 we hide things with it. `0` is shown. And an object? Then React says: *Objects are not valid as a React child*. You wanted to show `{user}` and meant `{user.name}`.

::: mistake
Writing `<p>Hello, name</p>` and wondering why it says "name". Without curly brackets it's only a word on the paper.
:::

::: class
Curly brackets are like switching the language in the middle of a sentence. "Kal milte hain at the station." In JSX you speak HTML. With `{` you switch to JavaScript, with `}` back again. We do it all day without thinking.
:::

### A "stupid" question: we were told to keep HTML and JavaScript apart!
Yes, and there was a good reason for it: things that don't belong together shouldn't be mixed. But a button and what it does *do* belong together. React doesn't cut by languages, but by things.

## Check yourself
::: ask Why doesn't an if work inside curly brackets?
Something with a value has to stand there. An `if` is a command and has none. A ternary does.
:::
::: ask What does <>…</> do?
It gathers several elements into one, without making an extra box on the page.
:::
::: ask "Objects are not valid as a React child". What did you do?
Put a whole object into curly brackets, instead of one of its fields.
:::
::: ask Interview: what is JSX?
A way of writing that's translated into function calls. They give plain objects that describe the page, and React turns them into real elements.
:::
::: try Rewrite your HTML profile card from the CSS notes as JSX. Name, job and picture come from variables.
Count how often React complains. Each of those is one of the five rules.
:::

::: remember
A form with holes. Curly brackets switch to JavaScript. And every piece of JSX is a value.
:::
