# JavaScript Again: DOM, Events, fetch
part: Stage 1: Before React
> How a page changes without React, why that gets tiring, and how data comes from a server.
---
## First the hard way
You could learn to wash clothes with a machine straight away. But whoever has once washed a blanket by hand knows *what the machine is doing for them*, and never complains about its noise again.

So today we wash by hand. One small counter, without React.

```live h=130
<p>Asha has <b id="n">3</b> cups of chai.</p>
<button>One more</button>
%%
button { font: inherit; padding: 8px 16px; border-radius: 10px; border: 1px solid #b9c8cc; background: white; }
```

(This one only shows how it looks. In the next stage, all examples react to you.)

```js
const number = document.querySelector("#n");
const button = document.querySelector("button");
let count = 3;

button.addEventListener("click", () => {
  count = count + 1;
  number.textContent = count;
});
```

The browser keeps your page as a tree of objects, the **DOM**. You look for a branch, and change it.

## And now it grows
"Can we show the price too? And from ten cups, a warning. And a button that sets it back."

```js
button.addEventListener("click", () => {
  count = count + 1;
  number.textContent = count;
  price.textContent = `₹${count * 15}`;
  if (count >= 10) warning.hidden = false;
});
reset.addEventListener("click", () => {
  count = 0;
  number.textContent = count;
  price.textContent = "₹0";
  // Did you notice? The warning is still there.
});
```

Do you see the mistake? In `reset` somebody forgot the warning. With two buttons and three places, that's six things to remember. With ten buttons and twenty places, two hundred. **Nobody can keep that in their head.** The number and what's on the screen drift apart.

That's the pain React was made for. Not speed. Not fashion. *This.*

@art compare
{"left":{"title":"By hand","sub":"You say HOW","points":["Find the element","Change the text","Don't forget the price","Don't forget the warning"]},"right":{"title":"React","sub":"You say WHAT","points":["With this count, the page looks like this","React finds out what has to change","Forgetting isn't possible"]}}
Two different ways of thinking. The right one is called declarative.
@end

## Events rise like bubbles
Somebody presses a button that lies in a card, and the card lies on the page. Who has been clicked? All three. First the button hears it, then the card, then the page. Like a bubble in water. It's called **bubbling**.

```js
card.addEventListener("click", () => openCourse());
heart.addEventListener("click", (event) => {
  event.stopPropagation();   // the bubble ends here, the course doesn't open
  like();
});
```

And the second useful word: `event.preventDefault()`. "Dear browser, don't do what you'd normally do." With a form that means: don't reload the page.

## Asking a server
```js
async function loadCourses() {
  const response = await fetch("/api/courses");
  if (!response.ok) throw new Error(`The server says ${response.status}`);
  return response.json();
}
```

@art flow
{"items":[["fetch","Send a letter to an address"],["response","The envelope is here. What does the stamp say? 200 is good, 404 isn't there, 500 something broke"],["json()","Open it and read the letter. That takes time too, so await"]]}
Two waits: one for the envelope, one for the letter.
@end

What nobody expects: `fetch` thinks a 404 is a *success*. The post did arrive! It only throws an error when there's no connection at all. So always look at `response.ok` yourself.

Sending something:

```js
await fetch("/api/courses", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ name: "Python" }),
});
```

::: mistake
Only writing the way for when everything goes well. In the lift, in the tunnel, at the end of the month there's no internet. Every question to a server has three answers: *waiting*, *there*, *didn't work*. If you only design one of them, you've built a third of it.
:::

::: class
At the railway station you don't only ask "When does the train leave?". You ask "And if it's cancelled?". People who think about the second question while they're at it seldom sit on a suitcase at midnight.
:::

### A "stupid" question: will I still need the DOM later with React?
Rarely directly. But you should know that it's there. React isn't magic, it does exactly what you did above. It only does it without forgetting anything.

## Check yourself
::: ask What does stopPropagation do, and what does preventDefault do?
The first stops the bubble on its way up. The second forbids the browser its usual behaviour.
:::
::: ask Does fetch throw an error with a 404?
No. Only without a connection. So check `response.ok`.
:::
::: ask Why does the version by hand become difficult when it grows?
Every event has to know every place that depends on it. Sooner or later one is forgotten, and data and screen don't match any more.
:::
::: ask Interview: what does declarative mean?
You describe what the result should look like for a given state, and not the steps to get there. React works out the steps.
:::
::: try Build the chai counter with price, warning from ten cups, and reset, by hand and without React. Keep the file.
In chapter 17 you'll build the same thing with React. Then put both side by side. That moment is worth more than any explanation.
:::

::: remember
You now know what the machine does for you. React isn't faster hands. It's: never forget a place again.
:::
