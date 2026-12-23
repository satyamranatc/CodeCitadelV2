# DevTools and Debugging
part: Stage 5: Professional CSS
> F12 as an X-ray machine, and a calm way to find any CSS mistake in a few minutes.
---
## The mechanic who listens
You bring your scooter to two mechanics. The first changes the plug, then the chain, then the tyre, and hopes. The second lets it run, listens, puts his ear closer, and says: "Here."

Most people debug CSS like the first one: `margin: 10px`, no, 20, no, `position: absolute`, no... This chapter turns you into the second.

## The X-ray machine
Right-click, *Inspect*, or F12:

| Where | What it tells you |
|---|---|
| **Elements** | The tree as it really is, not as you wrote it |
| **Styles** | All rules that hit this element. The strongest on top, losers crossed out |
| **Computed** | The final value, and from which rule it came |
| **Layout** | Shows grid lines and flex axes in colour |
| **Box drawing** | Margin, border, padding, content in numbers |
| **:hov** | Holds hover and focus, so you can look at them in peace |
| Phone symbol, Ctrl Shift M | Any screen size |

You can change everything right there: click on a value, arrow up, arrow down. Nothing gets broken, a reload brings it all back. Try it out there, and only then write the result into your file.

## Five questions, always in this order
@art flow
{"items":[["1. Is my file there at all?","Wrong path, not saved, old version in the cache"],["2. Does the selector hit?","Is the rule in Styles? If not, it doesn't fit"],["3. Does it win?","Crossed out? Then somebody is stronger"],["4. Is the value understood?","A yellow sign: spelling, unit, semicolon"],["5. Does it work in this situation?","width on inline, gap without flex, z-index without position"]]}
Most mistakes are found at 2 or 3. Whoever begins at 5 looks for a long time.
@end

For number 5, Chrome even shows a small *i* beside the line: "This property has no effect because...". Hardly anyone knows it.

## The trick that finds nearly everything
```css
* { outline: 1px solid red; }
```

Suddenly you see all the boxes. `outline` and not `border`, because it takes no room and changes nothing. This one line has saved more evenings than any book.

## The great classics
### Something sticks out sideways
```live
<div class="phone"><p>A normal text.</p><div class="bad">I'm 260 px wide, whatever happens</div></div>
%%
.phone { width: 200px; border: 2px dashed #9fb0b6; overflow-x: auto; padding: 8px 0; }
.bad { width: 260px; background: #f6d9a8; padding: 8px; box-sizing: border-box; }
```

Paste this into the *Console*. It names the culprits:

```js
document.querySelectorAll("*").forEach((e) => {
  if (e.getBoundingClientRect().right > document.documentElement.clientWidth) console.log(e);
});
```

Don't hide it with `overflow-x: hidden` on the body. That's a carpet over a hole in the floor, and it also breaks `sticky`.

### It lies underneath
Find the folder: go up from the element, parent by parent, and look for `z-index`, `transform`, `opacity`, `filter`. The first one with a stacking context is your folder. Lift *that* one. Chapter 11 has the picture.

### My rule loses
Look in *Styles* who stands above. If you move the mouse over the selector, Chrome shows its strength, for example (0,2,1). Don't add an `!important`. Make the other one weaker, or put it in a layer.

### It isn't as high as I want
`height: 100%` without a parent that has a height. Or a flex item that doesn't stretch, because `align-items: center` is set.

### It works for me, but not for others
The old file is in the cache: hard reload with Ctrl Shift R. Or it's another browser: look at Baseline. Or they have larger letters: test with zoom.

## When nothing helps: halve it
Delete half of the HTML. Is the mistake still there? Then it's in this half. Halve again. After seven steps you've got one line out of 128.

What's left is called a **minimal example**. In half of all cases you see the mistake while making it. In the other half you've got something you can show to others: "Look, twelve lines, and it does this." People like to help with that. Nobody helps with 900 lines.

::: class
"It doesn't work" is what a patient says. "The box is 40 pixels too wide, but only when the menu is open" is what a doctor says. When you can describe the mistake that exactly, you've usually already found it.
:::

::: mistake
Changing three things at once. It works, and you don't know why. And tomorrow, when it's broken again, you know nothing. One change, look, next change.
:::

### A "stupid" question: do professionals still get stuck?
Every day. The difference isn't that they make no mistakes. They don't panic, and they don't guess. Ghabrana nahi, dekhna hai.

## Check yourself
::: ask Your rule isn't in Styles at all. What does that tell you?
The selector doesn't hit the element, or the file isn't loaded.
:::
::: ask Why outline and not border for finding boxes?
Outline takes no room. A border would shift everything, and you'd be looking at a different page.
:::
::: ask The page scrolls sideways. How do you find the culprit?
Outline on everything, or the few lines in the console that list all elements sticking out on the right.
:::
::: ask Interview: how do you debug a CSS problem?
I describe it exactly and make it happen again. Then in this order: file loaded, selector hits, rule wins, value valid, right situation. If that doesn't help, I reduce it to a minimal example. One change at a time.
:::
::: try Ask a friend to put three mistakes into your stylesheet. Find them with the five questions, and stop the time.
Then swap. It's the best CSS game there is.
:::

::: remember
Don't guess, look. File, selector, winner, value, situation. One change at a time. And if you're stuck, halve it.
:::
