# Found and Shared
part: A page that works for all
> What Google reads, what WhatsApp shows when you share a link, and structured data.
---
You've opened the best chai stall in the city, in a back yard, without a sign. The chai is wonderful. Nobody comes. Two things are missing: a sign that tells passers-by what's here, and friends who say "Go there!". On the web, the sign stands in the `head`, and the friends are on WhatsApp.

## Two lines that decide about a click
```html
<title>Python course in Indore, evening batch | The Prime Step</title>
<meta name="description" content="Learn Python from zero in 12 weeks. Small batches, real projects, evening classes on MG Road. New batch on 11 January.">
```

The title is the blue line in Google, the description the grey text below it.

- Title: about 50 to 60 letters, the important words first, different on every page.
- Description: about 150 letters. It doesn't lift your place, but it decides whether people click. Google sometimes writes its own.

::: class
It's the spine of a book on a shelf. Nobody pulls out a book on which it says "Home".
:::

## What helps you to be found
| Do this | Because |
|---|---|
| One clear `h1`, true headings | They show what the page is about |
| Words your readers really type | "Computer classes near me", not "digital learning solutions" |
| Real links with real words | That's how Google walks from page to page |
| `alt` texts | Pictures are found through them |
| Fast, no jumping, good on phones | It's measured |
| Text in the HTML | What only appears after JavaScript is found later, or not at all |

No trick replaces a page that answers a question well.

## One page, one address
```html
<link rel="canonical" href="https://www.example.com/python">
```

If the same page opens with `?ref=whatsapp` or without `www`, this line says which one counts.

Two small files at the front door of your site help too:

```text
robots.txt
User-agent: *
Disallow: /admin
Sitemap: https://www.example.com/sitemap.xml
```

`robots.txt` is a polite request, not a lock. Whatever must stay secret needs a login. To keep a page out of the results, write `<meta name="robots" content="noindex">` on it.

## The preview on WhatsApp
Paste a link into a chat, and a card with a picture appears. It comes from **Open Graph** lines:

```html
<meta property="og:title" content="Python course in Indore">
<meta property="og:description" content="From zero to your first project in 12 weeks.">
<meta property="og:image" content="https://www.example.com/share/python.png">
<meta property="og:url" content="https://www.example.com/python">
<meta name="twitter:card" content="summary_large_image">
```

The picture should be 1200 by 630 pixels, with a full address starting with `https`.

::: mistake
Changing the picture and wondering why WhatsApp shows the old one. It has kept the preview. Try it with `?v=2` at the end of the link.
:::

## Structured data: facts for machines
```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Course",
  "name": "Python from zero",
  "description": "12 weeks, evening batch, in Indore",
  "provider": { "@type": "Organization", "name": "The Prime Step" }
}
</script>
```

It's a small table of facts next to the page: this is a course, this is its name. Google may show more in the results: stars, dates, prices. Only write what also stands on the page. There are types for recipes, events, shops and much more.

## The rest of a professional head
```html
<meta name="theme-color" content="#008080">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
```

`theme-color` colours the bar of the browser on phones. `preload` fetches something important earlier. Use it for one or two files: if everything is urgent, nothing is.

### A "stupid" question: how long until Google finds my page?
Between a few days and a few weeks. You can speed it up a little by telling them your sitemap in *Google Search Console*. Whoever promises you "first place in seven days" is selling something else.

## Check yourself
::: ask Does the meta description improve your place in Google?
Not directly. It makes more people click, or fewer.
:::
::: ask Is a page safe when robots.txt forbids it?
No. It's only a request, and everyone can read that file. Secrets need a login.
:::
::: ask Which lines make the card on WhatsApp?
The Open Graph lines: `og:title`, `og:description`, `og:image`.
:::
::: ask Interview: what does canonical do?
It names the one true address when the same content can be reached under several. So the value isn't shared among copies.
:::
::: try Write title and description for your own page, and share the link with yourself.
Read them as a stranger. Would you click?
:::

::: remember
A good title, a good description, a picture for sharing. And a page that answers the question.
:::
