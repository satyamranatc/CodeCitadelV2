# Projects
part: Stage 6: Professional React
> Six apps, from a tip calculator to a small learning platform, with the traps you should walk into.
---
## You know more than you think
There's a moment after every course: an empty file, a blinking cursor, and suddenly you know nothing any more. It isn't true. You only don't know where to *begin*. So here's a recipe that always works.

## The five steps
@art stairs
{"items":[["1. Draw","On paper. And boxes around the parts"],["2. Dead","All of it with invented data. No state, only props"],["3. What changes?","Write down the smallest list of state. Whatever can be worked out: cross it out"],["4. Where does it live?","For each thing, the lowest common parent"],["5. Back up","Hand down functions, so that it comes alive"]]}
Dead first, then alive. It's nearly always quicker than both at once.
@end

## 1. Tip calculator
*One evening. State, forms, working things out.*

Bill, tip in percent, number of friends. Each pays: ₹...

- How many `useState`? If more than three, something can be worked out.
- What with 0 people? With an empty field? With "abc"?

## 2. To-do list
*Two evenings. Lists, keys, new sheets.*

Add, tick off, rename, remove, filter. Survives a reload.

- The filter goes in the address or in the state? The number of open ones?
- Rename with a double click *and* with the keyboard.
- Trap: first try index as the key. Then you've felt it.

## 3. Film search
*One weekend. Loading, waiting, races.*

A free API, a search field, results, details.

- Only ask when somebody pauses.
- All four faces: loading, error, empty, full.
- Slow the network down in F12, and type quickly. Does it show the right thing?

## 4. Expenses
*One weekend. useReducer, charts, money.*

What, how much, category, date. Total per month, a simple bar chart made of `div`s.

- Work in *paise*, whole numbers. Try `0.1 + 0.2` in the console, and you'll know why.
- Search by month in the address, so that you can send it to somebody.
- Write three tests for the reducer.

## 5. A shop
*Two weekends. Router, context or store, Suspense.*

List, detail, basket, a pretend checkout.

- Every page `lazy`.
- The basket survives a reload, and shows itself in the header.
- Adding is optimistic, paying is *not*.
- A fuse round the reviews. Then break them on purpose.

## 6. A small learning platform
*A month. All of it, with TypeScript.*

Teachers create a course with chapters. Students read, tick off, and see their progress.

- Two roles. And the check? Not only in the browser!
- TanStack Query for everything from the server.
- Structure by topics.
- Accessible: go all the way through with the keyboard.
- Online, with CI.

Choose something that *you're* missing. A register for your cricket club. Your mother's recipes. An app for one person who really uses it is better than a hundredth Netflix copy. In an interview you'll be able to talk about it for half an hour, because you know *why* every button is there.

## When you're stuck
1. Say aloud what should happen, and what does happen. To a rubber duck, if nobody's there.
2. React DevTools: is the *state* right? Then the mistake is in the picture. Is it wrong? Then in the event.
3. Make it smaller, until it works. Then put things back one by one.
4. Only then ask. A person or an AI. And ask *why*, not only "how do I make it go away".

::: class
A guitar teacher doesn't say: "First learn all the chords." He says: "Three chords, one song. Today." After the song you want the fourth one by yourself.
:::

::: mistake
Watching the tutorial for a project, typing along, and believing you'd built it. The test is simple: next day, empty file, without the video. What you can do then is yours.
:::

### A "stupid" question: may I use AI for it?
Yes, but in the right order. First you try for half an hour. Then you let it explain. Whatever you don't understand doesn't go into your code. AI is a very fast colleague who sometimes says wrong things with great confidence. You have to be able to notice.

## Check yourself
::: ask In which order do you begin a new app?
Draw, build it dead with invented data, find the smallest state, decide where it lives, then make it alive.
:::
::: ask The screen shows something wrong. How do you halve the search?
Look at the state in the DevTools. If it's right, the mistake is in the drawing. If not, it's in the event or the reducer.
:::
::: ask Why calculate money in paise?
Decimal numbers aren't exact in the computer. Whole numbers are.
:::
::: ask Interview: tell me about a project of yours.
What problem, for whom, one decision and why you made it that way, one mistake and what you'd do differently today. Two minutes. Not a list of libraries.
:::
::: try Choose one of the six. Write down today's date and the date when it goes online.
Then tell somebody. It helps more than any app for motivation.
:::

::: remember
Dead first, then alive. Rather one small one that's online than five large ones in the drawer. And build something that you yourself are missing.
:::
