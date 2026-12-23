# Structure of a Real Project
part: Stage 4: Building an app
> Folders, layers, and components that are easy to use, told by how a project grows.
---
## The town that wasn't planned
A village begins with five houses. Nobody needs street names. Then it's fifty, and somebody says: "Behind the well." Then five hundred, and the ambulance can't find the way.

But whoever draws six-lane roads for five houses is a fool too. So: **let it grow, but recognise the moment.**

## Three ages of a project
**Week 1.** Everything in `src/`. Eight files. Perfect.

**Month 2.** By type:

```text
src/
  components/   Button.jsx  Card.jsx  CourseList.jsx  FeeTable.jsx
  hooks/        useDebounced.js  useCourses.js
  pages/        Home.jsx  Courses.jsx  Fees.jsx
  lib/          api.js  money.js
```

**Month 6.** `components/` has 90 files. You want to change something about fees, and jump between four folders. Now by *topic*:

```text
src/
  features/
    courses/    CourseList.jsx  CourseCard.jsx  useCourses.js  courses.api.js
    fees/       FeeTable.jsx  useFees.js  fees.api.js
  ui/           Button.jsx  Card.jsx  Dialog.jsx      (know nothing about courses)
  lib/          api.js  money.js
  pages/        put features together
```

What changes together lies together. You know the sentence from "Modules".

One rule keeps it healthy: **arrows go in one direction only.** `pages` may use `features`, `features` may use `ui` and `lib`. `ui` never uses `features`. A button that knows about fees is no longer a button.

## Brain and face
```jsx
function CourseListPage() {                     // brain: fetches, decides
  const { state, list, retry } = useCourses();
  if (state === "loading") return <Skeleton />;
  if (state === "error") return <Sorry onRetry={retry} />;
  return <CourseList courses={list} />;
}

function CourseList({ courses }) {              // face: only props, only picture
  return <ul>{courses.map((c) => <CourseCard key={c.id} {...c} />)}</ul>;
}
```

The face can be shown with invented data, tested, and used again elsewhere. Not a law. But if a component is hard to test, it's usually because the two are mixed.

## Components people like to use
Somebody else uses your component. What do they have to know? As little as possible.

```app
import { createContext, use, useId, useState } from "react";

const Tabs_ = createContext(null);
function Tabs({ start, children }) {
  const [open, setOpen] = useState(start), id = useId();
  return <Tabs_ value={{ open, setOpen, id }}>{children}</Tabs_>;
}
function Tab({ name }) {
  const { open, setOpen, id } = use(Tabs_);
  return <button role="tab" aria-selected={open === name} aria-controls={`${id}-${name}`} onClick={() => setOpen(name)}>{name}</button>;
}
function Panel({ name, children }) {
  const { open, id } = use(Tabs_);
  return open === name ? <div role="tabpanel" id={`${id}-${name}`}>{children}</div> : null;
}

export default function App() {
  return (
    <Tabs start="About">
      <div role="tablist"><Tab name="About" /><Tab name="Price" /></div>
      <Panel name="About"><p>Twelve weeks, from zero.</p></Panel>
      <Panel name="Price"><p>₹1,500 a month.</p></Panel>
    </Tabs>
  );
}
%%
[aria-selected="true"] { background: #006d6d; color: white; border-color: #006d6d; }
%%
see Twelve weeks
click Price
see ₹1,500
not Twelve weeks
```

These are **compound components**: parts that belong together and talk secretly, through a context. The person using them doesn't see any of it. They simply write down what they want. Compare: `<Tabs items={[{ label, content, icon, isDisabled… }]} />`. The first one grows with your wishes, the second gets a new switch for each.

## When do you cut, when do you join?
| Sign | Then |
|---|---|
| You scroll to understand a component | Cut |
| A name with "And": `HeaderAndMenu` | Cut |
| Seven yes/no props | `children`, or two components |
| Three files you *always* open together | Join them |
| Something exists twice | Wait. At the third time, make it one |

::: mistake
Copying the folder structure of a company with 200 developers for a to-do app. `domain/`, `infrastructure/`, `use-cases/`, and in each one a file with four lines. Structure answers a pain. Without pain it's only luggage.
:::

::: class
You don't build a cupboard before you know what you have to wear. First throw everything on the bed. Then you see: three piles. Then you build three shelves.
:::

### A "stupid" question: which structure is the right one?
The one in which a new colleague finds the fees page without asking. Try it out: ask somebody who doesn't know your project, "Where would you look?"

## Check yourself
::: ask When do you change from "by type" to "by topic"?
When one small change always takes you through several folders.
:::
::: ask Why mustn't ui/ import anything from features/?
Then general building blocks would depend on special ones. They could no longer be used elsewhere, and imports would go round in circles.
:::
::: ask What are compound components?
Several parts such as `Tabs`, `Tab`, `Panel` that share a state through context, and that the user puts together freely.
:::
::: ask Interview: how do you structure a larger React project?
By features, with shared building blocks and helpers beside them, and imports in only one direction. Data access in functions of its own, server state in a query library. And I let it grow instead of planning everything beforehand.
:::
::: try Draw the arrows of your project: who imports whom? Find an arrow that goes the wrong way.
Turn it round. Usually `children` helps, or a function passed as a prop.
:::

::: remember
Let it grow, and recognise the moment. What changes together lies together. Arrows in one direction. And at the third time, make it one.
:::
