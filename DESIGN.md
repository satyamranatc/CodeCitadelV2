# How CodeCitadel looks and talks

One rule behind all of it: **a calm, white classroom with one friendly face in it.** The page does the work. The character says hello.

## The balance
- One character at the top of a page (`PageHeader art={<RoadArt …>}`), and one in an empty space (`Empty`). Never a crowd, and never beside marks, warnings or money. Aethria is the one who walks about, and there is only ever one of her: while she is out, her seat on Home (`AethriaDesk`) is empty.
- Characters come only from `RoadArt` and `Buddy`. Both look at the pointer by themselves (`eyes.tsx`). To make a new drawing do the same, give its `svg` the class `looks` and its face the class `face`.
- Exams stay plain. While the clock runs, nothing moves but small answers to what the student does.

## Pieces to use, never to redraw
| Need | Use |
| --- | --- |
| Page title | `PageHeader` with `art` and one short `lead` |
| A box | `Panel`: white, one thin line, `rounded-2xl`, no shadow |
| A list | `List` and `Row` |
| Choosing between views | `Choices` for filters, underlined tabs only for the parts of one place (a class, the community) |
| Progress | `Ring` for one number, `Meter` in a row |
| A label | `Badge`, five tones |
| Nothing here | `Empty`, and say what fills it |
| Buttons | one `primary` on a screen. In a list, `quiet` |

## Colour, type, shape
- Only the names in `globals.css` (`brand`, `muted`, `line`, `gold`, `warn`, `danger`). No raw colours and no gradients. A person's role may have its own soft tint.
- Text is `text-sm` or larger. Labels are written like sentences, never in capitals.
- Things you press are at least 44 px tall on a phone.
- Shadows only for what floats: menus, dialogs, tooltips.

## Motion
- It shows what changed: something came, went, moved or was earned. Only the characters may move for the joy of it, and briefly.
- Bars, rings and their numbers fill when they are first seen: `grow-x`, `grow-y`, `ring-fill`. `PageMotion` holds back what is further down.
- What floats leaves the way it came, a little faster: `sheet` for the box, `veil` for the dark behind it. Wrap the words in `Still`, so they don't change while it leaves.
- Every character has one trick that suits its page: the rocket lifts off, the dice roll, the robot waves. It plays once when the page is first opened, and when someone points at it or taps it. A new drawing names its moving parts in `roadmap-art.tsx` and gets its trick in `tricks.css`. A part that is only seen during the trick has `opacity="0"` in the drawing.
- What a person just did gets a small answer: `Sparks` round a heart or a full score, `stamp` for a tick, `ribbon` for a save, `plane` for a sent message. Only at the moment it happens, never when the page is opened again.
- An exam has its moments before the clock starts and after it is handed in, never in between. They take no time from the student: the paper unfolds before the questions are asked for, and the block lands while the result is being fetched. Coming back to an exam that is running shows none of it.
- While the clock runs there is only a tick drawn on the chosen answer, a square that fills up, and one soft beat of the clock at five minutes and at one.
- No character plays by itself on a page with marks, and a failed test gets no show. Blossom falls for a pass, once, right after handing in.
- A block earned for the citadel falls once, in gold. Keep gold landings for things a student really earned.
- Everything also works with less motion turned on, and on paper.

## Words
- Simple English that a class 8 student understands. Short sentences, no dashes as pauses, no symbols standing in for words.
- Say what happens: "Turn in", not "Submit submission".
- A joke is welcome where nothing is at stake: waiting, empty, locked. Never next to a mistake or a mark.
