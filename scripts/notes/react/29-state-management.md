# Zustand and Redux Toolkit
part: Stage 4: Building an app
> A store outside the tree: how it works inside, and how you decide whether you need one.
---
## The shop on the corner
In a joint family everything lies in the kitchen: salt, sugar, soap. As the family grows, everybody constantly runs through everybody's room to get to the kitchen. At some point somebody says: "We've got a shop on the corner. Whoever needs something, goes there."

A **store** is that shop. It stands *outside* the component tree. Everybody can get to it, without going through others' rooms.

## Let's build one ourselves
It isn't magic. A store is three things: a value, a way to change it, and a list of people who want to be told.

```app
import { useSyncExternalStore } from "react";

function createStore(state) {
  const listeners = new Set();
  return {
    get: () => state,
    set: (change) => { state = { ...state, ...change(state) }; listeners.forEach((l) => l()); },
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l); },
  };
}

const store = createStore({ items: 0, name: "Asha" });
const useStore = (pick) => useSyncExternalStore(store.subscribe, () => pick(store.get()));

const Basket = () => <p>In the basket: <b>{useStore((s) => s.items)}</b></p>;
const Buy = () => <button onClick={() => store.set((s) => ({ items: s.items + 1 }))}>Buy</button>;

export default function App() {
  return <><Buy /><Basket /></>;
}
%%
%%
click Buy
click Buy
see In the basket: 2
```

No props, no provider, no context. And look at `useStore((s) => s.items)`: this **selector** says exactly what I'm interested in. If the name changes, the basket isn't drawn again. That's the big difference from context.

You've just built a small version of Zustand. Really.

## Zustand
The name is German for "state". The same idea, finished and tested:

```js
import { create } from "zustand";

export const useBasket = create((set) => ({
  items: [],
  add: (item) => set((s) => ({ items: [...s.items, item] })),
  empty: () => set({ items: [] }),
}));
```

```jsx
function Badge() {
  const n = useBasket((s) => s.items.length);
  return <span>{n}</span>;
}
```

Ten minutes, and you can do it.

## Redux Toolkit
Redux is the accountant from chapter 27, for the whole app. Slips, a book, strict rules. It used to be famous for lots of typing. With **Redux Toolkit** that's over:

```js
import { configureStore, createSlice } from "@reduxjs/toolkit";

const basket = createSlice({
  name: "basket",
  initialState: { items: [] },
  reducers: {
    added(state, action) { state.items.push(action.payload); },
    emptied(state) { state.items = []; },
  },
});

export const { added, emptied } = basket.actions;
export const store = configureStore({ reducer: { basket: basket.reducer } });
```

```jsx
const n = useSelector((s) => s.basket.items.length);
const dispatch = useDispatch();
<button onClick={() => dispatch(added({ name: "Pen" }))}>Buy</button>
```

"Stop! `push`? We never write on the wall!" Well spotted. Inside a slice you may, because a helper called *Immer* gives you a draft, and makes a clean new sheet from it. *Only there.*

| | Zustand | Redux Toolkit |
|---|---|---|
| To learn | An hour | A few days |
| Rules | Few | Many, the same for all |
| Looking back at what happened | Possible | Excellent, DevTools with a time machine |
| Suits | Small and medium apps | Large teams, many events |

## Do you need one at all?
Most of what's in a store doesn't belong there. Go through this list:

@art stairs
{"items":[["Can it be worked out?","Then don't store it at all"],["Does only one place need it?","`useState`"],["Two neighbours?","Lift it up"],["Does it come from the server?","TanStack Query, chapter 42"],["Should it be in the link?","Into the address: filters, page, tab"],["Many places, seldom changes?","Context"],["Many places, changes often?","Now: a store"]]}
Go down step by step, and stop at the first yes.
@end

Data from the server is the biggest one. It isn't *your* state, it's a copy of someone else's. It gets old. For that there are better tools.

::: class
You don't open a shop because you need half a kilo of sugar. You ask the neighbour. Only when the whole street asks is it worth having a shop.
:::

::: mistake
Beginning a new project with "First I'll set up Redux." Begin with `useState`. When it hurts, you'll know *where* it hurts. Then you take the medicine for exactly that.
:::

### A "stupid" question: interviews always ask about Redux. Do I have to know it?
You should be able to explain it: store, slice, action, selector, one direction. And to say when you'd *not* take it. The second answer impresses more than the first.

## Check yourself
::: ask What is a selector?
A function that takes from the store exactly what a component needs. Only when that changes is it drawn again.
:::
::: ask Why may you write state.items.push() in createSlice?
Immer hands you a draft and makes a new object from it. Outside a slice it would be a mistake.
:::
::: ask Where does a list from the server belong?
In a data library such as TanStack Query, not into your own store. It's a copy that gets old.
:::
::: ask Interview: Context, Zustand or Redux?
Context for things that seldom change. Zustand for shared state that changes often, with little effort. Redux Toolkit when a large team needs fixed rules and wants to follow every event. And data from the server in none of the three.
:::
::: try Write down everything that's state in your last project, and send each thing down the stairs.
In most projects one or two things reach the bottom. In many, none.
:::

::: remember
A shop outside the house: a value, a way to change it, listeners. Begin with `useState`. Go down the stairs, one step at a time.
:::
