# Libraries Worth Knowing
part: Stage 6: Professional React
> TanStack Query, forms, component libraries and shadcn/ui: what each takes off your hands, and how to choose.
---
## Borrowed tools
A joiner builds chairs. Does he build his own drill too? No. But he knows *how* a drill works, otherwise he drills through the table.

You've built all of these things yourself in small: loading, forms, stores, tabs. Now you may borrow. You'll know what's going on inside.

## TanStack Query: data from the server
Remember chapter 22: loading, error, race, cleaning up. And you still didn't have: remembering, refreshing, asking again, sharing. That's this library:

```jsx
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

function Courses() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["courses", { level: "beginner" }],
    queryFn: ({ signal }) => getCourses("beginner", signal),
  });

  if (isPending) return <Skeleton />;
  if (isError) return <Sorry onRetry={refetch} />;
  return <List courses={data} />;
}
```

The heart of it is the **queryKey**: the label on the drawer. If two components ask with the same label, there's only *one* question. If the label changes, new data is fetched. If somebody comes back to the tab, it looks whether anything's new.

```jsx
const client = useQueryClient();
const add = useMutation({
  mutationFn: addCourse,
  onSuccess: () => client.invalidateQueries({ queryKey: ["courses"] }),
});
```

"I've added something, so what's in the drawer *courses* is old. Fetch it again."

This one library throws out most of the effects from most projects. If you only learn one from this page, take this one.

## React Hook Form: large forms
For two fields, `useState` or an action is enough. With twenty, rules, and several steps:

```jsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ resolver: zodResolver(Student) });

<form onSubmit={handleSubmit(save)}>
  <input {...register("name")} aria-invalid={!!errors.name} />
  {errors.name && <small>{errors.name.message}</small>}
  <button disabled={isSubmitting}>Save</button>
</form>
```

It works *uncontrolled*, so a letter doesn't draw the whole form again. And the Zod rules can be used on the server as well: written once, checked twice.

## Buttons, menus, dialogs
| Kind | Examples | You get | Suits |
|---|---|---|---|
| Finished look | MUI, Ant Design, Mantine | Everything, at once, in their style | Internal tools, quickly |
| Behaviour only | Radix, React Aria, Base UI | Keyboard and focus. You bring the CSS | Your own design |
| Copied into your project | shadcn/ui | Code that belongs to you | Tailwind projects |

**shadcn/ui** isn't really a library. A command puts the *source code* of the button into your folder:

```bash
npx shadcn@latest init
npx shadcn@latest add button dialog
```

After that it's *yours*. You can change every line. The price: nobody updates it for you.

And the trap: everything looks like everybody else's. Remember chapter 34 of the CSS notes: take the behaviour, give it *your* tokens.

## How do you choose?
Before each `npm install`, five questions:

1. **Can I do it myself in 20 lines?** Then do that. `cx` was one line.
2. **When was the last release?** Two years of silence is a sign.
3. **How large is it?** Look at bundlephobia.com.
4. **What if it dies?** Is it in one file of mine, or in two hundred?
5. **Do I understand what it does?** If not, build it once in small first.

Each package is a guest in your house. Most are pleasant. But they all have a key.

::: class
Borrow a drill, not a whole joiner. If a library decides for you how your product feels, you didn't borrow it. It borrowed you.
:::

::: mistake
Beginning a project with 14 libraries, "that's what a modern stack looks like". You then learn 14 instruction manuals instead of building something. Begin with none, and fetch the first one when it hurts.
:::

### A "stupid" question: which are right in two years' time?
Nobody knows. Redux was "a must", then "dead", then Toolkit came. But *state, effects, props, keys, HTML and CSS* have stayed. So put your time into those, and learn the libraries when you need them.

## Check yourself
::: ask What is a queryKey for?
It's the name of the stored answer. The same key shares one answer, a changed key loads anew.
:::
::: ask What does invalidateQueries do?
It marks stored answers as old, so that they're fetched again.
:::
::: ask What's different about shadcn/ui?
The code is copied into your project and belongs to you, instead of coming from a package.
:::
::: ask Interview: why TanStack Query instead of useEffect with fetch?
Data from the server is a copy that gets old. The library stores answers, shares them, asks again, repeats after errors, and avoids races. With `useEffect` I'd have to write all that myself for each request.
:::
::: try Rebuild your data loading from chapter 22 with TanStack Query. How many lines are gone?
Then switch to another tab and back again, and watch the Network tab in F12.
:::

::: remember
First build it in small, then borrow. Query for the server, five questions before every package. And the foundations outlive all of them.
:::
