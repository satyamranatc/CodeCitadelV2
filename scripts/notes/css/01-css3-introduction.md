# What CSS Does
part: Stage 1: Foundations
> Rules, properties and values, three places to write them, and what the browser does when you make a mistake.
---
Your cousin is getting married. The hall is booked: walls, stage, chairs, everything is there. And it looks like a government office. Then the decorators come, and three hours later people take photos at the door. Nobody moved a wall. In this chapter you become the decorator.

## The same page in new clothes
HTML says *what* is there. CSS says *how it looks*. Change the CSS, and the same page looks like another website:

```live
<h1>Evening batch</h1>
<p>Starts on 11 January. Eight seats left.</p>
%%
body { background: #f3f6f6; color: #172323; }
h1 { color: #006666; font-size: 2rem; }
p { font-size: 1.1rem; }
```

Press *Change it yourself* and make the heading red. That's how you should read these notes: change something in every example, and guess first what will happen.

::: class
Two houses have the same plan: door here, kitchen there. One feels like a hospital, the other like your grandmother's home. Same walls. The paint, the light and the space between the chairs make the difference. That's CSS.
:::

## Reading a rule
@art lines
{"title":"h1 { color: teal; font-size: 32px; }","rows":[["h1","The selector: who is meant"],["{ }","The brackets hold everything that belongs to it"],["color","A property: what should change"],["teal","The value: to what"],[";","End of this line. Forget it, and the next line is lost too"]]}
Who, what, how. Every stylesheet in the world is made of this.
@end

A property with its value is called a **declaration**. Notes to yourself stand between `/*` and `*/`. Two slashes `//` are *not* a comment in plain CSS.

## Three places to write it
```html
<!-- 1. External: a file of its own. Nearly always this one -->
<link rel="stylesheet" href="style.css">

<!-- 2. Internal: in the head, for one page -->
<style> h1 { color: teal; } </style>

<!-- 3. Inline: on one element -->
<h1 style="color: teal">Hello</h1>
```

| Way | Good for | The trouble with it |
|---|---|---|
| External | Everything. One file for a hundred pages | None |
| Internal | One page alone, emails | Copied into every page |
| Inline | A value that JavaScript calculates | Beats your stylesheet, no hover, no media query |

## CSS never shouts
```live bad
<p class="a">I should be teal and large.</p>
<p class="b">I am teal and large.</p>
%%
.a { colour: teal; font-size: 24 px; }
.b { color: teal; font-size: 24px; }
```

Two mistakes in the first rule: British *colour*, and a space before `px`. The browser says nothing. It skips what it doesn't understand and goes on.

That's annoying and wise at the same time. Because of it, an old browser can open a page that uses the CSS of tomorrow. When something doesn't work, press F12, click the element, and look at *Styles*: ignored lines are crossed out with a small warning sign.

::: mistake
Forgetting the semicolon. In `color: teal font-size: 24px;` the browser reads *one* strange value and drops both. If two lines stop working at the same moment, look at the end of the first.
:::

## Don't learn 500 properties
There are more than 500 of them. Nobody knows them all. This is what you'll be able to do after these notes:

1. **Explain** why something looks as it does.
2. **Build** any layout without a framework.
3. **See** why one page looks professional and another one doesn't.

The third is the one most courses leave out. Here it gets a stage of its own, the longest one.

### A "stupid" question: do I need CSS at all, now that there are tools and AI?
The tool will put up *some* decoration. Whether it fits your wedding, you have to see yourself. And when the garland hangs in the soup, somebody must know which nail to pull.

## Check yourself
::: ask What are selector, property and value in p { margin: 0 }?
`p` is the selector, `margin` the property, `0` the value.
:::
::: ask Why is an external file better than inline styles?
One file dresses every page, the browser keeps it, and hover and media queries work. Inline styles are nearly impossible to override.
:::
::: ask You write a wrong property. What happens to the rest of the rule?
Only that declaration is skipped. The others work, as long as the semicolon isn't missing.
:::
::: ask Interview: how does the browser use CSS?
It reads HTML into the DOM and CSS into the CSSOM, puts them together, works out the size and place of each box, and then paints.
:::
::: try Take your HTML page about yourself, link a style.css, and change five things.
Background, text colour, heading colour, font size, and the width with `max-width: 640px`. The last one makes the biggest difference. You'll soon know why.
:::

::: remember
Selector, property, value. A semicolon after every line. And when nothing happens, F12.
:::
