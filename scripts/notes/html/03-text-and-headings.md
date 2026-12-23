# Text and Headings
part: Your first page
> Headings in the right order, paragraphs, and small words inside a line that carry meaning.
---
Listen to somebody reading the news on the radio. You see nothing, and still you know: that was a headline, now comes the story, *that* word was important. The voice does it. On a page there's no voice, so your elements have to do that job.

## Headings are a table of contents
There are six: `h1` to `h6`. Beginners choose them by size. Choose them by **level**:

```live
<h1>Chai at home</h1>
<h2>What you need</h2>
<h3>Spices</h3>
<h2>How to make it</h2>
```

Read only the headings of a page. If they make a good table of contents, they're right.

- One `h1` for each page: what is this page about?
- Don't jump. After `h2` comes `h3`, not `h4`.
- If it's too big or too small, change it with CSS, not with another heading.

::: class
People who can't see the page jump from heading to heading, as you jump through a newspaper with your eyes. When you choose `h4` only because it's small, you hand them a newspaper with torn pages.
:::

## Paragraphs and lines
The browser turns any number of spaces and new lines into *one* space:

```live
<p>These    words
   stand       on one line.</p>
<p>12, MG Road<br>Indore 452001</p>
```

`<br>` breaks a line where the break belongs to the content: an address, a poem. Never use two of them to make room. Room is the job of CSS.

## Words with meaning
```live
<p>Fees are due on <strong>Monday</strong>.</p>
<p>I said <em>one</em> sugar, not two.</p>
<p>Search for <mark>HTML</mark> in the text.</p>
<p>Old price <s>₹1,200</s>, now ₹900.</p>
<p>Water is H<sub>2</sub>O and 3<sup>2</sup> is 9.</p>
<p>Press <kbd>Ctrl</kbd> + <kbd>S</kbd> and type <code>npm start</code>.</p>
<p>The <abbr title="Goods and Services Tax">GST</abbr> is included.</p>
<p><small>Offer valid until Diwali.</small></p>
```

| Element | It says |
|---|---|
| `strong` | This is important |
| `em` | Say this word louder. It changes the sentence |
| `mark` | This is what you were looking for |
| `s` | No longer true |
| `code`, `kbd` | Code, and a key to press |
| `small` | The small print |
| `b`, `i` | Only looks different, no extra meaning |

`strong` and `b` look the same. The difference: `strong` *means* something, and a program can use that.

## Quotes, time and code
```live
<blockquote>
  <p>Learning never exhausts the mind.</p>
</blockquote>
<p>Next batch: <time datetime="2027-01-11T18:00">11 January, 6 pm</time></p>
<pre><code>for i in range(3):
    print(i)</code></pre>
```

`pre` keeps every space and every line, so it's right for code. `time` gives people nice words and gives machines an exact date.

## Boxes without meaning: div and span
Sometimes you need a box only to style it. `div` is a box that takes a whole line. `span` is a box inside a line:

```live
<div class="card">
  <p>Marks: <span class="good">92</span></p>
</div>
%%
.card { padding: 12px 16px; border: 1px solid #d5dde0; border-radius: 12px; }
.good { color: #0b7050; font-weight: 700; }
```

They say nothing about their content. So take them last, when no better element fits. The better ones come in chapter 8.

::: mistake
Writing a headline as `<div class="big">`. It looks right, and yet Google and screen readers see no headline at all.
:::

### A "stupid" question: what if I choose the wrong element?
Nothing explodes. The page still shows. But somebody who listens to it gets lost, and you'll wonder in a year what you meant. Ask "what *is* this?", and you'll be right nine times out of ten.

## Check yourself
::: ask Is it wrong to have an h3 without an h2 above it?
Browsers don't mind, but the order is broken for people who jump by headings. Take h2, and make it smaller with CSS.
:::
::: ask What is the difference between strong and b?
Both are bold. `strong` says the words are important. `b` only makes them bold.
:::
::: ask You press Enter ten times in the code. How much room do you get?
None. The browser makes one space out of it. Use margin in CSS.
:::
::: ask Interview: div or span?
`div` is block level and takes the full line. `span` is inline and stays in the text. Neither has a meaning of its own.
:::
::: try Take a recipe from home and mark it up with headings, paragraphs, strong and time.
Read only your headings aloud afterwards. Does somebody understand what the page is about?
:::

::: remember
Choose the element by what it *means*. How it looks is for CSS.
:::
