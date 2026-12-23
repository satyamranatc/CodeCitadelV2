# Components
part: Stage 2: First steps in React
> Your own elements: how you cut a page into pieces, and why their names begin with a capital letter.
---
## The stamp
The first card you draw by hand. The second too. At the tenth your hand hurts. Then someone carves a stamp: the *shape* once, and afterwards only press.

A component is a stamp. And it's nothing more than a function that gives back JSX:

```app
function Course() {
  return (
    <article className="card">
      <h3>Python</h3>
      <p>12 weeks, in the evening</p>
    </article>
  );
}

export default function App() {
  return (
    <main>
      <Course />
      <Course />
      <Course />
    </main>
  );
}
%%
.card { border: 1px solid #dfe7e8; border-radius: 14px; padding: 16px; margin-bottom: 10px; }
.card h3, .card p { margin: 0; }
%%
see Python
```

You've invented a new word: `<Course />`. All three say the same, that's still boring. In the next chapter each one gets its own words.

## The capital letter matters
`<course />` is an HTML element for React, and there's no such thing. `<Course />` is your function. That's how it tells them apart. A small letter, and *nothing* appears.

## Cutting a page
The most important exercise in this chapter doesn't need a computer. Take a screenshot, print it, and draw boxes:

@art nest
{"layers":[["App","The whole page"],["CourseList","The list of all courses"],["CourseCard","One course"],["Price","Only the price"]]}
Components lie in components. It becomes a tree, like in HTML.
@end

When does something become a component of its own? Three questions:

1. **Does it come more than once?** Card, button, avatar.
2. **Can I give it a clear name?** "SearchBar" yes. "LeftThing" no.
3. **Does my file no longer fit in my head?** Then cut, even if it's used only once.

And if all three are "no": leave it where it is. A page made of 80 pieces with four lines each is as tiring as one with 800 lines.

## Clean like a calculator
Press 2 + 2 on a calculator. Four. Again. Four. It doesn't matter what day it is.

A component has to be like that: **same input, same picture, and nothing else happens.** It's called *pure*.

```app bad
let guests = 0;

function Cup() {
  guests = guests + 1;            // Don't: it changes something outside
  return <p>Cup for guest {guests}</p>;
}

export default function App() {
  return <><Cup /><Cup /><Cup /></>;
}
%%
%%
see Cup for guest
```

Here it even seems to work. But React may call a component as often as it likes: twice, or never to the end. Then you suddenly get guests 2, 4 and 6. So no fetching, no counting outside, no changing things while drawing. There are special places for that: events (chapter 14) and effects (chapter 21).

## One file each
```jsx
// CourseCard.jsx
export function CourseCard() { … }

// App.jsx
import { CourseCard } from "./CourseCard.jsx";
```

Small helpers that only one component needs can stay in the same file. Nobody will be angry.

::: mistake
Defining a component *inside* another one:

```jsx
function App() {
  function Card() { return <input />; }   // Don't
  return <Card />;
}
```

Each time `App` draws, a *new* `Card` is born. React throws the old one away, and what somebody was just typing goes with it. Always place them side by side.
:::

::: class
Lego works because every brick is boring. It does one thing, and it fits everywhere. A brick shaped like a finished castle is impressive for one afternoon.
:::

### A "stupid" question: I see classes in old code. Do I have to learn them?
`class Card extends React.Component` was the way before 2019. You should recognise it: `render()` gives back JSX, `this.props` are the props, `this.state` is the state. Nobody writes new ones, with one exception, and you'll meet it in chapter 33.

## Check yourself
::: ask What is a component?
A function with a capital letter that gives back JSX.
:::
::: ask Why must <card /> be written with a capital?
Small letters mean HTML elements to React.
:::
::: ask What does "pure" mean?
Same input, same result, and nothing outside is changed while drawing.
:::
::: ask Interview: how do you decide how to split a page?
By responsibility. What repeats, has a clear name of its own, or changes for its own reason becomes a component. I begin with one, and cut when it hurts.
:::
::: try Print a page of an app you know, and draw the boxes with a pen. Give each one a name.
Show it to somebody. If they can guess from the names what it does, you've cut well.
:::

::: remember
A stamp: a function that returns JSX. Capital letter. Boring like a calculator. And never one inside another.
:::
