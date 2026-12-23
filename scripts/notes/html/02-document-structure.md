# The Skeleton of a Page
part: Your first page
> Doctype, head and body: the lines on top of every page, and what goes wrong without them.
---
You visit an office for the first time. Before you meet anybody, somebody at the gate asks: name, from where, which language? Dull questions, but without them nobody knows how to talk to you. Every web page has such a gate too. It's a few lines long, visitors never see it, and beginners skip it. Phir problem aati hai.

## Every page starts the same way
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Asha's Sweets, Indore</title>
  <link rel="stylesheet" href="style.css">
  <script src="app.js" defer></script>
</head>
<body>
  <h1>Fresh jalebi, every morning</h1>
</body>
</html>
```

::: class
Think of a parcel. The label outside says who it's for, what's inside and how to handle it. That's the `head`: nobody unpacks the label, but without it the parcel gets lost. What you unpack is the `body`.
:::

## Line by line
| Line | What it does | Without it |
|---|---|---|
| `<!DOCTYPE html>` | Says: this is a modern page | The browser copies the mistakes of 1998, called *quirks mode* |
| `lang="en"` | Names the language | A screen reader reads English with a wrong accent, and translation guesses |
| `charset="utf-8"` | Allows every letter in the world | `हिन्दी` and `₹` can turn into rubbish |
| `viewport` | Use the real width of the phone | The phone shows a tiny desktop page |
| `title` | Name in the tab, in Google and in bookmarks | The tab shows the file name |

::: mistake
No `viewport` line. On your laptop everything is fine. On a phone the page is as small as a stamp, and your `@media` rules do nothing. If a page isn't responsive although your CSS is right, look here first.
:::

## Bringing in CSS and JavaScript
CSS comes with `link`, in the head, so the page is dressed before anyone sees it:

```html
<link rel="stylesheet" href="style.css">
```

JavaScript comes with `script`. A plain script in the head makes the browser *stop reading* until it has run. These two words fix that:

| Written as | When it runs | Take it for |
|---|---|---|
| `<script src="a.js">` | At once, the page waits | Almost never |
| `<script src="a.js" defer>` | After the whole page is read, in order | Your own code |
| `<script src="a.js" async>` | As soon as it has arrived, in any order | Things that need nobody, like a visitor counter |

A script with `type="module"` waits by itself, as if it had `defer`.

## The small picture in the tab
```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icon-180.png">
```

The first is for the tab. The second is what an iPhone uses when somebody puts your site on the home screen.

## Notes to yourself
```live
<!-- The phone number changes on 1 April -->
<p>Call us: 0731 000 0000</p>
```

A comment isn't shown on the page. But everyone can read it in the source. Never write a password there.

## Letters with a second job
`<` starts a tag. So how do you show one? With an **entity**, a short code that begins with `&`:

```live
<p>A paragraph starts with &lt;p&gt;.</p>
<p>Tom &amp; Jerry &copy; 2027</p>
<p>10&nbsp;km never breaks between the number and the unit.</p>
```

| You want | You write |
|---|---|
| `<` | `&lt;` |
| `>` | `&gt;` |
| `&` | `&amp;` |
| A space that never breaks | `&nbsp;` |

For ₹, é or हि you need no code. Type them. That's what `utf-8` is for.

### A "stupid" question: do I have to learn these lines by heart?
No. Everybody lets the editor write them. But you should be able to say what each line is for, because one day one of them will be missing.

## Check yourself
::: ask Where does the title appear?
In the browser tab, in bookmarks and as the blue line in Google. Not on the page itself. That's what `h1` is for.
:::
::: ask What does defer do?
The file is fetched while the page goes on being read, and runs when the page is complete. Several of them keep their order.
:::
::: ask Why does the charset stand near the top?
The browser must know how to read the letters before it reads them. It has to be within the first 1024 bytes.
:::
::: ask Interview: what happens without a doctype?
The browser goes into quirks mode and copies the behaviour of very old browsers. Sizes and heights are then calculated differently in some places.
:::
::: try Write the skeleton from memory, without the shortcut.
Doctype, html with lang, head with charset, viewport and title, then body. Do it three times on three days, and it stays.
:::

::: remember
Five things in every head: charset, viewport, title, description, stylesheet. And `lang` on `html`.
:::
