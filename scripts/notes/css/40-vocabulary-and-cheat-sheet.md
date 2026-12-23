# Vocabulary and Cheat Sheet
part: Stage 7: Prove it
> All the words of a frontend developer in plain language, and the lines you copy into every project.
---
## Why words matter
A carpenter doesn't say "give me the thing for the thing". With the right word you can ask, search, and be taken seriously in a meeting. Read a few of them every day, and explain each one to somebody who isn't a developer. If they nod, you've got it.

## Layout
| Word | In plain language |
|---|---|
| Container | The box that keeps the content from getting too wide |
| Wrapper | A box only there to hold others together |
| Section | One topic of the page |
| Viewport | The part of the page you see right now |
| Hero | The first large area, with the most important sentence |
| Navbar, sidebar, footer | Menu on top, bar at the side, the end |
| Above the fold | What you see without scrolling |

## Grid
| Word | In plain language |
|---|---|
| Track | One whole row or column |
| Line | The edge between tracks. Three columns have four |
| Cell, area | One place, several places as one |
| Gap, gutter | The street between the houses |
| Span | How many places something takes |

## Flexbox
| Word | In plain language |
|---|---|
| Main axis | The direction the bench stands in |
| Cross axis | Across it |
| Grow, shrink, basis | Take more, give way, starting size |
| Wrap | Start a second bench |

## Positioning
| Word | In plain language |
|---|---|
| Static | A normal seat |
| Relative | Keeps the seat, raises the hand |
| Absolute | Sits at the corner of whoever raised a hand |
| Fixed | Glued to the window |
| Sticky | Walks along, then sticks |
| Containing block | The one you measure from |
| Stacking context | A folder. Papers can't leave it |

## Sizes and screens
| Word | In plain language |
|---|---|
| Intrinsic size | How big the content itself wants to be |
| Min-content, max-content | As narrow as the longest word, as wide as one line |
| Fluid | Flows with the screen |
| Breakpoint | The width at which something rearranges |
| Mobile-first | First what's needed, then what's nice |
| Adaptive | A few finished sizes |
| Container query | Asks the room, not the building |

## Type
| Word | In plain language |
|---|---|
| Leading | Line height |
| Tracking | Letter spacing of a text |
| Kerning | The gap between two particular letters |
| Weight | How bold |
| Line length, measure | Letters in a line, best 45 to 75 |
| Serif, sans-serif | With little feet, without |

## Design
| Word | In plain language |
|---|---|
| Hierarchy | What's seen first, second, third |
| Contrast | Clearly different |
| Alignment | Standing on an invisible line |
| Proximity | Near means together |
| Balance | It doesn't tip over |
| Whitespace | Room that says "this is worth something" |
| Rhythm | The same gaps, like a beat |
| Density | How much on how little |
| Focal point | The star of the scene |

## Colour
| Word | In plain language |
|---|---|
| Hue | Which colour |
| Saturation | How strong |
| Tint, shade, tone | Mixed with white, black, grey |
| Accent | The one colour for "do something here" |
| Surface | The ground of cards |
| Opacity, alpha | How see-through |

## Components, effects, quality
| Word | In plain language |
|---|---|
| Variant | Another kind: solid, quiet |
| State | Another moment: hover, off, busy |
| Token | A decision with a name |
| Primitive | A bare building block without looks |
| Composition | Building large things from small ones |
| Easing | How a movement starts and stops |
| Skeleton | The grey shape before the content |
| Affordance | It shows what you can do with it |
| Accessibility | Nobody is shut out |

## The first twenty lines of every project
```css
*, *::before, *::after { box-sizing: border-box; }
* { margin: 0; }
html { -webkit-text-size-adjust: none; text-size-adjust: none; }
body { min-height: 100dvh; line-height: 1.6; font-family: system-ui, sans-serif; }
img, picture, video, svg { display: block; max-width: 100%; height: auto; }
button, input, select, textarea { font: inherit; }
h1, h2, h3 { line-height: 1.15; text-wrap: balance; }
p { text-wrap: pretty; overflow-wrap: break-word; }
:focus-visible { outline: 3px solid currentColor; outline-offset: 3px; }
[id] { scroll-margin-top: 5rem; }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

Don't copy it blindly. You can explain every line by now. Try it!

## Lines you'll need every week
| I want | I write |
|---|---|
| Exactly in the middle | `display: grid; place-items: center` |
| Page with side margins | `width: min(100% - 32px, 1100px); margin-inline: auto` |
| Cards without breakpoints | `grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr))` |
| Footer at the bottom | `body` as a flex column, `main` with `flex: 1` |
| Last one to the right | `margin-inline-start: auto` |
| Text that's pleasant to read | `max-width: 65ch; line-height: 1.6` |
| Flowing headline | `font-size: clamp(2rem, 1.4rem + 3vw, 3.5rem)` |
| Card picture | `width: 100%; aspect-ratio: 16 / 9; object-fit: cover` |
| Three dots | `overflow: hidden; text-overflow: ellipsis; white-space: nowrap` |
| Dots after three lines | `display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden` |
| Whole card clickable | link `::after` with `position: absolute; inset: 0` |
| Folder for z-index | `isolation: isolate` |

## The five famous questions
You should be able to answer these at three in the morning:

::: ask Why does width: 100% sometimes overflow?
Padding and border are added to it. `box-sizing: border-box`, or leave `width` out.
:::
::: ask Why does margin: auto centre something?
The room left over is shared between both sides. For that, the box must be narrower than its parent.
:::
::: ask Why does z-index: 9999 sometimes not work?
The element lies in a stacking context that itself lies lower. Lift the folder, not the paper.
:::
::: ask Why do two rules fight, and who wins?
Both hit the same element with the same property. `!important`, layer, specificity, order: in this sequence.
:::
::: ask What is the difference between display: none and visibility: hidden?
With `none`, the place is closed up. With `hidden`, it stays empty.
:::

::: remember
Whoever has the word has the thing. Print this page, and cross out what you can already explain.
:::
