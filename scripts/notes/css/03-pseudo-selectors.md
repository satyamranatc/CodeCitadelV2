# Pseudo Selectors
part: Stage 1: Foundations
> States like hover and focus, the third child, everything except this one, and a parent that knows its children.
---
Press the button of a lift. If it doesn't light up, you press again. And again. The lift was already coming, but it didn't *tell* you. On the web, people press ten times too, and then they've ordered ten pizzas. This chapter is about things that answer.

## A class you never wrote
A *pseudo-class* begins with one colon. The browser puts it on and takes it off by itself:

```live
<button>Join the class</button>
%%
button { font: inherit; padding: 12px 20px; border: 0; border-radius: 10px; background: #008080; color: white; cursor: pointer; }
button:hover { background: #006666; }
button:active { translate: 0 1px; }
button:focus-visible { outline: 3px solid #f2b705; outline-offset: 3px; }
```

| State | When |
|---|---|
| `:hover` | The mouse is over it. A finger has no hover |
| `:active` | It's being pressed right now |
| `:focus` | It has the focus, by mouse or keyboard |
| `:focus-visible` | It has the focus *and* a ring makes sense, usually the keyboard |
| `:focus-within` | Something inside it has the focus |
| `:disabled`, `:checked` | Fields that are off, boxes that are ticked |

::: class
A button without states is a doorbell without a sound. You press, and stand there: did it ring? Every state is a small answer to the person outside.
:::

If you style links, keep this order: `:link`, `:visited`, `:hover`, `:active`. Otherwise one covers the other.

## The third one, and every second one
```live
<ul>
  <li>Asha</li><li>Ravi</li><li>Meera</li><li>Kabir</li><li>Zoya</li>
</ul>
%%
ul { list-style: none; padding: 0; margin: 0; max-width: 260px; }
li { padding: 8px 12px; }
li:nth-child(odd) { background: #eef5f5; }
li:first-child { font-weight: 700; }
li:last-child { color: #9a3412; }
```

| Written | Which ones |
|---|---|
| `:nth-child(3)` | The third |
| `:nth-child(odd)` | 1, 3, 5... |
| `:nth-child(3n)` | 3, 6, 9... |
| `:nth-child(-n + 3)` | The first three |
| `:nth-last-child(1)` | The last, counted from the end |
| `:nth-of-type(2)` | The second *of its kind* |

`p:nth-child(2)` means: a `p` that is the second child. If the second child is an `h2`, nothing is hit. In that case you wanted `:nth-of-type`.

## Not, is and where
```live
<nav><a>Home</a><a class="now">Courses</a><a>Fees</a></nav>
%%
a { padding: 8px 14px; }
a:not(.now) { color: #5b6b73; }
a:is(.now, .new) { background: #006666; color: white; border-radius: 99px; }
```

- `:not(x)` is everything except x. `li:not(:last-child)` puts a line under all but the last one.
- `:is(a, b)` is one of these. It saves you long lists: `:is(h1, h2, h3) a`.
- `:where(a, b)` does the same but counts nothing in the fight of the next chapter. Good for default styles.

## :has() looks down
For 25 years, CSS could only look from the parent to the child. Now it also works the other way round:

```live
<label class="plan"><input type="radio" name="p" checked> Monthly, ₹1,500</label>
<label class="plan"><input type="radio" name="p"> Full course, ₹15,000</label>
%%
.plan { display: block; padding: 14px 16px; border: 2px solid #d5dde0; border-radius: 12px; margin-bottom: 8px; cursor: pointer; }
.plan:has(input:checked) { border-color: #008080; background: #eef6f6; }
```

Choose the other plan. The *box around it* changes because of what's inside. That used to need JavaScript.

| Written | Read it as |
|---|---|
| `.card:has(img)` | A card with a picture |
| `form:has(:user-invalid)` | A form with a mistake in it |
| `h2:has(+ p)` | A heading right before a paragraph |

::: mistake
Hiding something important behind `:hover`. On a phone nobody hovers. What people need must be visible, and hover may only make it nicer.
:::

### A "stupid" question: how do I look at a hover style when it disappears as soon as I move the mouse to the tools?
In F12 under *Styles* there's a small `:hov`. Tick `:hover` there, and the element stays in that state. You'll wish somebody had told you earlier.

## Check yourself
::: ask What is the difference between :focus and :focus-visible?
`:focus` is always true when the element has the focus, also after a click. `:focus-visible` only when the browser thinks a ring helps, mostly with the keyboard.
:::
::: ask How do you draw a line under every row but the last?
`tr:not(:last-child)` with `border-bottom`.
:::
::: ask What does :nth-child(-n + 3) choose?
The first three children.
:::
::: ask Interview: what can :has() do that nothing else could?
Choose an element by what's inside it or behind it. So a parent can react to its children, without JavaScript.
:::
::: try Make a table where every second row is tinted, and the row under the mouse is stronger.
`tbody tr:nth-child(even)` and `tbody tr:hover`. The hover rule must come second.
:::

::: remember
Every button needs hover, focus and active. `:not` leaves out, `:is` collects, `:has` looks inside.
:::
