# Suspense and Code Splitting
part: Stage 5: Modern React
> Loading only what's needed now, and describing waiting instead of programming it.
---
## The suitcase for two days
You're going to Bhopal for two days. Do you take your winter coat, the cooking pot and the badminton rackets? No. But a normal React app does exactly that: when you open the login page, the browser also gets the admin area, the chart library and the editor.

**Code splitting** means: pack only what's needed for today. The rest will be sent on when you need it.

```app
import { lazy, Suspense, useState } from "react";

// In a real project: const Chart = lazy(() => import("./Chart.jsx"));
const Chart = lazy(() => new Promise((ok) => setTimeout(() => ok({
  default: () => <div className="chart"><i style={{ height: 40 }} /><i style={{ height: 70 }} /><i style={{ height: 55 }} /><b>Fees by month</b></div>,
}), 1000)));

export default function App() {
  const [show, setShow] = useState(false);
  return (
    <>
      <button onClick={() => setShow(true)}>Show the chart</button>
      {show && (
        <Suspense fallback={<p role="status" className="wait">Fetching the chart…</p>}>
          <Chart />
        </Suspense>
      )}
    </>
  );
}
%%
.chart { display: flex; align-items: end; gap: 10px; min-height: 80px; } .chart i { width: 34px; background: #006d6d; border-radius: 6px 6px 0 0; } .wait { min-height: 80px; margin: 0; }
%%
click Show the chart
see Fetching the chart
see Fees by month
```

@art lines
{"title":"lazy(() => import(\"./Chart.jsx\"))","rows":[["import(\"…\")","Fetch this file now, and not at the beginning"],["lazy","Makes a component from it that's still on its way"],["Suspense","Says what stands there meanwhile"]]}
Vite sees import(…) and makes a file of its own from it.
@end

## Where is it worth it?
- **Pages.** Each route by itself. That's nearly always the biggest gain, with three lines.
- **Large things that are rarely used:** editors, charts, maps, the admin area.
- *Not* for a button. The trip costs more than the thing weighs.

You can also start before they click. When the mouse reaches the button: `onPointerEnter={() => import("./Chart.jsx")}`. By the time they press, it's there.

## Suspense is more than that
It says: "If somebody in here isn't ready yet, show this." It doesn't matter *what* they're waiting for: code, or data.

```app
import { Suspense, use, useState } from "react";

const load = (text, ms) => new Promise((ok) => setTimeout(() => ok(text), ms));

function Part({ promise }) {
  return <p>{use(promise)}</p>;
}

export default function App() {
  const [data, setData] = useState(null);
  return (
    <>
      <button onClick={() => setData({ name: load("Asha, evening batch", 400), marks: load("Marks: 78, 92, 85", 1300) })}>Open the profile</button>
      {data && (
        <Suspense fallback={<p>Opening…</p>}>
          <Part promise={data.name} />
          <Suspense fallback={<p className="soft">Looking for the marks…</p>}>
            <Part promise={data.marks} />
          </Suspense>
        </Suspense>
      )}
    </>
  );
}
%%
.soft { color: #5b6b6b; }
%%
click Open the profile
see Opening
see Asha, evening batch
see Looking for the marks
see Marks: 78, 92, 85
```

`use(promise)` means "I need this value, wait here". No `useEffect`, no `loading`. The name is there quickly, the marks come later. You decide with your boxes *what appears together*.

Careful: the promise mustn't be made *while drawing*, or there'd be a new one each time, and you'd wait for ever. Here it's made in the click. In real projects your framework or a library such as TanStack Query makes and keeps it.

An error in there isn't caught by Suspense, but by the fuse from chapter 33. The two like to stand together: outside `ErrorBoundary`, inside `Suspense`.

## Many small spinners are worse than one
A page on which nine things turn one after another and everything jumps is a torment. Put into *one* box what belongs together. And give the placeholder the height of what's coming.

::: class
A good restaurant doesn't make you wait for everything until the slowest dish is ready. But it doesn't bring rice, then after five minutes the dal, then a spoon either. It thinks about what belongs together on the table.
:::

::: mistake
Calling `lazy(...)` *inside* a component. With every drawing a new one is born, it loads anew, and it forgets everything. Always outside, at the top of the file.
:::

### A "stupid" question: how large is my app anyway?
`npm run build` tells you, file by file. As a rule of thumb: over 200 KB (gzip) for the first page, and it's worth looking. A tool such as `rollup-plugin-visualizer` shows you a map. Usually *one* library is to blame, and usually you only needed one function from it.

## Check yourself
::: ask What does React.lazy do?
It turns a component into one whose code is only loaded when it's shown for the first time.
:::
::: ask What does Suspense show, and until when?
The `fallback`, until everything inside it is ready.
:::
::: ask Why mustn't you create a promise while drawing for use()?
Every drawing would make a new one, and React would never finish waiting.
:::
::: ask Interview: how do you make the first load of a React app faster?
Split by routes with `lazy`, load rare and heavy things only when needed, check the bundle for libraries that are too large, and optimise pictures. Or let the server render the first page.
:::
::: try Take a project with a router and make each page `lazy`. Compare the output of `npm run build` before and after.
How many KB does somebody need now who only wants to log in?
:::

::: remember
Pack for two days, not for a year. Suspense describes the waiting. And decide what appears together.
:::
