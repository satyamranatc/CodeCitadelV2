# Getting Data
part: Stage 3: State and hooks
> Loading, errors, answers that arrive in the wrong order, and Axios.
---
## Three things the postman can bring
You're waiting for a letter. Either it hasn't come *yet*. Or it's there. Or there's a note: "Address unknown". Someone who only prepares for the second case stands helplessly in the doorway the other two times.

```app
import { useEffect, useState } from "react";

// Stands in for a server. It needs a moment, and sometimes it's ill.
const askServer = (ill) => new Promise((ok, no) =>
  setTimeout(() => (ill ? no(new Error("500")) : ok(["Python", "Web", "SQL"])), 700));

function Courses({ ill }) {
  const [answer, setAnswer] = useState({ state: "loading" });

  useEffect(() => {
    let here = true;
    askServer(ill)
      .then((list) => here && setAnswer({ state: "ready", list }))
      .catch(() => here && setAnswer({ state: "error" }));
    return () => { here = false; };
  }, [ill]);

  if (answer.state === "loading") return <p role="status">One moment…</p>;
  if (answer.state === "error") return <p role="alert">The server isn't well today.</p>;
  return <ul>{answer.list.map((c) => <li key={c}>{c}</li>)}</ul>;
}

export default function App() {
  const [ask, setAsk] = useState({ ill: false, n: 0 });
  return (
    <>
      <button onClick={() => setAsk({ ill: false, n: ask.n + 1 })}>Ask</button>
      <button onClick={() => setAsk({ ill: true, n: ask.n + 1 })}>Ask an ill server</button>
      <Courses key={ask.n} ill={ask.ill} />
    </>
  );
}
%%
%%
see One moment
see Python
click Ask an ill server
see One moment
see isn't well
```

*One* state with three possible words, and not three booleans. With `loading`, `error` and `data` one by one, "loading *and* error" would also be possible. What would you show then?

## With a real server
```jsx
useEffect(() => {
  const stop = new AbortController();

  async function load() {
    try {
      const res = await fetch(`/api/courses/${id}`, { signal: stop.signal });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      setAnswer({ state: "ready", course: await res.json() });
    } catch (error) {
      if (error.name !== "AbortError") setAnswer({ state: "error" });
    }
  }

  load();
  return () => stop.abort();
}, [id]);
```

- The effect itself can't be `async`, because it has to give back a cleanup and not a promise. So a small function inside.
- `res.ok` you check yourself. You know why.
- `abort` calls off the request if it's no longer needed.

## The answer that came too late
You search for "p", then "py". The first question takes 3 seconds, the second only one. So "py" arrives first, and *then* "p" on top. Now it says "py" in the field, and below are the results for "p". That's a **race condition**.

```app
import { useEffect, useState } from "react";

const SLOW = { Asha: 1200, Kabir: 200 };
const load = (who) => new Promise((ok) => setTimeout(() => ok(`Marks of ${who}`), SLOW[who]));

function useMarks(who, careful) {
  const [text, setText] = useState("…");
  useEffect(() => {
    let here = true;
    load(who).then((t) => { if (here || !careful) setText(t); });
    return () => { here = false; };
  }, [who, careful]);
  return text;
}

export default function App() {
  const [who, setWho] = useState("Kabir");
  return (
    <>
      <button onClick={() => setWho("Asha")}>Asha (slow)</button>
      <button onClick={() => setWho("Kabir")}>Kabir (fast)</button>
      <p>Chosen: <b>{who}</b></p>
      <p>Careless: {useMarks(who, false)}</p>
      <p>Careful: {useMarks(who, true)}</p>
    </>
  );
}
%%
%%
click Asha (slow)
click Kabir (fast)
wait 1400
see Careless: Marks of Asha
see Careful: Marks of Kabir
```

Press *Asha* and straight after that *Kabir*, then wait a second. Careless shows Asha's marks under Kabir's name! With exam results, that isn't a small mistake. The cleanup with `here = false` says: "If this answer still comes, I'm not interested any more."

## fetch or Axios?
```js
import axios from "axios";
const { data } = await axios.get("/api/courses", { params: { page: 2 } });
```

| | fetch | Axios |
|---|---|---|
| There already | Yes | A package |
| 404 throws an error | No, check `ok` | Yes |
| Opens JSON | `await res.json()` | By itself, in `data` |
| Same thing for all requests | Write it yourself | Interceptors |

Both are good. In many companies you'll find Axios, so you should be able to read it. A small `fetch` function of your own (chapter 32) is often enough.

## Do I have to write that every time?
No. When you've understood it *once*, use a library like TanStack Query (chapter 42). It does all this, remembers answers, and asks again when somebody comes back to the tab. But without this chapter you wouldn't know what it's doing for you.

::: class
In a sweet shop you call out: "Half a kilo of barfi! ... no, jalebi!" A good shop assistant puts the barfi back when it comes. A bad one packs up whatever arrives last.
:::

::: mistake
Fetching *while drawing*, outside any effect. Draw, fetch, set, draw, fetch... After a minute your server has 5,000 questions, and you've got a letter from the provider.
:::

### A "stupid" question: why does the page show my data only after a moment, and others show it at once?
Your page first loads the JavaScript, draws, and only *then* does it ask. Others have already asked on the server. For that there are frameworks. Chapter 38.

## Check yourself
::: ask Why one state with three words instead of three booleans?
Impossible combinations such as "loading and error" can't occur.
:::
::: ask What is a race condition when loading data?
An older answer arrives after a newer one and overwrites it. The cleanup marks old questions as over.
:::
::: ask Why can't the effect function be async?
Then it would return a promise. React expects a cleanup function or nothing.
:::
::: ask Interview: how do you load data in React?
In a real project with a library such as TanStack Query, or on the server with a framework. By hand: an effect with loading, error and success states, a check of `res.ok`, and a cleanup that drops old answers.
:::
::: try Take a free API, such as open-meteo.com, and show the weather for a city that can be chosen.
Then set F12, *Network* to "Slow", and switch quickly. Does it always say the right city?
:::

::: remember
Waiting, there, didn't work. Whoever asks a new question must forget the old answer. And never fetch while drawing.
:::
