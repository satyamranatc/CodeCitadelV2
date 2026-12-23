# SSR and Server Components
part: Stage 5: Modern React
> Two things that are constantly mixed up: rendering on the server, and components that stay there.
---
## Two different questions
Even people with years of experience mix these two up. So let's go slowly. Tea first, if you like.

You order furniture. There are two questions, and they have nothing to do with each other:

1. **Does it arrive assembled, or as boards?** So: do I see something at once, or do I have to wait until I've put it together?
2. **Which tools have to come into my home?** Do I need the whole workshop here, or does it stay in the factory?

The first question is **SSR**. The second is **Server Components**. You can answer one with yes and the other with no.

## Where we start: everything in the browser
Up to now, in this course: the server sends a nearly empty page and a large JavaScript file. The browser loads it, runs it, *then* you see something. Then it asks for data, *then* you see that. Boards, screws, instructions. This is called **client-side rendering**, CSR.

For a dashboard behind a login that's perfectly fine. For a shop that people find through Google on a slow phone, it isn't.

## Question 1: SSR
**Server-side rendering**: the server runs your components *once*, and sends finished HTML. You see the page right away. But it's a photo: pressing the buttons does nothing yet. Meanwhile the browser loads the *same* components as JavaScript, runs them *again*, and fastens the events to the finished HTML. That's called **hydration**: the dry page gets water.

@art flow
{"items":[["Server","Runs the components, sends HTML"],["You see something","But buttons are still asleep"],["JavaScript arrives","All the components, as before"],["Hydration","React runs them again and wakes the page up"]]}
With SSR alone, not one kilobyte of JavaScript is saved.
@end

Remember the last line. SSR changes *when* you see something, not *how much* is loaded.

If server and browser disagree, for example because `Date.now()` or `Math.random()` is in there, there's a **hydration mismatch**: React finds something other than what it expected.

## Question 2: Server Components
Look at a blog article. A component turns Markdown into HTML with a library of 200 KB. Does it have state? No. Does it react to clicks? No. Why then does this library have to come to your phone?

A **Server Component** (RSC) runs *only* on the server. Its code is never sent. Only its *result* arrives. So it can do things that nobody else can:

```jsx
// A Server Component. No "use client", no useState, no onClick
import { db } from "@/lib/db";
import LikeButton from "./LikeButton";

export default async function Article({ id }) {
  const post = await db.posts.find(id);      // straight into the database!
  return (
    <article>
      <h1>{post.title}</h1>
      <Markdown text={post.text} />
      <LikeButton postId={id} start={post.likes} />
    </article>
  );
}
```

```jsx
"use client";                                  // from here on, it also goes to the browser
import { useState } from "react";

export default function LikeButton({ postId, start }) {
  const [n, setN] = useState(start);
  return <button onClick={() => setN(n + 1)}>{n} likes</button>;
}
```

`async` directly in the component, no effect, no `loading`. And only the small button travels to the phone.

## Side by side
| | SSR | Server Components |
|---|---|---|
| The question | *When* do I see something? | *Which code* goes to the browser? |
| Runs | On the server **and** again in the browser | **Only** on the server |
| Its JavaScript is sent | Yes, all of it | No |
| `useState`, `onClick` | Yes | No |
| Hydration | Yes | Not for itself |
| `async`, database | Not in the component | Yes |

And now the part that surprises everybody:

- **Client Components are rendered on the server too.** `"use client"` doesn't mean "only in the browser". It means "*also* in the browser". With SSR, their first HTML also comes from the server.
- **RSC works without SSR.** You could build them beforehand, or fetch them later while somebody's navigating.
- **SSR works without RSC.** It did for years.
- In Next.js *both* are at work together. That's why they get mixed up.

## The border
@art compare
{"left":{"title":"Stays on the server","sub":"The normal case","points":["Fetch data","Large libraries","Secrets","Text, layout, lists"]},"right":{"title":"\"use client\"","sub":"Where something happens","points":["`useState`, `useEffect`","`onClick`, `onChange`","`localStorage`, `window`","Animation"]}}
Put the border as low as possible: around the button, not around the page.
@end

- What crosses the border as a prop must be able to travel: text, numbers, lists, objects, promises. No ordinary functions.
- A Client Component can't *import* a Server Component, but it can receive one as `children`. The frame is awake, the picture in it stays on the server.

You need a framework for this, usually Next.js. Vite alone, as in this course, builds pages for the browser, and that's a perfectly good choice for many apps.

::: class
You go to a restaurant. **SSR**: the food is on the table when you come in, instead of only a menu. **Server Components**: the kitchen stays in the kitchen. Nobody brings the oven to your table so that you can look at the bread. Two different good ideas, and a good restaurant has both.
:::

::: mistake
`"use client"` at the very top, "because then the errors go away". They do. And your whole app is back in the browser, as before. Whenever you write it, ask: which *smallest* part needs it?
:::

### A "stupid" question: so is this course out of date?
Not one line of it. Client Components *are* what you've learnt: state, events, effects. Server Components are simply components that don't need any of it. You've learnt the difficult half.

## Check yourself
::: ask Which question does SSR answer, and which do Server Components?
SSR: when does something appear. Server Components: which code never has to go to the browser.
:::
::: ask Does "use client" mean that a component runs only in the browser?
No. With SSR it's also rendered on the server for the first HTML. Afterwards it's hydrated in the browser.
:::
::: ask Does SSR alone save JavaScript?
No. All components are still sent and run again when hydrating.
:::
::: ask Interview: what is the difference between SSR and React Server Components?
With SSR, components give HTML on the server and then run again in the browser. Server Components run only on the server, their code is never sent, and they can't have state or events. They complement each other: one is about the first picture, the other about how much code travels.
:::
::: try Take a page you know, a product in an online shop, and draw the border with a pen: what has to be awake?
Usually it's three or four small islands: the heart, the basket, the picture gallery. All the rest may stay in the factory.
:::

::: remember
Two questions: assembled or as boards, and which tools come home with me. SSR is about *when*, Server Components about *what*. Never swap them again.
:::
