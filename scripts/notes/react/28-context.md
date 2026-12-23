# Context
part: Stage 4: Building an app
> Something the whole tree needs, without carrying it through every floor.
---
## The announcement in the house
In a tall building somebody wants to tell the seventh floor: "The water will be off from ten." They could tell the first floor, who tells the second, who tells the third... By the fifth it's "The daughter's off at ten."

Or there's a *loudspeaker* in the stairwell. Whoever needs to know, listens. The others go on cooking.

Passing props through seven floors is the first. **Context** is the second.

```app
import { createContext, useContext, useState } from "react";

const Theme = createContext("light");

function Card({ children }) {
  const theme = useContext(Theme);
  return <div className={`card ${theme}`}>{children}</div>;
}
function Page() {
  return <Card>I'm two floors down, and nobody handed me anything.</Card>;
}

export default function App() {
  const [theme, setTheme] = useState("light");
  return (
    <Theme value={theme}>
      <button onClick={() => setTheme(theme === "light" ? "dark" : "light")}>Switch</button>
      <Page />
    </Theme>
  );
}
%%
.card { border-radius: 14px; padding: 18px; border: 1px solid #dfe7e8; } .dark { background: #172323; color: #e4eded; }
%%
see two floors down
click Switch
see nobody handed me anything
```

@art flow
{"items":[["createContext","Put up a loudspeaker. The value in brackets is for those who live outside the house"],["<Theme value={…}>","Speak. Everyone inside can hear it"],["useContext(Theme)","Listen. You always hear the nearest one above you"]]}
Three steps. In code before React 19, it says <Theme.Provider value={…}>.
@end

## What belongs on the loudspeaker?
Things that *many* need and that *seldom* change: who's logged in, language, light or dark.

And what doesn't? Everything else. If you announce every small thing, nobody listens any more. In React's case it's worse: they *all* listen. Whoever uses a context is drawn again whenever its value changes.

## Often it's enough to turn it round
Before you put up a loudspeaker, look at whether the floors in between need the thing at all:

```jsx
// Carried through three floors
<Page user={user} />   // → <Header user={user} /> → <Avatar user={user} />

// Turned round: the one who has it builds it
<Page header={<Avatar user={user} />} />
```

`children` and props with JSX solve half of all these cases. Without a loudspeaker.

## Neatly packed
In real projects you build a small package from context and hook:

```app
import { createContext, use, useState } from "react";

const Session = createContext(null);

function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const login = (name) => setUser({ name });
  const logout = () => setUser(null);
  return <Session value={{ user, login, logout }}>{children}</Session>;
}
function useSession() {
  const s = use(Session);
  if (!s) throw new Error("useSession needs a SessionProvider around it");
  return s;
}

function Header() {
  const { user, login, logout } = useSession();
  return user
    ? <p>{user.name} <button onClick={logout}>Log out</button></p>
    : <button onClick={() => login("Asha")}>Log in</button>;
}
function Greeting() {
  const { user } = useSession();
  return <h3>{user ? `Good to see you, ${user.name}` : "Welcome, stranger"}</h3>;
}

export default function App() {
  return <SessionProvider><Header /><Greeting /></SessionProvider>;
}
%%
%%
see Welcome, stranger
click Log in
see Good to see you, Asha
click Log out
see Welcome, stranger
```

Header and Greeting don't know each other, and still they always agree. And if somebody forgets the provider, there's a sentence they can understand, not "Cannot read properties of null".

`use(Session)` is the newer form of `useContext(Session)`. It may even stand after an `if`.

::: mistake
Believing context *is* a state manager. It isn't. It only *transports*. What it transports still comes from `useState` or `useReducer`.
:::

::: class
The school bell is for everyone: break! If the teacher wants to say something to Kabir, she goes to his desk. Whoever uses the bell for everything only makes noise.
:::

### A "stupid" question: why not put everything into one large context?
Because then every change concerns everyone. You type a letter in the search field, and the footer thinks along. Several small loudspeakers: one for the user, one for the theme.

## Check yourself
::: ask What problem does context solve?
Passing a value through many components that don't need it themselves.
:::
::: ask Which value does useContext give when there are two providers above it?
That of the nearest one.
:::
::: ask What do you try before you take context?
Whether `children`, or JSX as a prop, makes the way shorter.
:::
::: ask Interview: when is context the wrong choice?
For values that change often and are used in many places: all consumers are drawn again. Then a store with selectors is better. And also if the way is only two floors long.
:::
::: try Build a language switch for three languages. `t("welcome")` gives the word in the language chosen.
A provider, a hook `useT()`, an object with words. Use Hindi, English and your mother tongue.
:::

::: remember
A loudspeaker for things that many need and that seldom change. First try to turn it round. It transports, it doesn't store.
:::
