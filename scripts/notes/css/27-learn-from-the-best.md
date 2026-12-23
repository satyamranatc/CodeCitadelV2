# Learn from the Best
part: Stage 4: Design taste
> How to read Stripe, Linear, Vercel and Apple like a book, rebuild a screen by eye, and avoid the look of everybody.
---
## How musicians learn
Nobody learns the sitar by inventing a raga on the first day. You listen to a master, play the same eight notes, compare, and do it again. After some years, people hear *you* in it.

Designers copy too. Not to publish it, that would be stealing. But to feel in the fingers *why* it's 24 and not 20.

## Looking is a skill: the seven questions
Open a page you admire. Most people say "wow" and scroll on. Take ten minutes instead, and answer in writing:

| | Question | How you find out |
|---|---|---|
| 1 | What do I see first, second, third? | Squint |
| 2 | How many fonts, sizes, weights? | F12, *Computed* |
| 3 | How long are the lines, how high? | Count the letters of one line |
| 4 | What distances occur again and again? | F12, the box drawing |
| 5 | How many colours, and where is the strong one? | Count them |
| 6 | Where are the invisible lines? | Put a ruler on the screen |
| 7 | What did they *leave out*? | The hardest one |

The seventh is the one that makes you grow.

## Four teachers
Go there yourself and check whether I'm right. Pages change, and your own eye counts more than my list.

| Look at | Watch especially |
|---|---|
| **Apple** | One product, one sentence, a lot of air. How much courage it takes to show so little |
| **Stripe** | A difficult subject, explained calmly. How text, code and pictures share the page |
| **Linear** | A tool for people who use it all day. Small sizes, fine lines, very exact alignment |
| **Vercel** | Almost only black, white and grey. How much works without colour |

Four different voices. But they have a lot in common: few sizes, few colours, one spacing scale, one clear action, and nothing that's there "because there was room".

And don't look only at websites. A good railway map. An old book. The board of a temple. A spice shop where every jar has the same label. Taste grows from what you feed it.

## Rebuild a screen: the method
Choose *one* section, not a whole page. A hero, a card, a table.

@art flow
{"items":[["1. Look, don't touch","Answer the seven questions on paper"],["2. Draw the boxes","Only rectangles. Write G for grid, F for flex, P for position"],["3. Write the HTML","No CSS. Does it make sense when read aloud?"],["4. Guess the numbers","Font size, gaps, colours. Guess first!"],["5. Build","From outside to inside"],["6. Lay them on top of each other","Your screenshot half see-through over the original"],["7. Write down where you were wrong","Too tight? Too dark? Too bold?"]]}
Step 7 is the lesson. After ten rebuilds you know *your* mistakes.
@end

You'll make the same mistakes as nearly everybody:

- gaps too small
- greys too dark, borders too strong
- headlines not large enough, text too bold
- too many different sizes

Knowing that is already half of the cure. In [Design Practice](/design) you can train this right here: a finished page on one side, your copy on the other, and it measures how close you are.

Build it in plain CSS first. Later, once more with Tailwind. The second time goes three times as fast, and you'll see *what* Tailwind saves you: typing, not thinking.

## From Figma to code
A designer sends you a file. Before you write a line:

1. **Look for the system**, not for the numbers. Which sizes, colours and gaps repeat? They become your variables.
2. **Ask what isn't drawn**: phone? Empty? A name with 40 letters? Hover? An error?
3. **Auto layout** in Figma is flexbox: direction, gap, padding. *Hug* is `fit-content`, *Fill* is `flex: 1`, *Fixed* is a width.
4. **Don't copy the coordinates.** `left: 237px` is where it happened to stand, not why.

If the file says 23 here and 24 everywhere else, it was a slip. Take 24, and tell them. That's what makes you a partner and not a printer.

## The look of everybody
There's a page you've seen a thousand times. You can recognise it from across the room:

- a purple gradient with a headline that says "Supercharge your workflow"
- a small pill above it: "New: version 2.0"
- three cards with a round icon, two words and two lines
- every corner equally round, every box with the same shadow
- glowing blobs in the background
- a sparkle on every button

None of it is wrong. It's only that nobody *decided* it. It comes from templates, and since AI tools build pages, it comes even faster. Page, person and product could be exchanged, and nobody would notice.

What helps against it isn't "more creative". It's **more specific**:

| Everybody | Somebody |
|---|---|
| "Learn the skills of the future" | "In week 3 you build the bill of a chai shop" |
| Laughing people from a stock photo | *Your* classroom, Tuesday, slightly crooked |
| Icon of a rocket | A real screenshot of what comes out |
| Three cards, because three look good | Two, because there are two things to say |

AI can build a page for you in a minute. It can't tell you whether it's good. That's *your* job now, and that's why this stage is the most important one in the whole course.

::: mistake
Copying the surface without the reason. "Apple has huge pictures, so I take huge pictures too." Apple has a telephone that was photographed for three weeks. You have a photo from WhatsApp. Then a good sentence in large letters is the better choice.
:::

## Your gym plan
| How often | What | How long |
|---|---|---|
| Every day | One screenshot with three reasons why it works, or doesn't | 2 minutes |
| Every week | Rebuild one section | 1 hour |
| Every month | Take something old of yours and improve it | An evening |

Keep a folder with the screenshots. Names like `why-this-table-is-calm.png`. In a year it's the best book on design you own, because it's in your own words.

### A "stupid" question: is copying allowed?
For practising: yes, at home. Publishing it as your own: no. Taking the *idea* and using it for your content: that's how all of design works. Logos, pictures and texts always belong to somebody.

## Check yourself
::: ask Which of the seven questions is the most important, and why?
"What did they leave out?" It shows the decisions. What's there can be copied, what's missing has to be understood.
:::
::: ask What do Hug, Fill and Fixed in Figma mean in CSS?
`fit-content`, `flex: 1` and a fixed width.
:::
::: ask How do you get away from the generic look?
Be more specific: real pictures, true sentences, as many cards as there are things to say.
:::
::: ask Interview: how do you turn a Figma design into code?
First I look for the system: sizes, colours, gaps. They become tokens. Then I draw the boxes as grid and flex, write semantic HTML, build for the phone first, and ask about the states that aren't drawn.
:::
::: try Choose one section of one of the four pages. Do all seven steps, also the seventh. Write three sentences: where was I wrong, and which way?
Do it again next week with another one. If the same three sentences come out, you've found your next exercise.
:::

::: remember
Look with a pencil. Copy to understand, not to publish. And be specific, then nobody else can look like you.
:::
