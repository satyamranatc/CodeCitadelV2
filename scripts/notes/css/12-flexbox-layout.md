# Flexbox
part: Stage 2: Layout engineering
> Put things in a row, share the room between them, and build seven layouts you meet every day.
---
## Five friends on a bench
Five friends sit on a long bench. Should they sit together on the left? Spread out? One at each end? When a fat one comes, who moves up? If a sixth comes, do they start a second bench?

These are *all* the questions flexbox asks. The CSS names are only their spelling.

```live
<div class="bench"><i>1</i><i>2</i><i>3</i></div>
%%
.bench { display: flex; gap: 12px; background: #e3f1f1; padding: 12px; border-radius: 12px; }
i { background: #008080; color: white; padding: 14px 20px; border-radius: 8px; font-style: normal; }
```

One word on the bench, not on the friends. The parent is the **flex container**, its direct children are the **flex items**.

## Two axes, and everything follows
Before any property: think of the direction.

@art compare
{"left":{"title":"flex-direction: row","sub":"The bench stands crosswise","points":["Main axis: left to right","Cross axis: top to bottom"]},"right":{"title":"flex-direction: column","sub":"The bench stands upright","points":["Main axis: top to bottom","Cross axis: left to right"]}}
Turn the bench, and both axes turn with it.
@end

- `justify-content` works along the **main** axis.
- `align-items` works along the **cross** axis.

Most people learn "justify is horizontal". That's true until the first `column`, and then nothing makes sense any more. Learn the axis, not the direction.

## justify-content: how do they spread?
```live
<p>flex-start</p><div style="justify-content: flex-start"><i></i><i></i><i></i></div>
<p>center</p><div style="justify-content: center"><i></i><i></i><i></i></div>
<p>flex-end</p><div style="justify-content: flex-end"><i></i><i></i><i></i></div>
<p>space-between</p><div style="justify-content: space-between"><i></i><i></i><i></i></div>
<p>space-evenly</p><div style="justify-content: space-evenly"><i></i><i></i><i></i></div>
%%
div { display: flex; background: #e3f1f1; padding: 6px; border-radius: 8px; }
i { width: 40px; height: 28px; background: #008080; border-radius: 6px; }
p { margin: 10px 0 2px; font-size: 0.85rem; }
```

It only does something when there's room left over. If the bench is full, nobody can spread.

## align-items: how do they stand?
```live
<p>stretch, the default</p><div style="align-items: stretch"><i>A</i><i class="big">B</i><i>C</i></div>
<p>center</p><div style="align-items: center"><i>A</i><i class="big">B</i><i>C</i></div>
<p>baseline: the letters stand on one line</p><div style="align-items: baseline"><i>A</i><i class="big">B</i><i>C</i></div>
%%
div { display: flex; gap: 8px; background: #e3f1f1; padding: 8px; border-radius: 8px; }
i { background: #008080; color: white; padding: 4px 14px; border-radius: 6px; font-style: normal; }
.big { font-size: 2rem; }
p { margin: 10px 0 2px; font-size: 0.85rem; }
```

`align-self` on a single friend is an exception only for that one.

And now the question that made people cry for fifteen years. How do you put something exactly in the middle?

```live
<div class="room"><b>In the middle</b></div>
%%
.room { display: flex; justify-content: center; align-items: center; height: 130px; background: #e3f1f1; border-radius: 12px; }
```

## Who gets the room that's left?
You have ₹300 left after dinner, and three friends. That's what `flex-grow` is about: not the size, but the **share of what's left over**.

```live
<div><i>0</i><i class="g">grow 1</i><i>0</i></div>
<div><i class="g">1</i><i class="g2">grow 2</i></div>
%%
div { display: flex; gap: 8px; margin-bottom: 10px; }
i { background: #008080; color: white; padding: 12px; border-radius: 8px; font-style: normal; }
.g { flex-grow: 1; background: #b45309; }
.g2 { flex-grow: 2; background: #7c2d12; }
```

| Property | The question | Default |
|---|---|---|
| `flex-basis` | How big would you like to be? | `auto`, like the content |
| `flex-grow` | How much of the rest do you take? | `0`, nothing |
| `flex-shrink` | Do you give way when it's tight? | `1`, yes |

Almost always one of these three is enough:

| Written | Means | For |
|---|---|---|
| `flex: 1` | Start at zero, share everything equally | Equal columns, "take the rest" |
| `flex: none` | Stay exactly as you are | Icons, avatars, buttons |
| `flex: 1 1 240px` | Like to be 240, may grow and shrink | Cards that wrap |

::: mistake
A round avatar becomes an egg when the name beside it is long. It gave way, because `flex-shrink` is 1. Write `flex: none` on it.
:::

The other way round: a long word pushes the row out of its box. An item doesn't become smaller than its content by itself. `min-width: 0` on it gives permission.

## A second bench
```live
<div><i>HTML</i><i>CSS</i><i>JavaScript</i><i>React</i><i>Python</i><i>Java</i><i>SQL</i><i>Git</i></div>
%%
div { display: flex; flex-wrap: wrap; gap: 8px; }
i { background: #e3f1f1; color: #006666; padding: 6px 14px; border-radius: 99px; font-style: normal; font-weight: 600; }
```

`flex-wrap: wrap` and a `gap`: that's how every row of tags is made. If there are several benches, `align-content` spreads *them* across the cross axis.

`order` changes only what the eye sees. Tab and screen readers still go by the HTML. So better change the HTML.

## Seven layouts you'll need this week
### 1. The navigation bar
```live
<nav><b>Prime</b><a>Courses</a><a>Fees</a><button>Log in</button></nav>
%%
nav { display: flex; align-items: center; gap: 16px; padding: 10px 14px; border: 1px solid #dfe7e8; border-radius: 12px; }
button { margin-left: auto; font: inherit; border: 0; background: #006666; color: white; padding: 8px 14px; border-radius: 8px; }
```

The trick is `margin-left: auto`. It eats all the room, and pushes the button to the wall. For a dashboard header: exactly the same.

### 2. The profile card
```live
<div class="me"><img src="/design/face-2.svg" alt="" width="52" height="52"><div><b>Meera Nair</b><p>Learning React, evening batch, and always early</p></div></div>
%%
.me { display: flex; gap: 14px; align-items: center; max-width: 320px; padding: 14px; border: 1px solid #dfe7e8; border-radius: 14px; }
img { flex: none; border-radius: 50%; }
div div { min-width: 0; }
p { margin: 2px 0 0; color: #5b6b73; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
```

Look at the three dots at the end. They only work because of `min-width: 0`.

### 3. A page whose footer stays at the bottom
```live
<div class="page"><header>Header</header><main>Little content</main><footer>Footer</footer></div>
%%
.page { display: flex; flex-direction: column; min-height: 220px; }
main { flex: 1; padding: 12px; }
header, footer { background: #006666; color: white; padding: 10px 12px; }
```

On a real page write `min-height: 100dvh`. `main` takes all the rest.

### 4. Sidebar and content
```live
<div class="app"><aside>Menu</aside><main>The content takes what the menu leaves.</main></div>
%%
.app { display: flex; gap: 12px; flex-wrap: wrap; }
aside { flex: 1 1 110px; background: #006666; color: white; padding: 14px; border-radius: 10px; }
main { flex: 999 1 200px; background: #e3f1f1; padding: 14px; border-radius: 10px; }
```

No media query, and yet it goes one below the other when it gets tight. The 999 says: the rest is nearly all mine.

The login form is the room with the middle, from above. A product card lying down is number 2 with a larger picture. A footer is number 1 with `flex-wrap`. Dekha? Seven layouts, three ideas.

## Check yourself
::: ask flex-direction: column. You want everything centred from left to right. Which property?
`align-items: center`. The cross axis now runs from left to right.
:::
::: ask What does flex: 1 on three children do?
All three become equally wide, whatever is inside, as long as the content fits.
:::
::: ask How do you push only the last item to the right?
`margin-left: auto` on it.
:::
::: ask Interview: explain grow, shrink and basis.
`basis` is the size I start from. If room is left over, it's shared by `grow`. If there's too little, everybody gives something according to `shrink` and size.
:::
::: try Rebuild the top bar of YouTube on paper first: which boxes, which axis, who grows?
Three groups with `space-between`, the search field in the middle with `flex: 1` and a `max-width`. Then build it.
:::

::: remember
First ask for the axis. Main is `justify`, cross is `align`. `flex: 1` takes the rest, `flex: none` stays, `margin-left: auto` pushes away.
:::
