# Pages for Everyone
part: A page that works for all
> Keyboard, screen reader, contrast: a page that nobody is shut out of, and how you test it.
---
Switch off your screen for one minute, and try to send a message. No pictures, no positions, no colours, only a voice that reads something to you. Uncomfortable? For many people that's every day, and with *well-built* pages it works wonderfully. Whether yours is one of them, you decide. Koi bhi bahar na reh jaaye.

## Who are we talking about?
About one person in six in the world lives with a disability. And then there are all the others: a broken arm, a phone in bright sun, a baby on one arm, a noisy train, eyes that are sixty years old.

::: class
The ramp in front of a shop was built for wheelchairs. Now watch who uses it: parents with prams, people with suitcases, the man with the gas cylinder. It's the same with websites.
:::

It's called **accessibility**, or *a11y*: an a, eleven letters, a y. In many countries it's the law for public and larger private websites.

## 80 percent is good HTML
You've learnt most of it already:

- Real headings, in the right order
- `button` for buttons, `a` for links
- `label` at every field
- `alt` at every picture
- `lang` on `html`, a clear `title`
- `main`, `nav`, `header`

## The keyboard test
Put your mouse away. Press Tab, and again:

| Key | Should do |
|---|---|
| Tab, Shift and Tab | To the next and the previous one |
| Enter | Follow a link, press a button |
| Space | Press a button, tick a box |
| Arrows | Between radio buttons |
| Escape | Close a window |

Can you reach everything? Do you always *see* where you are? Do you get out again?

```live
<div class="fake" onclick="">Fake button</div>
<button>Real button</button>
%%
.fake, button { display: inline-block; font: inherit; padding: 10px 16px; margin: 4px; border: 1px solid #9fb0b6; border-radius: 8px; background: white; color: inherit; cursor: pointer; }
button:focus-visible { outline: 3px solid #006666; outline-offset: 2px; }
```

They look like twins. Click into the box and press Tab: only the right one is reached.

::: mistake
`outline: none` because the ring "isn't pretty". For somebody without a mouse, that's like switching off the mouse pointer. Make your own ring with `:focus-visible`: it shows for the keyboard and usually not for a mouse click.
:::

## tabindex
| Value | Meaning |
|---|---|
| `0` | Can be reached, in the natural order |
| `-1` | Only JavaScript can put the focus here |
| `1` and more | Jumps the queue. Don't. It destroys the order of the whole page |

## ARIA: words for what HTML can't say
ARIA is a set of attributes that tell assistive technology what something is and in which state. The first rule of ARIA is: **don't use ARIA if an HTML element can do it.** It changes only what is *said*, not what is *done*. `role="button"` on a `div` brings no keyboard.

These are the ones you'll really need:

| Attribute | For |
|---|---|
| `aria-label="Close"` | A button with only an icon |
| `aria-labelledby="id"` | The name stands somewhere else on the page |
| `aria-describedby="id"` | A hint or an error message |
| `aria-expanded="false"` | Is the menu open? |
| `aria-current="page"` | This is the page you're on |
| `aria-hidden="true"` | Decoration, please skip it |
| `role="status"` | Read this out when it changes: "Saved" |

```live
<button aria-label="Close">
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" stroke="currentColor" stroke-width="2"/></svg>
</button>
%%
button { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; border: 1px solid #9fb0b6; background: white; }
```

## Text only for the ears
Sometimes the eye sees what's meant, and the ear doesn't. This class hides words from the eye only:

```live
<a href="#r">Read more<span class="only-heard"> about the Python course</span></a>
%%
.only-heard {
  position: absolute; width: 1px; height: 1px; margin: -1px;
  overflow: hidden; clip-path: inset(50%); white-space: nowrap;
}
```

`display: none` wouldn't work here: it hides the words from the ears too.

## Contrast and size
- Normal text needs a contrast of at least **4.5 to 1** with its background. Large text and icons need 3 to 1.
- Never say something with colour alone. "The red fields" helps nobody who can't see red. In an average class of 25 boys, that's about two of them.
- Things you tap should be about 44 pixels high.
- Zoom to 200 percent. Is everything still there?

## Test it in ten minutes
1. Keyboard only, through the whole page.
2. Zoom to 200 percent.
3. In Chrome: F12, *Lighthouse*, *Accessibility*. It finds perhaps a third of all problems, but it finds those at once.
4. Listen to it once. On a Mac: Cmd and F5 for VoiceOver. On Windows: NVDA, free. On Android: TalkBack.

The last one changes how you build pages. Close your eyes and try to fill in your own form.

### A "stupid" question: nobody who uses my site is blind. Do I still need this?
How would you know? They came, couldn't get in, and left without writing to you. And you've just helped the man with the broken arm, the woman in the sun, and Google as well.

## Check yourself
::: ask What is wrong with <div role="button">Save</div>?
It's called a button, but it can't be reached with Tab and doesn't react to Enter. Take `button`.
:::
::: ask When do you need aria-label?
When there are no visible words, for example on a button with only an icon.
:::
::: ask A score of 100 in Lighthouse. Is the page accessible?
Not for sure. It can't judge whether an alt text makes sense or whether the order is logical. You have to try it yourself.
:::
::: ask Interview: what are the WCAG principles?
A page should be *perceivable*, *operable*, *understandable* and *robust*. Most projects aim for level AA.
:::
::: try Order something on a shopping site with the keyboard only, and stop before paying.
Write down where you got stuck. Then do the same on your own page.
:::

::: remember
Good HTML is most of it. Put the mouse away for five minutes. And never remove the focus ring without a new one.
:::
