# Actions
part: Stage 5: Modern React
> Forms in React 19: useActionState, useFormStatus, and optimism with useOptimistic.
---
## Every form tells the same story
Press. Wait. Button off. Answer. Either "Thank you" or "Something's missing". Then the field empty again. You've written that by hand ten times: `isLoading`, `error`, `try`, `finally`, `preventDefault`.

If everybody tells the same story over and over, there should be a word for it. Since React 19 there is: **action**.

```app
import { useActionState } from "react";

const saveOnServer = (name) => new Promise((ok, no) =>
  setTimeout(() => (name.length < 3 ? no(new Error("At least three letters, please")) : ok()), 700));

async function join(before, formData) {
  const name = formData.get("name").trim();
  try {
    await saveOnServer(name);
    return { done: `Welcome, ${name}!` };
  } catch (e) {
    return { wrong: e.message, name };
  }
}

export default function App() {
  const [answer, action, pending] = useActionState(join, {});
  return (
    <form action={action}>
      <label>Name <input name="name" defaultValue={answer.name} /></label>
      <button disabled={pending}>{pending ? "Sending…" : "Join"}</button>
      <p role="status">{answer.wrong ?? answer.done}</p>
    </form>
  );
}
%%
%%
type Name=Al
click Join
see Sending…
see At least three letters
type Name=Alina
click Join
see Welcome, Alina!
```

@art lines
{"title":"const [answer, action, pending] = useActionState(join, {})","rows":[["join(before, formData)","Your function: gets the last answer and the form, gives back the next answer"],["{}","The answer before the first time"],["answer","What your function last gave back"],["action","Goes to <form action={…}>"],["pending","Is it still running?"]]}
No preventDefault, no isLoading, no finally.
@end

After a successful action React empties the form. That's why `name` comes back with the mistake and stands in `defaultValue`: nobody should have to type twice.

## A button that knows it by itself
```app
import { useFormStatus } from "react-dom";

const wait = () => new Promise((ok) => setTimeout(ok, 900));

function Submit({ children }) {
  const { pending } = useFormStatus();
  return <button disabled={pending}>{pending ? "One moment…" : children}</button>;
}

export default function App() {
  return <form action={wait}><Submit>Save</Submit></form>;
}
%%
%%
click Save
see One moment…
wait 1000
see Save
```

It asks the form *around* it: "Are you busy?" One button for all the forms of your app. It has to be a component of its own *inside* the form.

## Optimism
You press the heart in a chat. Does it turn red after a second, when the server has nodded? No, *at once*. The app is **optimistic**: it'll be all right. If not, it takes it back.

```app
import { startTransition, useOptimistic, useState } from "react";

const server = (ok) => new Promise((yes, no) => setTimeout(() => (ok ? yes() : no()), 1000));

export default function App() {
  const [likes, setLikes] = useState(12);
  const [shown, addNow] = useOptimistic(likes, (n, more) => n + more);
  const [note, setNote] = useState("");

  const like = (works) => startTransition(async () => {
    addNow(1);
    setNote("");
    try { await server(works); startTransition(() => setLikes((n) => n + 1)); }
    catch { startTransition(() => setNote("That didn't go through. Try again?")); }
  });

  return (
    <>
      <p><b>{shown}</b> likes. {note}</p>
      <button onClick={() => like(true)}>Like</button>
      <button onClick={() => like(false)}>Like without internet</button>
    </>
  );
}
%%
%%
click Like
see 13 likes
wait 1200
see 13 likes
click Like without internet
see 14 likes
see 13 likes. That didn't go through
```

With the second button: 14 at once, then honestly back to 13, with a sentence. `useOptimistic` shows the wish only as long as the action is running. After that the truth counts.

**When may you be optimistic?** Hearts, ticks, moving something, a chat message. **When not?** Payments, bookings, anything that can't be taken back. Nobody wants to read "Seat booked", and then "Sorry, not after all".

## Without a server
Actions also run in the browser alone, as here. Together with a framework, the function can stand *directly on the server*, with `"use server"` at the top. Then the form even works before the JavaScript has loaded. More about that in the next chapter.

::: class
You order tea in a place where they know you. The boss calls: "Already on its way!" He hasn't even turned round yet. He's nearly always right. And if there's no milk, he comes himself and tells you.
:::

::: mistake
Being optimistic and *forgetting* the way back. The heart is red, on the server it isn't, and tomorrow it's gone. An app that lies is worse than a slow one.
:::

### A "stupid" question: is onSubmit wrong now?
No. It still works, and you'll see it everywhere. For a search field with immediate results you don't need an action. For "send and wait for an answer" it's simply less to write.

## Check yourself
::: ask Which three things does useActionState give you?
The last answer, the action for the form, and whether it's still running.
:::
::: ask What does useOptimistic do when the action has ended?
It shows the real value again. If you haven't changed that, the optimistic one is gone.
:::
::: ask Why does useFormStatus sit in a separate button component?
It asks the form above it. In the same component as the form there's none above it.
:::
::: ask Interview: when is an optimistic update a bad idea?
When a mistake has consequences or can't be taken back: payments, bookings, sending. There I show clearly that it's still running.
:::
::: try Build a to-do list where new things appear at once, pale, and turn dark when the "server" has confirmed.
And let the server refuse every third one. Does your list stay honest?
:::

::: remember
Press, wait, answer: that's an action. Be optimistic when it can be taken back. And never forget the way back.
:::
