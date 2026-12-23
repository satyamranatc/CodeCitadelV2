# Five Projects
part: Stage 7: Prove it
> From a profile card to a premium landing page: what to build, what to watch, and when it's done.
---
## You learn swimming in the water
You can read three books about swimming. Then you jump in, and all you know is: it's wet. After five projects you've swallowed water, and you can swim.

One rule: **build it first in plain CSS, then once more with Tailwind.** And with each one, write down the three questions from the last chapter before you start.

## Project 1: the profile card
*Beginner. One evening. Box model, type, colour, spacing.*

```live
<article><img src="/design/face-2.svg" alt="Meera Nair" width="72" height="72"><h3>Meera Nair</h3><p>Teaches React in the evening, and climbs hills on Sunday.</p><dl><div><dt>Students</dt><dd>124</dd></div><div><dt>Batches</dt><dd>9</dd></div></dl><button>Write to Meera</button></article>
%%
body { background: #f3f7f7; }
article { max-width: 300px; margin: 8px auto; background: white; border-radius: 20px; padding: 28px; border: 1px solid #e1e9e9; }
img { border-radius: 50%; display: block; }
h3, p, dl, dd { margin: 0; }
h3 { margin-top: 16px; font-size: 1.375rem; letter-spacing: -0.01em; }
p { color: #51646a; margin-top: 4px; }
dl { display: flex; gap: 28px; margin: 20px 0; }
div { display: flex; flex-direction: column-reverse; }
dt { font-size: 0.875rem; color: #5b6b6b; } dd { font-size: 1.25rem; font-weight: 700; }
button { font: inherit; font-weight: 600; width: 100%; min-height: 46px; border: 0; border-radius: 12px; background: #006d6d; color: white; }
```

Now make *yours*, and make it different: another order, another mood. It's done when:

- it survives a name with 40 letters, and one with three
- it looks good at 280 and at 600 pixels
- the button has all its states
- somebody understands in two seconds who this is

## Project 2: the navigation bar
*Beginner. Two evenings. Flexbox, position, breakpoints.*

Logo, five links, one button. On a phone, a menu that opens.

- It stays at the top when scrolling, and an anchor doesn't hide under it: `scroll-margin-top`.
- The current page is marked, with more than colour.
- It works with the keyboard only. Escape closes the menu.
- Nothing jumps when it opens.

*For the brave:* it gets a fine line below as soon as somebody scrolls. That works without JavaScript, with a scroll-driven animation.

## Project 3: a shop's product list
*Intermediate. One weekend. Grid, cards, images.*

Twenty things you'd find in a shop in your street, with real names and prices.

- `repeat(auto-fill, minmax(...))`, no breakpoints for the cards.
- Pictures of different shapes, and all cards equally high.
- One product has no picture. One is sold out. One has a price before and after. **Design these three.**
- Filters: beside the list on the laptop, behind a button on the phone.
- An empty result: "Nothing under ₹100. Show everything?"

::: class
A student once built this shop, and it looked wonderful. Then I typed "Handmade Traditional Bronze Diya, Large, Set of Twelve" as a product name. The whole page fell apart. Good that it was me and not a customer.
:::

## Project 4: the admin dashboard
*Intermediate. Two weekends. Sidebar, grid, tables, a small design system.*

For the office of an institute: fees, students, batches.

- Tokens first. Everything comes from them.
- Four numbers on top. Before you add a fifth: *which decision does somebody make with it?*
- A table with 50 rows: head stays, numbers on the right and in `tabular-nums`, status as a badge.
- Phone: sidebar at the bottom, the table scrolls.
- Dark mode, only through the variables.
- Loading, empty and error for every block.

This is where density counts. Somebody sits in front of it for eight hours. Small gaps, calm colours, nothing that moves by itself.

## Project 5: the premium landing page
*Advanced. Three weekends. Everything, and above all taste.*

For something that really exists: a friend's shop, a teacher, your own project.

1. Write the texts first. All of them. In a document without any design.
2. Gather five pages you admire. For each one, *one* sentence: what do I want to learn from it?
3. Build it in black and white until it works.
4. One colour. Real pictures.
5. Motion at no more than three places, each with a reason.
6. Test it with three people who don't know you well enough to be polite.

It's done when you can't take anything away any more.

## How you rate yourself
Two points for each question. Be strict:

| | 0 | 1 | 2 |
|---|---|---|---|
| **First look** | I search | I find it | It jumps out at me |
| **Groups** | A heap | Boxes help | The room alone shows it |
| **Consistency** | Every gap different | Nearly the same | From one scale |
| **Phone** | Broken | It works | It feels made for it |
| **States** | Only normal | Hover too | Empty, loading, error, focus |
| **Specific** | Could be anyone | A bit of us | Only we could be this |

9 of 12 is good enough to show to people. And then you improve it with what they say.

::: mistake
Building all five at once, half of each. One finished small project says more about you than five begun large ones. *Finished* means: online, with a link, and somebody has used it.
:::

### A "stupid" question: which one do I put in my portfolio?
Two or three. With each, three sentences: what was the problem, what did I decide, and what would I do differently today? The third sentence is the one that gets you the interview.

## Check yourself
::: ask In which order do you build a landing page?
Words, black and white, one colour with real pictures, motion, then tests with people.
:::
::: ask Which three products must every shop design plan for?
One without a picture, one sold out, one with a very long name.
:::
::: ask What does "finished" mean?
Online, with a link, and somebody else has used it.
:::
::: try Take a calendar and write down five dates: when will each project be finished?
Tell one person about it. Dates that nobody knows aren't dates.
:::

::: remember
Jump into the water. One after the other, each one finished. And design for the long name.
:::
