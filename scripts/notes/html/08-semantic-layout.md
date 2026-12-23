# Semantic Layout
part: Pictures, lists and tables
> header, nav, main, article, section, aside and footer: a page whose rooms have names.
---
You're looking for the X-ray department in a big hospital. All the doors are white and have no signs. Behind each one there's a perfectly good room, but you open eleven of them before you find the right one. Most web pages are built exactly like this.

## A house where every room is called "room"
```html
<div class="top">...</div>
<div class="menu">...</div>
<div class="content">...</div>
<div class="bottom">...</div>
```

You understand it because of the class names. The browser doesn't: for it these are four boxes. HTML has real names for them:

```live
<header>
  <strong>The Prime Step</strong>
  <nav><a href="#c">Courses</a> <a href="#f">Fees</a></nav>
</header>
<main>
  <article>
    <h1>New Python batch</h1>
    <p>Starts on 11 January.</p>
  </article>
  <aside>Call us before Friday for a seat.</aside>
</main>
<footer>MG Road, Indore</footer>
%%
header, main, footer, article, aside { padding: 12px; border: 1px dashed #7fb5b5; border-radius: 8px; margin-bottom: 8px; }
header { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
main { display: grid; gap: 8px; }
aside, footer { margin-bottom: 0; background: #eef6f6; }
h1 { font-size: 1.25rem; margin: 0; }
p { margin: 4px 0 0; }
```

::: class
In a hospital every door has a sign: Reception, X-ray, Exit. People who can't see your page walk from sign to sign with one key: straight to `main`, straight to `nav`. With only `div`, every door is blank.
:::

## Who is who
| Element | It holds | How many |
|---|---|---|
| `header` | The introduction: logo, title, menu | One for the page, and one in each article if you like |
| `nav` | Important links | Main menu, perhaps page numbers. Not every group of links |
| `main` | What this page is really about | Exactly one |
| `article` | Something that also makes sense alone | Many: posts, products, comments |
| `section` | A topic, with a heading | As many as there are topics |
| `aside` | Something beside the point | A tip, related posts |
| `footer` | The end: address, copyright, author | One for the page, also inside an article |

## article, section or div?
Ask these questions, in this order:

@art flow
{"items":[["Would it make sense alone, on another website?","Yes: article"],["Is it a chapter with a heading of its own?","Yes: section"],["Is it only there so I can style it?","Yes: div"]]}
Three questions, and the eternal discussion is over.
@end

A blog page: the whole post is an `article`. "What you need" and "How to make it" inside it are `section`. The box that puts two of them side by side is a `div`.

## The outline of a real page
```html
<body>
  <a class="skip" href="#main">Skip to the content</a>
  <header>
    <a href="/">Logo</a>
    <nav aria-label="Main">...</nav>
  </header>
  <main id="main">
    <h1>Courses in Indore</h1>
    <section aria-labelledby="web">
      <h2 id="web">Web development</h2>
      <article><h3>React in 8 weeks</h3></article>
      <article><h3>CSS from zero</h3></article>
    </section>
  </main>
  <footer>
    <address>12, MG Road, Indore</address>
  </footer>
</body>
```

The first link is hidden until somebody presses Tab. It saves them forty presses through the menu on every single page. `address` is for contact details of whoever made the page.

::: mistake
Turning every `div` into a `section` because it sounds more modern. A `section` without a heading is a chapter without a title. If you can't think of a heading, take `div`.
:::

## What do you get for it?
- **People** with a screen reader jump straight to the content.
- **Google** sees what's content and what's a menu.
- **The browser** can offer a clean reading view.
- **You** read your own code in six months and still understand it.

### A "stupid" question: if everything looks the same with div, why should I bother?
Because you're not the only visitor. A screen reader, a search engine and you yourself in six months all come without your eyes of today. It costs no more letters, and it helps all three.

## Check yourself
::: ask How many main elements may be visible on a page?
One.
:::
::: ask A product card in a shop: which element?
`article`. The product makes sense alone, for example in a search result.
:::
::: ask Can a header stand inside an article?
Yes. There it's the introduction of the article: title, author, date.
:::
::: ask Interview: what is semantic HTML, and what is it good for?
Choosing elements by meaning, not by look. It helps assistive technology, search engines and the next developer, and a lot of keyboard behaviour comes for free.
:::
::: try Open a news site, press F12, and look for main, article and nav.
Then take your own page from chapter 3, and replace each `div` that has a better name.
:::

::: remember
Give rooms names. One `main`. A `section` has a heading. `div` when nothing else fits.
:::
