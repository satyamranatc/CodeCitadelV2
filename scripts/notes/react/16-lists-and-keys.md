# Lists and Keys
part: Stage 2: First steps in React
> From a list of data to a list on the screen, and what the key is really for.
---
## Roll call without names
A teacher marks the register by *seat*. Seat 1 present, seat 2 absent, seat 3 present. One day a new child sits down right in front, and everybody moves one along. What does the register say now? Seat 2 was absent, so *Kabir* is absent, although he's sitting there waving.

If she'd written down *names*, nothing would have happened. That's all there is to `key`. But let's first look at the list.

## From data to elements
```app
const courses = [
  { id: "py", name: "Python", weeks: 12 },
  { id: "web", name: "Web", weeks: 16 },
  { id: "sql", name: "SQL", weeks: 6 },
];

export default function App() {
  return (
    <ul className="list">
      {courses.map((c) => (
        <li key={c.id}>
          <b>{c.name}</b> {c.weeks} weeks
        </li>
      ))}
    </ul>
  );
}
%%
.list { list-style: none; padding: 0; }
.list li { border: 1px solid #dfe7e8; border-radius: 12px; padding: 12px 16px; margin-bottom: 8px; }
%%
see Python 12 weeks
```

If you forget `key`, React complains in the console. Many write `key={index}` then, and the message is gone. The mistake isn't.

## See it with your own eyes
Two lists. In both, write something into Asha's field. Then press "New one in front".

```app
import { useState } from "react";

function List({ title, people, keyOf }) {
  return (
    <div>
      <h4>{title}</h4>
      {people.map((p, i) => (
        <p key={keyOf(p, i)}>
          {p.name} <input aria-label={`${title}: ${p.name}`} size={10} />
        </p>
      ))}
    </div>
  );
}

export default function App() {
  const [people, setPeople] = useState([
    { id: 1, name: "Asha" }, { id: 2, name: "Kabir" },
  ]);
  const add = () => setPeople([{ id: Date.now(), name: "Diya" }, ...people]);

  return (
    <>
      <button onClick={add}>New one in front</button>
      <List title="By seat" people={people} keyOf={(p, i) => i} />
      <List title="By name" people={people} keyOf={(p) => p.id} />
    </>
  );
}
%%
h4 { margin: 8px 0; }
%%
type By seat: Asha=absent
click New one in front
see Diya
```

On top, the note has jumped to *Diya*. Below, it stayed with Asha. React didn't know that somebody moved along. It only saw: "Seat 1 was there before, seat 1 is there now, so it's the same person with a new name."

**The key says who somebody is, not where they sit.**

## Which key?
| Key | |
|---|---|
| `item.id` from the database | Right, always |
| An ISBN, an email, a slug | Right, if it's really unique |
| The place in the list, `index` | Only if nothing is ever sorted, removed or added |
| `Math.random()` | Never. A new person at every look, everything is thrown away |

If your data has no id, give it one at *birth*, when adding: `crypto.randomUUID()`. Not while drawing.

- Keys only have to be unique among *siblings*.
- They stand on the outermost element in `map`. With a fragment: `<Fragment key={…}>`.
- The component itself doesn't see `key`. If it needs the id, pass it on again as `id`.

## The key as a switch
If a key says who somebody is, a *new* key means "a new person". So you can use it to reset something:

```app
import { useState } from "react";

function Letter({ to }) {
  return <input aria-label="Letter" placeholder={`Dear ${to}…`} />;
}

export default function App() {
  const [to, setTo] = useState("Asha");
  return (
    <>
      <button onClick={() => setTo("Asha")}>Asha</button>
      <button onClick={() => setTo("Kabir")}>Kabir</button>
      <p><Letter key={to} to={to} /></p>
    </>
  );
}
%%
%%
type Letter=I miss you
click Kabir
not I miss you
```

Without the `key`, Kabir would get the letter that was meant for Asha. That has happened in real chat apps.

::: mistake
"The warning is gone, so it's right." `key={index}` only silences the messenger. If you've ever ticked one thing in a list and another got the tick, that's where it came from.
:::

::: class
At the cloakroom you get a number for your coat. Not "the third from the left". Because by the time you come back, four coats have gone.
:::

### A "stupid" question: why can't React see for itself that Asha moved?
How should it? Two lists of boxes. Perhaps Asha moved along, perhaps Asha was *renamed* to Diya. Both look the same. Only you know. The key is how you tell it.

## Check yourself
::: ask What does React use the key for?
To recognise which item is which between two pictures, even if they've moved.
:::
::: ask When is the index all right as a key?
If the list never changes: no sorting, adding, or removing.
:::
::: ask Why never Math.random()?
Each time everything is a stranger. React throws it all away and builds it again. Typed text is lost, and it's slow.
:::
::: ask Interview: what happens with a wrong key?
React connects state to the wrong item: typed text, ticks or animations sit on the neighbour. It's not only a question of speed, it's a wrong result.
:::
::: try Build a to-do list with ticks and a "Remove" for each. First with index as the key. Tick the first, then remove it. What happens?
Then with an id. You'll never forget this chapter again.
:::

::: remember
Who, not where. The id from birth. And a new key means a new person.
:::
