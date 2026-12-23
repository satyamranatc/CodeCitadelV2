# Interview Questions
part: Stage 7: Prove it
> Real questions with short answers, and how you think aloud when you don't know one.
---
## What they really want to know
A student came back from an interview, unhappy. "They asked about flexbox, and I'd forgotten `align-content`." - "And what did you say?" - "Nothing." *That* was the mistake, not the gap.

Nobody expects a dictionary. They want to see how you think when something is missing. So say: "I don't have the word right now. I'd look at the cross axis, because..." Now they know more about you than from ten right answers.

A good answer has three parts: **the answer in one sentence, the reason, an example from your own work.**

## Foundations
::: ask What is the box model?
Every element is a box of content, padding, border and margin. With `border-box`, the width includes padding and border. I set that for everything.
:::
::: ask How is specificity calculated?
Ids, then classes, attributes and pseudo-classes, then elements. Compared from left to right. When equal, the later one wins. Before that come `!important` and layers.
:::
::: ask What is inherited?
Mostly what concerns text: colour, font, line height. Boxes aren't: margin, padding, border, background.
:::
::: ask em or rem?
`rem` is relative to the page, `em` to the element. I use `rem` for sizes, and `em` where something should grow with its text.
:::
::: ask What is margin collapsing?
Vertical margins of neighbours, or of parent and first child, melt together into the larger one. Not in flex or grid.
:::
::: ask What are pseudo-elements for?
Parts that aren't in the HTML, such as `::before`. For decoration, not for information.
:::

## Layout
::: ask Flexbox or grid?
Flexbox for one direction, where the content decides. Grid for rows and columns that I plan. I often use both: grid for the page, flex inside the parts.
:::
::: ask Centre something, both ways. How many ways do you know?
`display: grid; place-items: center`. Flex with `justify-content` and `align-items`. `position: absolute; inset: 0; margin: auto` with a fixed size.
:::
::: ask What does flex: 1 mean exactly?
`flex-grow: 1`, `flex-shrink: 1`, `flex-basis: 0`. All start at zero and share the room equally.
:::
::: ask Explain the values of position.
`static` is normal. `relative` keeps its place and is the anchor. `absolute` is measured from the nearest positioned ancestor. `fixed` from the window. `sticky` flows until its limit, then sticks.
:::
::: ask What is a stacking context?
A closed level for `z-index`. Children can't rise above it. It's made, for example, by a positioned element with `z-index`, by `transform`, `opacity` below 1, or `isolation: isolate`.
:::
::: ask Why does a flex item overflow with a long word?
Its minimum size is its content. `min-width: 0` allows it to become smaller, plus `overflow-wrap: anywhere`.
:::

## Responsive and modern
::: ask What does mobile first mean, and why?
Basic styles for small screens, and `min-width` adds for larger ones. Less code to undo, and you think about what's important.
:::
::: ask When container queries instead of media queries?
When a component should adapt to its place, not to the window. A card in the sidebar and in the main area, for example.
:::
::: ask What does clamp() do?
Smallest value, wish, largest value. Good for headlines that flow without breakpoints.
:::
::: ask What can :has() do?
Choose an element by its content: `form:has(:user-invalid)`. It used to need JavaScript.
:::
::: ask How do you keep layout shift away?
Width and height on pictures, places kept free for late content, fonts with a fitting fallback.
:::
::: ask Which properties do you animate?
`transform` and `opacity`. The others can force the browser to do layout or paint again in every frame.
:::

## Design and team
::: ask How do you make a page look better without being a designer?
In a fixed order: words, hierarchy, spacing, quiet greys, one accent colour, states. One change at a time, and compare.
:::
::: ask How do you check colour contrast?
In F12 on the colour, or with Lighthouse. 4.5 to 1 for text, 3 to 1 for large text and controls.
:::
::: ask How do you organise CSS in a team?
Tokens as variables, layers for the order, components that dress only themselves, one naming rule. Or Tailwind with a theme and components.
:::
::: ask Tailwind: for or against?
For: speed, consistency, no names, styles beside the markup. Against: long class lists, a learning phase. It doesn't replace understanding CSS.
:::
::: ask A designer sends 23 pixels here and 24 everywhere else. What do you do?
I take 24 and tell them briefly. Probably a slip, and the system counts for more than the single place.
:::

## Tasks at the whiteboard
Practise these with a clock, thinking aloud:

1. A navigation bar with a button on the right. *5 minutes*
2. A card with a picture, a badge on it, and a footer that stays at the bottom. *10 minutes*
3. A gallery without a media query. *5 minutes*
4. A tooltip that also works with the keyboard. *15 minutes*
5. "Holy grail": header, footer, two sidebars, content. *10 minutes*
6. Something is lying on top of something else, and shouldn't. Find out why. *5 minutes*

This is how thinking aloud sounds: "First I look at which direction the things stand in. In a row, and the content decides, so flex. The last one goes to the right, so an auto margin. What happens on a phone? It gets tight, so I'd let it wrap..."

::: class
A driving examiner doesn't only watch whether you arrive. He wants to see you look in the mirror. Thinking aloud is your look in the mirror.
:::

::: mistake
Learning answers by heart. After the second "And why?" it falls apart. Build something small for each question. What you've once had in your hands you don't have to remember.
:::

### A "stupid" question: may I ask them something too?
You must. "How do you decide what a good design is here?" "Who looks at accessibility?" "What was your last CSS problem?" Good people love such questions. And if nobody has an answer, you've learnt something as well.

## Check yourself
::: try Ask a friend for ten questions from this page, in any order. Record yourself, and listen to it.
It's unpleasant for two minutes. Then you'll hear where you say "um", and that's exactly the chapter you should read again.
:::

::: remember
Answer, reason, example. If something is missing, think aloud. You no longer know a hundred properties by heart. You can look at any interface and see how it's built.
:::
