# Links and Paths
part: Your first page
> Links to other pages, to a place on this page, to a phone number, and the paths that confuse everyone.
---
Imagine a city without a single road. Beautiful houses, and nobody ever gets from one to the other. That was the state of documents on computers until around 1990. Then somebody had the idea of putting a door *into the middle of a sentence*. That door is the link, and it's why we call it a web.

## The element that made the web
```html
<a href="https://www.codecitadel.in">Learn to code</a>
```

`a` stands for *anchor*, `href` for *hypertext reference*: where to. The words between the tags are what people click.

::: class
A link text is a sign at a railway station. "Platform 4, Bhopal" helps you. A sign that says "Click here" helps nobody, and ten signs that all say "Click here" are a bad joke.
:::

| Not so good | Better |
|---|---|
| `Click here` for the timetable | See the `batch timetable` |
| `Read more` | `Read how EMI works` |
| `https://very-long-address...` | `Admission form (PDF, 200 KB)` |

## Three kinds of addresses
Say this is your folder:

```text
my-site/
  index.html
  about.html
  images/logo.png
  courses/python.html
  courses/java.html
```

| You're in | You want | You write |
|---|---|---|
| `index.html` | `about.html` | `about.html` |
| `index.html` | `python.html` | `courses/python.html` |
| `courses/python.html` | `java.html` | `java.html` |
| `courses/python.html` | `about.html` | `../about.html` |
| `courses/python.html` | the logo | `../images/logo.png` |

- `../` means: one folder up. Like going out of a room before you enter the next one.
- **Relative**: `about.html`. Seen from where you are.
- **From the root**: `/about.html`. Begins with a slash, always starts at the front door of the site. It works on a server, but not when you open the file with a double click.
- **Absolute**: `https://...` with everything. For other websites.

::: mistake
`C:\Users\Asha\Desktop\logo.png` as the address of a picture. It works on Asha's computer and nowhere else in the world. Use paths inside your project, with `/` and never with `\`. And capitals count on a server: `Logo.PNG` is not `logo.png`.
:::

## Jumping inside a page
Give the target an `id`, and link to it with `#`:

```live
<p><a href="#fees">Go to the fees</a></p>
<p>Some text about the course.</p>
<h2 id="fees">Fees</h2>
<p>₹1,500 a month. <a href="#">Back to the top</a></p>
```

It also works from outside: `course.html#fees`. An `id` may stand only once on a page. For a soft ride, write `html { scroll-behavior: smooth }` in the CSS.

## Phone, email and downloads
```html
<a href="tel:+919000000000">Call us</a>
<a href="mailto:hello@example.com?subject=Admission">Write to us</a>
<a href="https://wa.me/919000000000">WhatsApp</a>
<a href="/files/syllabus.pdf" download>Syllabus (PDF)</a>
```

On a phone, the first one opens the dialler at once. For a shop or an institute it's worth more than any animation.

## Opening in a new tab
```html
<a href="https://developer.mozilla.org" target="_blank" rel="noopener">MDN</a>
```

`target="_blank"` opens a new tab. `rel="noopener"` makes sure the new page can't control yours. Modern browsers do that by themselves, but writing it doesn't hurt. Use new tabs rarely: the Back button doesn't work in them, and many people get lost.

## Link or button?
| It... | Take |
|---|---|
| goes somewhere, the address changes | `<a href="...">` |
| does something on this page: save, open, delete | `<button type="button">` |

An `a` without `href` can't be reached with the keyboard. And a `div` with a click is neither of them.

### A "stupid" question: why does my link open a page that says "not found", when the file is clearly there?
The browser isn't looking where you're looking. Read the address bar slowly, folder by folder. You'll nearly always find one folder too many, one too few, or a capital letter.

## Check yourself
::: ask You're in courses/java.html. How do you reach index.html?
`../index.html`. One folder up, then the file.
:::
::: ask What does href="#" do?
It jumps to the top of the page. People often use it as a placeholder, and then forget it.
:::
::: ask The picture shows at home, but not on the server. What do you check first?
Capital letters in the file name, then whether the path contains `C:` or a backslash.
:::
::: ask Interview: relative or absolute URL?
Relative inside my own site, so it works on my computer, on the test server and live. Absolute for other sites, and for places that read the page from outside, such as the canonical address.
:::
::: try Build three pages, one of them in a subfolder, that all link to each other.
If a link fails, look at the address bar. It shows where the browser really went, and you see the mistake at once.
:::

::: remember
`../` is one folder up. Links go somewhere, buttons do something. And the words of a link say where it leads.
:::
