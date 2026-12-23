# Talking to the Server Tidily
part: Stage 4: Building an app
> One file that knows the server, one place for errors, and environment variables.
---
## One phone for the whole office
In an office everybody calls the supplier themselves. Each has a different number, one of them old. When the supplier moves, forty people have to be told.

In another one *one* person makes the calls. "Order paper." They know the number, know what to do when it's engaged, and speak politely. When the supplier moves, one person changes one line.

If `fetch("https://...")` stands in 40 components, you have the first office.

## The one who makes the calls
```js
// lib/api.js
const BASE = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export async function api(path, { body, ...rest } = {}) {
  const res = await fetch(BASE + path, {
    credentials: "include",
    ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    ...rest,
  });
  if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => ({}))).message ?? "That didn't work");
  return res.status === 204 ? null : res.json();
}
```

Fifteen lines, and all of this is settled *once*: the address, the cookie, JSON, errors.

## Then one file for each topic
```js
// features/courses/courses.api.js
import { api } from "../../lib/api.js";

export const getCourses = (signal) => api("/courses", { signal });
export const getCourse = (id, signal) => api(`/courses/${id}`, { signal });
export const addCourse = (course) => api("/courses", { body: course });
```

```jsx
const courses = await getCourses();   // in the component: no address, no JSON, no status
```

@art flow
{"items":[["Component","\"I'd like the courses\""],["courses.api.js","Knows which addresses there are"],["api.js","Knows how to make calls"],["Server","Answers"]]}
Each one knows only its neighbour.
@end

When the server later says `course_name` instead of `name`, you translate that *here*, in one place, and no component notices.

## With Axios: an instance
```js
import axios from "axios";

export const http = axios.create({ baseURL: import.meta.env.VITE_API_URL, withCredentials: true, timeout: 10_000 });

http.interceptors.response.use(
  (res) => res.data,
  (error) => {
    if (error.response?.status === 401) window.location.assign("/login");
    return Promise.reject(error);
  },
);
```

An **interceptor** is the doorman: every answer passes him. "401? You're not logged in any more, this way please."

## Which error means what?
| Status | Say to people | Try again? |
|---|---|---|
| No connection | "Are you online?" | Yes, a button |
| 400, 422 | At the field that's wrong | After correcting |
| 401 | To the login page | |
| 403 | "This isn't for you" | No |
| 404 | "It doesn't exist any more" | No |
| 429 | "A little slower, please" | Later |
| 500 | "It's our fault, not yours" | Yes, a little later |

The last line is worth gold. People always think *they've* done something wrong.

## Different on each machine
On your laptop the server is `localhost:4000`, for the world it's `api.prime.example`. That's what **environment variables** are for:

```text
# .env.development
VITE_API_URL=http://localhost:4000

# .env.production
VITE_API_URL=https://api.prime.example
```

```js
import.meta.env.VITE_API_URL   // Vite puts in the value when building
import.meta.env.DEV            // true while developing
```

- With Vite, a name must begin with `VITE_`, otherwise your code doesn't get to see it. That's a safety belt.
- After a change, restart `npm run dev`. *Everybody* forgets this once.
- Files with real secrets, such as `.env.local`, don't go into Git. Put an `.env.example` without values there instead.

::: mistake
`VITE_OPENAI_KEY=sk-…`. The prefix means: "Please give this to everybody." Someone finds the key within hours, and you get the bill. A call that needs a secret goes through *your own* server.
:::

::: class
At the reception of a good hotel they never say "Error 503 in the laundry". They say: "Your shirt will be there at six, I'm sorry for the wait." What's going on behind it is their problem, not yours.
:::

### A "stupid" question: "blocked by CORS policy", what have I done wrong?
Usually nothing in React. The browser asks the *other* server: "May this page read your answer?" It said nothing, so: no. The permission has to be set *on the server*. While developing you can also let Vite pass the calls on (`server.proxy`).

## Check yourself
::: ask Why shouldn't fetch stand directly in components?
Address, headers and error handling would be repeated everywhere. A change on the server then concerns many files instead of one.
:::
::: ask What does VITE_ in front of a name mean?
The value is built into the browser code and is therefore public.
:::
::: ask Which of these errors is worth a "Try again" button?
No connection, and 500. With 403 or 404 the same thing would come again.
:::
::: ask Interview: how do you structure API calls in a React app?
One small client for base address, credentials and errors. On top, functions by topic. Components only use those, usually through TanStack Query. Addresses come from environment variables.
:::
::: try Search a project of yours for `fetch(`. How many places are there? Turn them into one.
And then change the address of the server. How many files did you have to touch?
:::

::: remember
One phone for the whole office. Each one knows only its neighbour. And whatever begins with `VITE_` is read by the whole world.
:::
