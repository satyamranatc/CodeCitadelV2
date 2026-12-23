# What React Is
part: Stage 2: First steps in React
> The problem it solves, the one idea behind it, and what happens between your code and the screen.
---
## The painter and the photo
You hire a painter for your living room. You can stand beside him the whole day: "Now the left corner. No, first the tape. Now the second coat." In the evening you're more tired than he is.

Or you show him a photo: "It should look like *this*." And you go and drink tea. He looks at the wall, looks at the photo, and does what's missing.

In the last chapter you stood beside him. React is the painter with the photo.

## The one idea
**The screen is a function of the data.** You write once what the page looks like for a given piece of data. When the data changes, React draws again. You never say *what to change*.

```app
import { useState } from "react";

export default function App() {
  const [cups, setCups] = useState(3);

  return (
    <div>
      <p>Asha has <b>{cups}</b> cups. That makes ₹{cups * 15}.</p>
      {cups >= 10 && <p className="warn">Maybe some water now?</p>}
      <button onClick={() => setCups(cups + 1)}>One more</button>
      <button onClick={() => setCups(0)}>Start over</button>
    </div>
  );
}
%%
.warn { color: #a14a08; font-weight: 600; }
%%
click One more
see 4 cups. That makes ₹60
click One more
click One more
click One more
click One more
click One more
click One more
see Maybe some water
click Start over
see 0 cups
not Maybe some water
```

Press until ten, and then "Start over". The warning disappears by itself. Nobody had to think of it! In the old version we'd forgotten it. Here it *can't* be forgotten, because it isn't an instruction. It's a sentence: "From ten cups, the warning is there."

You needn't understand every sign yet. Only see this: one place for the number, and everything else follows.

## What happens in between?
@art flow
{"items":[["Your code","A function that says how it should look"],["A description","React calls it and gets a light plan of the page"],["Compare","What's different from the last plan?"],["The real page","Only those places are changed"]]}
The light plan has a famous name: virtual DOM.
@end

Look in F12 under *Elements* while you're pressing: only the number flashes, not the whole page.

People often say "React is fast because of the virtual DOM". That isn't quite true. By hand you could be just as fast, if you never made a mistake. The honest sentence is: it makes the *simple way of writing* fast enough.

## One page that never reloads
A normal website fetches a new page with every click: white for a moment, then everything again. A React app usually loads *once*, and then only swaps the content. That's called a **single-page application**, SPA for short. Gmail and WhatsApp Web feel like that.

| | Several pages | One page |
|---|---|---|
| First load | Quick | The JavaScript has to come first |
| Then | A new page each time | Immediately |
| Good for | A newspaper, a shop | Tools, chat, dashboards |

And today there's a mixture: frameworks such as Next.js write the first page on the server and then go on as an app. More about that in chapter 38.

## What React is *not*
React knows how to draw pages from data. Nothing else. It has no opinion on how you talk to the server, how addresses work or what a button looks like. For that you take other packages. That's freedom, and at the beginning it's confusing. We go through it in order.

::: class
React is the engine, not the car. A good engine alone doesn't take you to Bhopal. But if you've understood the engine, you can sit in any car and know why it moves.
:::

::: mistake
Learning React because "everyone does". For a page with three paragraphs you don't need it. HTML is quicker, for you and for your visitors. Take React when something *changes*, in many places, at the same time.
:::

### A "stupid" question: is it React, React.js or ReactJS?
All the same. The company behind it was Facebook, today it has a foundation of its own. *React Native* is the sister for phone apps: the same way of thinking, other building blocks.

## Check yourself
::: ask What does "the screen is a function of the data" mean?
For the same data you always get the same picture. You describe the picture once, and React keeps it up to date.
:::
::: ask What is the virtual DOM?
A light description of the page in JavaScript. React compares the new one with the old one and changes only the differences in the browser.
:::
::: ask When wouldn't you take React?
For pages that hardly change, such as a leaflet or an article.
:::
::: ask Interview: why React, and not simply JavaScript?
Because keeping data and screen the same by hand becomes a source of mistakes as an app grows. React lets me describe the state of the page, split it into components, and it makes the changes.
:::
::: try Open an app you use every day. Point at five things that change without the page reloading.
For each one, say: "It depends on ..." Then you've already thought in React.
:::

::: remember
Don't direct the painter. Show him the photo. One place for the data, and the screen follows.
:::
