# Project, Cheat Sheet and Interview Questions
part: A page that works for all
> A complete page for a small institute, every element on one sheet, and the questions you'll be asked.
---
The first time you ride a bicycle without anybody holding on, you don't notice at first. You look back, and the hand is gone. This is that chapter. Everything in here you've already seen. Only this time nobody holds the saddle.

## Project: a page for an institute
No CSS framework, no JavaScript, only good HTML. Read it slowly. Can you say *why* each element was chosen?

```live
<header>
  <a href="#top"><strong>Bright Minds</strong></a>
  <nav aria-label="Main">
    <ul>
      <li><a href="#courses">Courses</a></li>
      <li><a href="#faq">Questions</a></li>
      <li><a href="#contact">Contact</a></li>
    </ul>
  </nav>
</header>
<main id="top">
  <h1>Learn to code in the evening</h1>
  <p>Small batches on MG Road, Indore. Next start: <time datetime="2027-01-11">11 January</time>.</p>
  <section id="courses" aria-labelledby="c">
    <h2 id="c">Courses</h2>
    <article>
      <h3>Python from zero</h3>
      <p>12 weeks, ₹1,500 a month</p>
    </article>
    <article>
      <h3>Websites with HTML and CSS</h3>
      <p>8 weeks, ₹1,200 a month</p>
    </article>
  </section>
  <section id="faq" aria-labelledby="q">
    <h2 id="q">Questions</h2>
    <details name="faq"><summary>Do I need a laptop?</summary><p>No, we have twelve here.</p></details>
    <details name="faq"><summary>Can I come once to try?</summary><p>Yes, any Monday.</p></details>
  </section>
  <section id="contact" aria-labelledby="k">
    <h2 id="k">Ask us</h2>
    <form action="/ask" method="post">
      <label>Name <input name="name" autocomplete="name" required></label>
      <label>Phone <input type="tel" name="phone" autocomplete="tel" required></label>
      <button>Call me back</button>
    </form>
  </section>
</main>
<footer><address>12, MG Road, Indore</address></footer>
%%
body { max-width: 640px; margin: 0 auto; padding: 16px; }
header { display: flex; flex-wrap: wrap; gap: 8px 24px; justify-content: space-between; }
nav ul { display: flex; gap: 16px; list-style: none; margin: 0; padding: 0; }
a { color: #006666; }
article, details { border: 1px solid #d5dde0; border-radius: 12px; padding: 12px 16px; margin-bottom: 8px; }
article h3, article p { margin: 0; }
form { display: grid; gap: 12px; max-width: 320px; }
label { display: grid; gap: 4px; }
input, button { font: inherit; padding: 10px; border-radius: 8px; border: 1px solid #9fb0b6; }
button { background: #006666; color: white; border: 0; }
footer { margin-top: 24px; color: #5b6b73; }
```

### Now you
1. Build it yourself for a real shop, a teacher or a club you know.
2. Add a picture with `alt`, `width` and `height`.
3. Add a timetable as a real table with `caption`.
4. Write a head with title, description and Open Graph.
5. Check it at validator.w3.org until there are no errors.
6. Use it with the keyboard only.
7. Put it online with GitHub Pages, and send the link to somebody.

::: class
The first page you show to somebody is worth more than the tenth course you finish. It may be plain. It only has to be yours, and it has to be online.
:::

## The cheat sheet
### Structure
| Element | For |
|---|---|
| `header` `nav` `main` `footer` | The parts of the page |
| `article` | Makes sense alone |
| `section` | A topic with a heading |
| `aside` | Beside the point |
| `div`, `span` | Only for styling |

### Text
| Element | For |
|---|---|
| `h1` to `h6` | Headings by level |
| `p`, `br`, `hr` | Paragraph, new line, change of topic |
| `strong`, `em` | Important, stressed |
| `ul`, `ol`, `li`, `dl` | Lists |
| `a` | Link |
| `blockquote`, `code`, `pre`, `time` | Quote, code, kept spaces, date |

### Media and tables
| Element | For |
|---|---|
| `img`, `picture`, `source` | Pictures |
| `figure`, `figcaption` | A picture with a caption |
| `video`, `audio`, `track` | Film, sound, subtitles |
| `iframe` | Another page inside yours |
| `table` `caption` `thead` `tbody` `tr` `th` `td` | Data in rows and columns |

### Forms and windows
| Element | For |
|---|---|
| `form`, `label`, `input`, `textarea` | Asking |
| `select`, `option`, `datalist` | Choosing |
| `fieldset`, `legend` | A group with a question |
| `button` | Doing something |
| `details`, `dialog`, `popover` | Opening and closing |

### A "stupid" question: my page looks boring. Is that a bad sign?
It's a very good one. HTML without CSS should look like a well-ordered letter. If it makes sense naked, it will look good dressed.

## Interview questions
::: ask What is the difference between block and inline elements?
A block element starts on a new line and takes the full width, such as `p` or `div`. An inline element stays in the text, such as `a` or `span`. That's only the default. CSS can change it with `display`.
:::
::: ask What is semantic HTML? Give examples.
Elements that say what their content is: `nav`, `main`, `article`, `button`. It helps screen readers, search engines and other developers.
:::
::: ask What is the difference between id and class?
An `id` may stand only once on a page: for links and labels. A `class` may be used often, and an element can have several.
:::
::: ask What do defer and async do?
Both load a script without stopping the page. `defer` runs it after the page is read, in order. `async` runs it as soon as it's there, in any order.
:::
::: ask What are void elements?
Elements without content and without a closing tag: `img`, `br`, `input`, `meta`, `link`, `hr`.
:::
::: ask How do you make a picture responsive?
`max-width: 100%` and `height: auto` in the CSS. With `srcset` and `sizes`, the browser also loads a file that fits. `width` and `height` in the HTML keep the place free.
:::
::: ask What is the difference between GET and POST in a form?
GET puts the data into the address: for searching. POST puts it into the body: for changing something, and for private data.
:::
::: ask How do you make a form accessible?
A label for each field, `fieldset` for groups, error text connected with `aria-describedby`, a visible focus, and no meaning by colour alone.
:::
::: ask What is the viewport meta tag?
It tells a phone to use its own width. Without it, the page is drawn about 980 pixels wide and made smaller, and media queries don't help.
:::
::: ask Why shouldn't you use tables for layout?
They're for data. On small screens they can't rearrange, and a screen reader reads them as a table.
:::
::: ask What is the shadow DOM, in one sentence?
A part of the page that is closed off, with its own HTML and CSS, so that styles don't get in or out. It's used for web components.
:::
::: ask How would you improve a slow page?
First measure. Then, usually: make pictures smaller, `loading="lazy"` for those further down, `defer` for scripts, fewer fonts, and no jumping.
:::

::: remember
You know the bones now. Next comes the look: [the CSS notes](/notes/css).
:::
