# useReducer
part: Stage 3: State and hooks
> When a lot changes together: say what happened, and let one function decide what follows from it.
---
## The accountant
In a small shop everybody takes money out of the drawer and puts some in. In the evening nothing adds up. Then an accountant comes. From now on nobody touches the drawer. You write a *slip*: "Sold: 2 pens." "Returned: 1 book." He reads the slip, and *he* writes it in the book.

If something's wrong, you look at the slips. Every single thing that has happened is on them.

- The slip is an **action**.
- The accountant is the **reducer**.
- Handing it in is **dispatch**.

```app
import { useReducer } from "react";

function basket(items, action) {
  switch (action.type) {
    case "added": {
      const has = items.some((i) => i.name === action.name);
      return has
        ? items.map((i) => (i.name === action.name ? { ...i, n: i.n + 1 } : i))
        : [...items, { name: action.name, price: action.price, n: 1 }];
    }
    case "removed":
      return items.filter((i) => i.name !== action.name);
    case "emptied":
      return [];
    default:
      throw new Error(`Unknown slip: ${action.type}`);
  }
}

export default function App() {
  const [items, dispatch] = useReducer(basket, []);
  const total = items.reduce((s, i) => s + i.price * i.n, 0);

  return (
    <>
      <button onClick={() => dispatch({ type: "added", name: "Pen", price: 10 })}>Pen</button>
      <button onClick={() => dispatch({ type: "added", name: "Book", price: 80 })}>Book</button>
      <ul>
        {items.map((i) => (
          <li key={i.name}>
            {i.n} × {i.name}{" "}
            <button aria-label={`Remove ${i.name}`} onClick={() => dispatch({ type: "removed", name: i.name })}>Remove</button>
          </li>
        ))}
      </ul>
      <p>Total: <b>₹{total}</b></p>
      <button onClick={() => dispatch({ type: "emptied" })}>Empty</button>
    </>
  );
}
%%
%%
click Pen
click Pen
click Book
see 2 × Pen
see Total: ₹100
click Remove Pen
see Total: ₹80
click Empty
see Total: ₹0
```

## Read the reducer aloud
"Here's the old basket, and here's what happened. Then the new basket is: ..."

`(old, action) => new`. Nothing else. It doesn't ask a server, doesn't roll dice, doesn't write on the wall. It's a pure function, a calculator. And that's why you can test it without a browser, without React:

```run
const reducer = (n, a) => (a.type === "up" ? n + a.by : a.type === "reset" ? 0 : n);

let state = 0;
for (const action of [{ type: "up", by: 5 }, { type: "up", by: 3 }, { type: "reset" }, { type: "up", by: 1 }]) {
  state = reducer(state, action);
  console.log(action.type, "->", state);
}
```

Do you recognise it? It's `reduce` from chapter 5. Many slips, one after the other, and one remembered value. That's where the name comes from.

## Good slips tell what happened
| Weak | Good |
|---|---|
| `setItems` | `added` |
| `setLoading` | `searchStarted` |
| `setErrorAndClear` | `searchFailed` |

Not "Set this field". But: "*This* happened." What follows from it is the accountant's business. Then one slip can change five fields, and none is forgotten.

## useState or useReducer?
| Take useState | Take useReducer |
|---|---|
| One value, or independent ones | Several that change together |
| Two, three ways to change it | Many events, one state |
| You see at a glance what happens | You keep asking, "Who set *that*?" |

If you've got four `set…` in a row in one function, it's time for the accountant.

::: class
In a good hospital every tablet is written down: who, what, when. Not because they don't trust the nurses. But because at three in the morning somebody has to understand what happened at two.
:::

::: mistake
Forgetting `return`, or `items.push(…)` in the reducer. First: the state is `undefined`. Second: same box, nothing's drawn. Both are old friends by now.
:::

### A "stupid" question: isn't that just more to type?
For a counter, yes, and there it would be silly. With a basket, a game or a form with several steps, it's *less*: all the rules are in one place, and the buttons only say what happened.

## Check yourself
::: ask What does a reducer get, and what does it give back?
The old state and an action, and it gives back the new state.
:::
::: ask Why mustn't a reducer ask a server?
It has to be pure: same input, same result. React may call it several times.
:::
::: ask What does a good name for an action look like?
What happened, in the past: `added`, `loginFailed`.
:::
::: ask Interview: when useReducer instead of useState?
When several values change together, or many events act on the same state. The logic is in one testable function, and the components only send actions.
:::
::: try Build noughts and crosses. Slips: "played" with a square, and "restarted". Can somebody win and then still play on?
Not in your game. The accountant refuses that slip: he gives back the old state.
:::

::: remember
Slip, accountant, book. Say what happened, not what to set. And `(old, action) => new`, pure like a calculator.
:::
