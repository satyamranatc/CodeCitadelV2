# Logging In
part: Stage 4: Building an app
> Who are you, what may you do, protected pages, and why the browser is never the guard.
---
## The curtain and the lock
In front of the staff room hangs a curtain. Decent people don't go in. But a curtain isn't a lock.

**Everything you build in React is a curtain.** It hides a button, it sends people to the login page. That's friendly and useful. But all the code is on the visitor's computer, and with F12 they can pull it aside. The *lock* is on the server. Always.

If you only take one sentence with you from this chapter, take this one.

## Two questions
| | Question | Example |
|---|---|---|
| **Authentication** | Who are you? | Password, Google, a code on the phone |
| **Authorisation** | What may you do? | Students see marks, teachers change them |

First the ID card, then the key.

## How does the page remember me?
@art flow
{"items":[["You log in","Email and password go to the server, over https"],["The server checks","And gives you a wristband, as at a festival"],["Every further question","The band comes along, the server looks at it"],["Log out","The band is cut"]]}
The wristband is a session cookie or a token.
@end

**Where does the band lie?** Best in a cookie that's marked `HttpOnly`, `Secure` and `SameSite`. JavaScript can't read it, so stolen code can't either. The browser sends it along by itself.

Many tutorials put a token (JWT) in `localStorage`. It's convenient. But every script on your page can read it, including one that somebody has smuggled in. If you have a choice: cookie.

## Three states, not two
When the page opens, you don't *know* yet whether somebody's logged in. You have to ask the server first. Whoever forgets that throws logged-in people out for half a second at every reload:

```app
import { createContext, use, useEffect, useState } from "react";

const Session = createContext(null);
const askWhoIAm = () => new Promise((ok) => setTimeout(() => ok(null), 500));

function SessionProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined: we don't know yet
  useEffect(() => {
    let here = true;
    askWhoIAm().then((u) => here && setUser(u));
    return () => { here = false; };
  }, []);
  return <Session value={{ user, setUser }}>{children}</Session>;
}

function OnlyFor({ role, children }) {
  const { user, setUser } = use(Session);
  if (user === undefined) return <p role="status">One moment…</p>;
  if (user === null) return (
    <>
      <p>Please log in first.</p>
      <button onClick={() => setUser({ name: "Kabir", role: "student" })}>As a student</button>
      <button onClick={() => setUser({ name: "Meera", role: "teacher" })}>As a teacher</button>
    </>
  );
  if (user.role !== role) return <><p>{user.name}, this page is for teachers.</p><button onClick={() => setUser(null)}>Log out</button></>;
  return children;
}

export default function App() {
  return <SessionProvider><OnlyFor role="teacher"><h3>Enter marks</h3></OnlyFor></SessionProvider>;
}
%%
%%
see One moment
see Please log in first
click As a student
see this page is for teachers
click Log out
click As a teacher
see Enter marks
```

`undefined`: I don't know yet. `null`: nobody. An object: that's them. You learnt this difference in chapter 1.

## A protected area in the router
```jsx
import { Navigate, Outlet, useLocation } from "react-router";

function Protected() {
  const { user } = useSession();
  const { pathname } = useLocation();
  if (user === undefined) return <Spinner />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
  return <Outlet />;
}

<Route element={<Protected />}>
  <Route path="marks" element={<Marks />} />
  <Route path="fees" element={<Fees />} />
</Route>
```

`next` remembers where the person wanted to go. After logging in, take them *there*, not to the start page. But check first that `next` begins with a single `/`. Otherwise somebody sends round a link that throws your people onto a strange site after logging in.

## Don't build it yourself
Storing passwords, resetting them, codes, blocking after ten attempts: whole teams work on that. Take something finished: Auth0, Clerk, Supabase Auth, Better Auth, or what your framework offers. For learning, build it once yourself. For real people, no.

::: mistake
`if (user.role === "admin") showDeleteButton()`, and the server deletes for *anyone* who asks. Somebody types the address by hand, and everything's gone. The check in the browser is for beauty. The one on the server is for safety. You need the second one always.
:::

::: mistake
Putting a secret key into the React code. "But it's in the `.env`!" With Vite everything beginning with `VITE_` ends up in the finished file, readable by all. Secrets live on the server.
:::

::: class
A bank has friendly signs: "Staff only". And it has a safe. Nobody has ever confused the two. On the web it happens every day.
:::

### A "stupid" question: is Google login safer than a password?
Usually, yes. You don't have to store any password at all, and what you don't have can't be stolen from you. And people don't invent the forty-first variant of their dog's name.

## Check yourself
::: ask What's the difference between authentication and authorisation?
Who are you, and what are you allowed to do.
:::
::: ask Why three states for the user instead of two?
At the beginning you don't know. If you treat "not known yet" as "nobody", logged-in people are sent to the login page when reloading.
:::
::: ask Is it enough to hide the delete button for students?
No. The server has to check with every request. The browser belongs to the visitor.
:::
::: ask Interview: where do you store a login token?
Best not in JavaScript's reach, but in an `HttpOnly`, `Secure`, `SameSite` cookie. In `localStorage` any script on the page can read it.
:::
::: try Build the login flow with a pretend server: three states, a protected page, `next`, and logging out.
Then play the burglar: open F12 and try to reach the protected page. You'll manage it. Now you know what the server is for.
:::

::: remember
React is the curtain, the server is the lock. Three states: don't know, nobody, somebody. And never build passwords yourself for real people.
:::
