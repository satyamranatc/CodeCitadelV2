# What HTML Is
part: Your first page
> What a tag is, what the browser does with it, and your first page in five minutes.
---
Your grandmother wants to send a letter to a friend, but her eyes are tired, so she dictates it to you. "Now comes the greeting. Now a new paragraph. This word is important!" You hear two things at once: the *words*, and what each of them *is*. Write both down, and you've understood HTML.

## A page is only text
Open any website, right-click, and choose *View page source*. No pictures, no colours: just text with words in pointed brackets. That text is HTML, and the browser draws the page from it.

HTML means *HyperText Markup Language*. **Hypertext** is text with links in it. **Markup** means you put marks around words to say what they are: this is a heading, this is a paragraph, this is a link.

::: class
A tailor gets cloth with chalk marks: cut here, button here, fold here. The marks aren't the shirt, but without them nobody knows what each piece is for. HTML is the chalk. The browser is the tailor.
:::

HTML isn't a programming language. It has no ifs and no loops. It *describes*. Three languages share the work on every page:

| Language | Its job | In a house |
|---|---|---|
| HTML | What is there | Walls, doors, rooms |
| CSS | How it looks | Paint and furniture |
| JavaScript | What it does | Switches and lifts |

## One element, piece by piece
@art lines
{"title":"<p class=\"note\">Hello Indore</p>","rows":[["<p","The opening tag. It says: a paragraph starts here"],["class=\"note\"","An attribute: a name and a value, with more about this element"],["Hello Indore","The content"],["</p>","The closing tag, with a slash. The paragraph ends here"]]}
All of it together, from opening tag to closing tag, is one element.
@end

Change the words below and look at the page:

```live raw
<h1>My name is Asha</h1>
<p>I am learning HTML in <strong>Indore</strong>.</p>
<p>This is my second paragraph.</p>
```

You wrote no colours and no sizes, and still the heading is big. Every browser brings a small stylesheet of its own. Later, your CSS goes on top of it. In most other examples of these notes we use a calmer font, so that you can look at the point and not at the letters.

Some elements have nothing inside, so they have no closing tag. They're called **void elements**: `<br>` a new line, `<img>` a picture, `<hr>` a dividing line, `<input>` a field.

## Elements live inside each other
```live raw
<ul>
  <li>Tea</li>
  <li>Coffee with <em>less</em> sugar</li>
</ul>
```

`em` stands inside `li`, and `li` inside `ul`. The outer one is the **parent**, the inner one the **child**. The browser keeps the whole page as a family tree like this, called the **DOM**.

What you open last, you close first, like boxes inside boxes:

```html
<p>This is <strong>right</strong></p>
<p>This is <strong>wrong</p></strong>
```

::: mistake
A forgotten closing tag gives *no error message*. The browser guesses what you meant and carries on, and half your page turns bold. When everything below one point looks strange, look for the missing `</` just above it.
:::

## Your first real file
1. Make a folder called `my-site`.
2. Open it in VS Code, and make a file called `index.html`.
3. Type `!` and press Tab. VS Code writes the skeleton for you.
4. Write something between `<body>` and `</body>`, and save.
5. Double-click the file. It opens in the browser.

Why `index.html`? When somebody asks for a folder and names no file, the server gives them `index.html`. It's the front door of your site.

The extension *Live Server* in VS Code saves you from pressing refresh: the page changes each time you save.

## What happens between the text and the picture
@art flow
{"items":[["Ask","The browser asks the server for the page"],["Read","It reads the HTML from top to bottom and builds the tree, the DOM"],["Style","It reads the CSS and works out how each element should look"],["Lay out","It works out where each box goes and how big it is"],["Paint","It fills in the dots on your screen"]]}
From the first letter to the picture, often in less than a second.
@end

On a page meanwhile it finds a picture or a stylesheet, it asks for that too. So one page is often fifty requests. You can count them: press F12, open *Network*, and reload. More about this in [the browser and the network](/notes/webdev-internals).

## Who decides what HTML is?
A group called **WHATWG**, with people from Chrome, Safari, Firefox and Edge, keeps one document: the *HTML Living Standard*. It has no version numbers any more. "HTML5" is the name of the big step in 2014 that brought video, new form fields and elements like `header` and `nav`. Today people simply say HTML.

Browsers keep understanding old pages. The very first website from 1991 still opens. What you learn here won't be thrown away next year.

### A "stupid" question: can I break the computer if I write something wrong?
No. The worst that can happen is an ugly page. Delete, save, reload, done. Beginners are too careful. Break ten pages today, and you'll learn more than from one perfect one.

## Check yourself
::: ask What is the difference between a tag and an element?
A tag is one mark, such as `<p>`. The element is everything: opening tag, content and closing tag.
:::
::: ask Is HTML a programming language?
No. It describes what is on the page and makes no decisions. It's a markup language, and no less important for that.
:::
::: ask Why does a heading look big although you wrote no CSS?
Because every browser has its own default stylesheet. Your CSS can change all of it.
:::
::: ask Interview: what is the DOM?
The tree of objects the browser builds from the HTML. CSS chooses elements from it, and JavaScript can read and change it while the page is open.
:::
::: try Make a page about yourself: your name as a heading, two paragraphs, and a list of three things you like.
Use `h1`, `p`, `ul` and `li`. Then remove one closing tag on purpose, and see what the browser makes of it.
:::

::: remember
HTML says what things *are*, not how they look. Open, content, close. What you open last, you close first.
:::
