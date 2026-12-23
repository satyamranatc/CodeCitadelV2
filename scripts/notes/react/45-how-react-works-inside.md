# How React Works Inside
part: Stage 6: Professional React
> Render and commit, how React compares, what Fiber is, and why hooks need an order.
---
## Lifting the bonnet
You can drive for twenty years without ever opening the bonnet. But if the car makes a strange noise on a mountain road at night, it helps to know which part is the engine and which is the water.

You don't need this chapter to build. You need it to *understand* when something's odd, and in interviews.

## Two phases
@art flow
{"items":[["Something happens","setState, or the first time"],["Render","React calls your functions and makes a new plan. Nothing can be seen yet. May be interrupted, repeated, thrown away"],["Commit","The differences go into the real page. In one go, never interrupted"],["Effects","The page is there. Now useEffect runs"]]}
"To render" doesn't mean "to change the page". It means "to think".
@end

This explains several riddles at once:

- **Why must components be pure?** Because the thinking may happen twice, or be thrown away.
- **Why does an effect only run afterwards?** Because before that the page isn't there yet.
- **Why do you never see a half-finished page?** Because commit happens in one go.

## How does it compare?
Comparing two trees *perfectly* is very expensive. With 1,000 elements it would be about a billion steps. React takes two clever shortcuts. It's called **reconciliation**, or diffing:

**1. Another type: tear it down.** A `<div>` becomes a `<section>`? React doesn't even look inside. Away with everything, state too, and build anew.

**2. Same type, same place: keep it.** Only change what's different. In lists, the `key` decides who is who.

And from rule 2 follows something that puzzles many people:

```app
import { useState } from "react";

function Counter({ who }) {
  const [n, setN] = useState(0);
  return <p><button onClick={() => setN(n + 1)}>{who}: {n}</button></p>;
}

export default function App() {
  const [asha, setAsha] = useState(true);
  return (
    <>
      <button onClick={() => setAsha(!asha)}>Change player</button>
      <h4>Same place</h4>
      {asha ? <Counter who="Asha" /> : <Counter who="Kabir" />}
      <h4>With a key</h4>
      {asha ? <Counter key="a" who="Asha" /> : <Counter key="k" who="Kabir" />}
    </>
  );
}
%%
h4 { margin: 6px 0; } p { margin: 0; }
%%
click Asha: 0
click Asha: 1
click Asha: 0
see Asha: 2
see Asha: 1
click Change player
see Kabir: 2
see Kabir: 0
```

Give Asha points on top, then change the player. Kabir *inherits* them! For React there's "a Counter at this place", before and after. Only the prop is different. With `key` they're two people.

**State doesn't belong to the component. It belongs to the place in the tree.** Read that sentence twice.

## Fiber
In the past React worked in *one* go: once started, it went through to the end. With large trees the page stood still for so long. That was the road without ambulances.

Since React 16, each component is a small work slip, a **fiber**. On it: type, props, state, parent, first child, next sibling. React works off slip after slip, and *between* two it can look up: "Is there something more urgent?" If yes, it puts the pile aside.

There are always two trees: the one that can be seen, and the one that's being worked on. When it's finished, they change places. As in the theatre: they rebuild behind the curtain, then it opens.

## Why hooks need their order
On the slip there's a *list* for the hooks. No names, only a sequence. Let's build it:

```run
let slots = [], at = 0;

function useState(start) {
  const mine = at++;
  if (!(mine in slots)) slots[mine] = start;
  return [slots[mine], (v) => { slots[mine] = v; }];
}

function Component(withName) {
  at = 0;
  let name = "-";
  if (withName) [name] = useState("Asha");
  const [age] = useState(21);
  return `name: ${name}, age: ${age}`;
}

console.log(Component(true));
console.log(Component(false));
```

The second time it says the age is "Asha". A hook was missing, and all the others moved up. *That's* why hooks don't stand in an `if`. Not because somebody likes rules.

::: class
A tailor writes down your measurements: 102, 88, 61. No words beside them. He knows: first chest, then waist, then arm. As long as he always measures in the same order, that's enough. If he leaves out the waist once, you get a shirt with 61 cm round the belly.
:::

::: mistake
Saying in an interview: "The virtual DOM makes React fast." Better: "It makes the simple way of writing fast enough. Changing the exact spot by hand would be quicker, only nobody can keep that up without mistakes."
:::

### A "stupid" question: if nothing changes, does React still work?
If you set the *same* value, React usually stops straight away: "Same number? Then nothing." It compares with `Object.is`, nearly the same as `===`. Now you also know once more why a changed old object isn't enough.

## Check yourself
::: ask What's the difference between render and commit?
Render calls the components and works out the difference. Commit writes it into the page.
:::
::: ask What happens when a div in the tree becomes a section?
React removes the whole branch, including state, and builds it anew.
:::
::: ask What does state belong to?
The place in the tree, together with type and key, not the function.
:::
::: ask Interview: what is React Fiber?
The way React has worked inside since version 16. The work is split into small units, one per component. So rendering can be paused, continued or thrown away. That's what makes transitions and Suspense possible.
:::
::: try Rebuild the small useState above so that it also has a useEffect with a list. When does it run again?
Twenty lines. After that, dependency lists hold no more secrets for you.
:::

::: remember
First think, then paint. Same type, same place: kept. State belongs to the place. And hooks are a list without names.
:::
