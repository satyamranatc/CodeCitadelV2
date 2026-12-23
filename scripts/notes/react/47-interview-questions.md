# Interview Questions
part: Stage 6: Professional React
> The questions that really come, short honest answers, and three tasks at the keyboard.
---
## The two candidates
Two people come to an interview. The question is: "Why does my list have the wrong tick?"

The first says: "React uses a heuristic O(n) reconciliation algorithm." Learnt by heart. The second says: "Hm. Is there a key? Is it the index? I once had that in a to-do list..." Guess who gets the job.

So don't use this page to memorise. Cover up the answer, say yours *aloud*, then compare. If yours is different but true, keep yours.

## Foundations
::: ask What is React, in two sentences?
A library that builds user interfaces from components. You describe how the page looks for a given state, and React keeps it up to date.
:::
::: ask What is JSX?
A way of writing that's translated into function calls. They give objects that describe the page.
:::
::: ask Props or state?
Props come from outside and are read-only. State belongs to the component, and it can change it. Both decide the picture.
:::
::: ask Why are keys needed in lists?
So that React knows which item is which when something's moved. With the index, state lands on the wrong item.
:::
::: ask What are controlled components?
Form fields whose value stands in the state. `value` and `onChange` belong together. Uncontrolled ones keep their value in the DOM.
:::
::: ask Why must you not change state directly?
React compares references. The same object means: nothing new. Besides, older pictures would change afterwards.
:::

## Hooks
::: ask What happens with setCount(count + 1) three times in a row?
It goes up by one. `count` is the same in this whole render. With `setCount(c => c + 1)` it's three.
:::
::: ask What's useEffect for, and when don't you need it?
To keep something outside React in step. Not for values that can be worked out, and not for reactions to an event.
:::
::: ask What does the dependency list do?
It says when the effect runs again: whenever one of the values has changed. Everything the effect uses belongs in it.
:::
::: ask What is a stale closure?
A function from an earlier render that still sees the old values, often in timers or subscriptions with an empty list.
:::
::: ask useRef or useState?
Both remember. Only state causes a render. What's visible is state, the rest can be a ref.
:::
::: ask useMemo, useCallback, memo?
The result of a calculation, the function itself, the last output of a component. Useful after measuring. The React Compiler takes over much of it.
:::
::: ask Why can't hooks stand in conditions?
React tells them apart only by their order.
:::

## Architecture
::: ask Context or a store?
Context carries values that seldom change. When they change, all who use it render. A store with selectors is better for shared state that changes often.
:::
::: ask How do you load data?
With a query library or on the server. By hand: three states, `res.ok`, and a cleanup against races.
:::
::: ask How do you protect a page?
In the browser a redirect, for friendliness. On the server a check of every request, for safety.
:::
::: ask What does an error boundary not catch?
Errors in event handlers, in asynchronous code, on the server, and in itself.
:::

## Modern React
::: ask What is hydration?
The browser runs the components once more and connects the HTML that came from the server with state and events.
:::
::: ask SSR or Server Components?
Two different questions. SSR: when does the first HTML appear. Server Components: which code never travels to the browser. They go together, but neither needs the other.
:::
::: ask What does useTransition do?
It marks a change as not urgent. React may interrupt it so that typing and pressing stay smooth.
:::
::: ask What is an optimistic update?
The page shows the result at once, before the server has answered, and takes it back if there's an error.
:::

## Find the mistake
Read, say what goes wrong, and only then open it.

```jsx
useEffect(() => {
  fetch(`/api/user/${id}`).then((r) => r.json()).then(setUser);
}, []);
```

::: ask What's wrong here?
`id` is missing from the list: if it changes, the old user stays. `r.ok` isn't checked. And there's no cleanup, so an old answer can arrive last.
:::

```jsx
const [items, setItems] = useState([]);
const add = (x) => { items.push(x); setItems(items); };
```

::: ask And here?
The same list is changed and set again. React sees no difference. Right: `setItems((old) => [...old, x])`.
:::

```jsx
{users.length && <UserList users={users} />}
```

::: ask And here?
With an empty list there's a 0 on the page. Right: `users.length > 0 &&`.
:::

## At the keyboard
Three tasks that come again and again. With a clock, and *talking*:

1. **Search with a list**, 30 minutes. Filter while typing, then with a fake server, then only after a pause. They want to hear: "What happens when the answers come in the wrong order?"
2. **Star rating**, 20 minutes. Five stars, hover shows a preview, a click sets it. They want to see: buttons, keyboard, and *one* number as the state.
3. **Folder tree**, 40 minutes. Folders in folders, open and close. A component that calls itself.

A good beginning is always the same: "May I ask a few questions first?" What with an empty list? How many entries? Phone as well? Nobody has ever failed because of that.

::: class
In a driving test they don't mind if you stall the engine once. They mind if you then pretend that nothing happened.
:::

::: mistake
Being silent for ten minutes while you think. The other person sees only somebody sitting still. Say: "I'm wondering whether that belongs in the state or whether I can work it out." *That's* what they came for.
:::

### A "stupid" question: what if I really don't know something?
"I don't know that. I'd guess it works like this, because... How is it really?" Three sentences: honest, thinking, curious. That's better than half of the right answers.

## Check yourself
::: try Explain to somebody who can't program what state is. Without the words "variable", "render" and "component".
If you get by with the notebook and the forgetful friend, you've understood it. Then you can explain it to anybody.
:::

::: remember
Don't recite, think aloud. Ask first, then type. And you don't know a list of hooks now. You know how to build something that's alive.
:::
