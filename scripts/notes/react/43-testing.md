# Testing
part: Stage 6: Professional React
> Vitest and React Testing Library: checking what people see, not how you built it.
---
## Tasting before serving
A cook who never tastes sends the soup out and hopes. Then the plates come back.

A cook who weighs every grain of salt needs three hours for one soup.

A good one dips a spoon in, at the right moments. Tests are the spoon. Not everything, not nothing. *Where it matters.*

## Setting up
```bash
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom
```

```js
// vite.config.js
export default defineConfig({
  plugins: [react()],
  test: { environment: "jsdom", globals: true, setupFiles: "./src/setup-tests.js" },
});

// src/setup-tests.js
import "@testing-library/jest-dom/vitest";
```

- **Vitest** runs the tests, quickly, and shares its settings with Vite.
- **jsdom** plays browser.
- **Testing Library** finds things on the page *as a person would*.

Into `package.json` under scripts: `"test": "vitest"`. Then `npm test`.

## The first one: without React
```js
import { expect, test } from "vitest";
import { withTax } from "./money.js";

test("adds 18 percent and rounds", () => {
  expect(withTax(100)).toBe(118);
  expect(withTax(0)).toBe(0);
});
```

If you've got a calculation, take it out of the component. Then it's as easy to test as this. That's a second good reason for tidy code.

## A component, through a person's eyes
```jsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { JoinForm } from "./JoinForm.jsx";

test("sends the name", async () => {
  const user = userEvent.setup();
  const onJoin = vi.fn();
  render(<JoinForm onJoin={onJoin} />);

  await user.type(screen.getByLabelText("Name"), "Asha");
  await user.click(screen.getByRole("button", { name: "Join" }));

  expect(onJoin).toHaveBeenCalledWith("Asha");
  expect(screen.getByText("Welcome, Asha!")).toBeInTheDocument();
});
```

Read it aloud: "Write Asha into the field Name, press Join, then it should say Welcome." Three parts, always the same: **set the table, do something, look.**

It says nothing about state, hooks or class names. If you rebuild the inside tomorrow, and people notice no difference, then the test shouldn't notice any either. That's the whole philosophy:

> The more your tests resemble the way your software is used, the more confidence they can give you.

## How do you find something?
| First | `getByRole("button", { name: "Join" })` |
|---|---|
| Then | `getByLabelText`, `getByText` |
| Only if nothing else works | `getByTestId` |

If you *can't* find your button by its role, then a screen reader can't either. The test has just found a real mistake for you.

| | Not there | Use it for |
|---|---|---|
| `getBy…` | Error at once | It should be there |
| `queryBy…` | `null` | It should *not* be there |
| `findBy…` | Waits up to a second | It's still coming |

## A pretend server
```jsx
vi.mock("./courses.api.js", () => ({ getCourses: vi.fn() }));

test("says so when the server is ill", async () => {
  getCourses.mockRejectedValue(new Error("500"));
  render(<Courses />);
  expect(await screen.findByRole("alert")).toHaveTextContent("isn't well");
});
```

Here it pays off that everything goes through *one* file, chapter 32. For larger projects, look at **MSW**, which catches the requests themselves.

## What do you test?
1. What costs money if it breaks: paying, logging in, saving.
2. What has *already* broken once. First a test that shows the mistake, then the repair.
3. Rules with corners: discounts, dates, permissions.

Not: that a heading is blue. Not: that React works. They test that themselves.

And for the three most important ways through your app, one test in a real browser, with **Playwright**. Slow, but it sees everything.

::: class
When you leave the house you check: keys, phone, stove. Three things. Not whether the wall is still there.
:::

::: mistake
Making a green test out of a red one by changing the *expectation*. "It says 117 now, so let's write 117." Perhaps the test had been right. Always ask first: which of the two is lying?
:::

### A "stupid" question: how many percent should be covered?
A better question: "Would I dare to release on Friday evening?" If yes, you've got enough. If not, write the test for whatever you're just thinking of.

## Check yourself
::: ask Why getByRole and not a class name?
People and screen readers find it that way too. Class names change without anything being broken.
:::
::: ask How do you check that something is not there?
`expect(screen.queryByText("…")).not.toBeInTheDocument()`.
:::
::: ask When findBy?
When it only appears after a moment, for example after loading.
:::
::: ask Interview: what do you test in a React app?
Behaviour, as people experience it: they type, press, and see something. Calculations on their own, a few complete paths in a real browser. No internal details such as state or hooks.
:::
::: try Write three tests for your basket from chapter 27: add twice, remove, empty.
Then deliberately break the reducer. Does the test notice? A test that has never been red proves nothing.
:::

::: remember
Dip in the spoon where it matters. Test like a person. And only trust a test you've seen red.
:::
