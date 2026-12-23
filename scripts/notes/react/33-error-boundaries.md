# When Something Breaks
part: Stage 4: Building an app
> Error boundaries: a fuse, so that one broken lamp doesn't darken the whole house.
---
## The fuse
In a well-built house, each room has its own fuse. If the kettle breaks, the kitchen is dark. You can still read in the bedroom.

In a badly built one there's a single fuse for everything. The kettle, and the whole house is black.

React without precautions is the second house. If *one* component throws an error while drawing, React takes away the *whole* page. White. An **error boundary** is a fuse.

```app bad
import { Component, useState } from "react";

class Fuse extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error) { /* report it to yourself here */ }
  render() {
    if (!this.state.broken) return this.props.children;
    return (
      <div role="alert" className="box">
        <p>This part isn't working at the moment.</p>
        <button onClick={() => this.setState({ broken: false })}>Try again</button>
      </div>
    );
  }
}

function Weather() {
  const [data, setData] = useState({ city: { name: "Indore" } });
  return <div className="box"><p>Weather in {data.city.name}</p><button onClick={() => setData({})}>Break it</button></div>;
}

export default function App() {
  return (
    <>
      <h3>My page</h3>
      <Fuse><Weather /></Fuse>
      <div className="box"><p>The timetable, still here.</p></div>
    </>
  );
}
%%
.box { border: 1px solid #dfe7e8; border-radius: 14px; padding: 14px; margin-bottom: 10px; } .box p { margin: 0 0 8px; }
%%
click Break it
see This part isn't working
see still here
click Try again
see Weather in Indore
```

This is the one place where you still write a **class**. For functions, there's no such thing yet. In practice you take the small package `react-error-boundary`:

```jsx
import { ErrorBoundary } from "react-error-boundary";

<ErrorBoundary
  fallbackRender={({ resetErrorBoundary }) => <Sorry onRetry={resetErrorBoundary} />}
  onError={(error) => report(error)}
  resetKeys={[courseId]}
>
  <Reviews />
</ErrorBoundary>
```

`resetKeys`: if somebody chooses another course, the fuse goes back in by itself.

## What the fuse doesn't notice
It only watches over *drawing*. Not:

| Where | What you do instead |
|---|---|
| In a click | `try`/`catch`, and a message in the state |
| In `setTimeout`, after an `await` | The same |
| On the server | The framework has its own ways |

```jsx
async function save() {
  try {
    await addCourse(form);
  } catch {
    setMessage("Couldn't save. Your text is still here.");
  }
}
```

"Your text is still here" is the most important half of the sentence.

## Where do the fuses go?
- **One at the very outside.** The last net: never a white page.
- **One for each area** that can do without the others: sidebar, comments, chart.
- Not around every button. A house with 300 fuses isn't safer, only more confusing.

Ask: "If *this* breaks, what should still work?"

## Then find out about it
A visitor who sees an error doesn't write to you. They leave. So the app itself has to tell you. Services such as Sentry collect errors with place and browser. Set it up *before* the first release, not after the first complaint. And don't send personal data along.

::: mistake
`catch (e) {}`. Empty. The error's still there, only now nobody hears it any more. Either you do something about it, or you let it go on up. Never swallow.
:::

::: class
Good news readers get stuck too. They say "I beg your pardon", take a breath, and read on. Nobody remembers it afterwards. People only remember the one who ran out of the studio.
:::

### A "stupid" question: shouldn't good code have no errors at all?
It should. But somewhere there's an old browser, a server with a bad day, and a name with an emoji in it. You don't build a fuse because you're a bad electrician. You build it because you're a good one.

## Check yourself
::: ask What happens without a boundary when a component throws while drawing?
React removes the whole tree. The page is white.
:::
::: ask Does a boundary catch an error in onClick?
No. There you need `try`/`catch`.
:::
::: ask Where do you put boundaries?
One around the whole app, and one around every part the rest can do without.
:::
::: ask Interview: how do you handle errors in a React app?
Expected ones, such as a failed request, are states with a clear message. Unexpected ones while drawing are caught by boundaries. Both are reported, so that I hear about them. What somebody typed is never lost.
:::
::: try Break your own page: replace an API answer with `null`. What does the visitor see?
In F12 under *Network* you can also block an address. Do it for each one, one after another.
:::

::: remember
A fuse for each room. It protects drawing, not clicks. Never swallow, always report. And: "Your text is still here."
:::
