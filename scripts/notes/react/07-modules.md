# JavaScript Again: Modules
part: Stage 1: Before React
> One file for one thing, and how files lend each other what they need.
---
## The drawer with everything in it
In every home there's *that* drawer. Batteries, a key nobody knows, a pen that doesn't write, the bill from 2019. You find nothing, and still everybody puts more in.

A file with 2,000 lines is that drawer. **Modules** are a cupboard with labels. Each file has a topic, and says openly what others may take out.

## Lend and borrow
```run file=money.js
export const rupees = (n) => `₹${n.toLocaleString("en-IN")}`;
export const withTax = (n) => Math.round(n * 1.18);
const secret = "Only this file can see me";

console.log(rupees(150000));
```

`export` means "others may take this". `secret` has none, so nobody outside gets to it.

```run
import { rupees, withTax } from "./money.js";

console.log(rupees(withTax(1000)));
```

The names have to match. If one doesn't suit you: `import { rupees as inr } from "./money.js"`.

## The main thing of a file
```run file=greet.js
export default function greet(name) {
  return `Namaste, ${name}`;
}

console.log(greet("Asha"));
```

```run
import greet from "./greet.js";
import sayHello from "./greet.js";

console.log(greet === sayHello, sayHello("Kabir"));
```

One **default** per file. When importing there are no curly brackets, and you choose the name yourself.

| | Named | Default |
|---|---|---|
| Export | `export const x` | `export default x` |
| Import | `import { x } from` | `import whatever from` |
| How many | As many as you like | One |
| Typing mistakes | The editor notices | It doesn't notice |

For components, many take *default*, and for helpers named ones. I like named ones everywhere, because the name then stays the same in the whole project, and you can search for it. Decide in the team, and stay with it.

## Where from?
```js
import { useState } from "react";          // no dot: a package from node_modules
import Card from "./Card.jsx";             // one dot: from this folder
import { rupees } from "../lib/money.js";  // two dots: one folder up
import "./styles.css";                     // only load it. Vite can do that
```

You know the dots from links: `./` here, `../` one house up.

## How do you cut?
Not by size. By *reasons to change*:

- When the tax changes, I open `money.js`.
- When the card gets a new look, I open `Card.jsx`.

If you have to open five files for one small wish, you've cut wrongly. If five different wishes always lead you to the same file, too.

::: class
A good shopkeeper doesn't sort by size, but by the question: "What will somebody ask for together?" Notebook beside pen. Not notebook beside brick, just because both are rectangular.
:::

::: mistake
Mixing up curly brackets. `import Card from` for a named export gives `undefined`, and React says: `Element type is invalid... got: undefined`. When you read that sentence, look at your imports first. It's nearly always the brackets.
:::

### A "stupid" question: does the browser really load 200 small files?
While developing, yes, and it's fast. For the finished page, a **bundler** such as Vite packs them into a few files, and leaves out what nobody uses. You write for people, it packs for browsers.

## Check yourself
::: ask What does import X from "./x.js" need on the other side?
`export default` in x.js.
:::
::: ask How do you know whether something comes from node_modules?
There's no dot and no slash in front of the name.
:::
::: ask How do you decide what goes into a file of its own?
By the reason for changing. What changes together stays together.
:::
::: ask Interview: named or default exports?
Named ones keep one name everywhere, and editors can find and rename them. Default suits a file with one main thing. What counts is that a team does it the same way.
:::
::: try Take an old script with more than 200 lines, and divide it into three modules. Write above each one, in one sentence, what it's for.
If you need an "and" in the sentence, it's two modules.
:::

::: remember
One file, one topic. Curly brackets for named, none for default. Cut by reasons to change.
:::
