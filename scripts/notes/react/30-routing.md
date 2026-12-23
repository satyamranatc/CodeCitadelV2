# Routing and Navigation
part: Stage 4: Building an app
> Many addresses in one page: routes, links, parameters and nested layouts with React Router.
---
## One theatre, many plays
A theatre has one stage. On Monday it's a palace, on Tuesday a railway station. The house stays, the seats stay, only the scenery changes. And on the *ticket* stands which play it is.

In a single-page app, the address is the ticket. The **router** reads it and pushes the right scenery onto the stage.

## Looking inside first
The browser can change the address *without* reloading: `history.pushState`. A router watches the address and shows the matching component. Here's one in small, with a made-up address bar:

```app
import { createContext, use, useState } from "react";

const Address = createContext(null);

function Link({ to, children }) {
  const { path, go } = use(Address);
  return (
    <a href={to} aria-current={path === to ? "page" : undefined} onClick={(e) => { e.preventDefault(); go(to); }}>
      {children}
    </a>
  );
}
function Route({ path, children }) {
  return use(Address).path === path ? children : null;
}

export default function App() {
  const [path, go] = useState("/");
  return (
    <Address value={{ path, go }}>
      <p className="bar">prime.example{path}</p>
      <nav><Link to="/">Home</Link><Link to="/courses">Courses</Link><Link to="/fees">Fees</Link></nav>
      <Route path="/"><h3>Welcome</h3></Route>
      <Route path="/courses"><h3>Python, Web, SQL</h3></Route>
      <Route path="/fees"><h3>From ₹900 a month</h3></Route>
    </Address>
  );
}
%%
.bar { background: #eef4f4; border-radius: 99px; padding: 6px 16px; font-family: monospace; }
nav { display: flex; gap: 18px; margin-bottom: 14px; } a { color: #006d6d; } a[aria-current] { font-weight: 700; text-decoration: none; }
%%
see Welcome
click Courses
see prime.example/courses
see Python, Web, SQL
```

Twenty lines, and you've got the idea. A real one can also go back, knows parameters, and loads data.

## React Router
```bash
npm install react-router
```

```jsx
import { BrowserRouter, Routes, Route } from "react-router";

<BrowserRouter>
  <Routes>
    <Route path="/" element={<Layout />}>
      <Route index element={<Home />} />
      <Route path="courses" element={<Courses />} />
      <Route path="courses/:id" element={<Course />} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>
</BrowserRouter>
```

In older projects it says `react-router-dom`. The same thing, only the package was renamed.

| Line | Meaning |
|---|---|
| `index` | Shown when nothing follows after the parent |
| `:id` | A blank space. `/courses/42` gives id = "42" |
| `*` | Everything else. Your 404 page |

## Nested: the frame stays
`Layout` is the theatre. The stage in it is called `Outlet`:

```jsx
import { NavLink, Outlet } from "react-router";

function Layout() {
  return (
    <>
      <header>
        <NavLink to="/courses" className={({ isActive }) => (isActive ? "here" : "")}>Courses</NavLink>
      </header>
      <main><Outlet /></main>
    </>
  );
}
```

`NavLink` knows whether you're there. It also sets `aria-current="page"` by itself.

## Reading the ticket
```jsx
import { useParams, useSearchParams, useNavigate } from "react-router";

function Course() {
  const { id } = useParams();                    // /courses/42 → "42", always text
  const [search, setSearch] = useSearchParams(); // ?tab=reviews
  const navigate = useNavigate();

  const tab = search.get("tab") ?? "about";

  async function book() {
    await saveBooking(id);
    navigate("/thanks");
  }
}
```

**Link or navigate?** If a *person* goes somewhere: `Link`. It's a real link, you can open it in a new tab, and share it. If the *program* decides, after saving for example: `navigate`.

## The address is state too
A filter, a search, a tab: if you put them in the address, then sharing, reload and the back button work *for free*. If you put them into `useState`, all three are broken.

The test: "Would I want to send this view to a friend?" Then it goes in the address.

::: mistake
A normal `<a href="/courses">` inside the app. The whole page loads anew, and all your state is gone. Inside: `Link`. To other websites: `a`.
:::

::: mistake
It works on your laptop, but on the internet `/courses/42` gives a 404 when reloading. The server is looking for a *file* of that name. It has to send `index.html` for every address. On Vercel or Netlify that's one line of settings, chapter 44.
:::

::: class
When you ask the way in an old town and they say: "Where the banyan tree used to be, then left", you never arrive. A good address can be written on an envelope, and everybody finds it.
:::

### A "stupid" question: do I need this with Next.js too?
No. There the *folders* are the routes: `app/courses/[id]/page.js`. The ideas are the same: frame, blank space, link. You only write them differently.

## Check yourself
::: ask What is Outlet?
The place in a frame where the matching child route appears.
:::
::: ask What type is id from useParams?
Always text. For calculating: `Number(id)`.
:::
::: ask Where does the chosen filter belong?
In the address, as `?category=web`. Then you can share it, reload, and go back.
:::
::: ask Interview: what's the difference between Link and useNavigate?
`Link` is a real link that people press. `useNavigate` changes the address from code, for example after a form has been saved.
:::
::: try Four pages: home, list, detail with `:id`, and a 404 with humour. Then test the back button from everywhere.
And reload on the detail page. Does it survive?
:::

::: remember
The address is the ticket. The frame stays, the stage changes. Link for people, navigate for programs. And what you'd share goes in the address.
:::
