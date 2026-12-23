# Images
part: Pictures, lists and tables
> Pictures that load fast, don't make the page jump, and still say something when nobody can see them.
---
You're in the bus, one bar of signal, and you open the page of a sweet shop. White. White. White. Then half a jalebi appears, everything jumps, and you've pressed on something you never wanted. Whoever built that had fast internet and never sat in this bus. In this chapter you'll build for the bus.

## One picture, five attributes
```live
<img src="/design/photo-1.svg"
     alt="Snowy mountains above green hills in the evening sun"
     width="640" height="400"
     loading="lazy">
%%
img { max-width: 100%; height: auto; border-radius: 12px; }
```

| Attribute | Why |
|---|---|
| `src` | Which file |
| `alt` | The picture in words |
| `width`, `height` | Its shape, so the browser keeps the place free |
| `loading="lazy"` | Load it only when the reader comes near |

The CSS line is one you'll write in every project: never wider than the box, and the shape stays right.

## The words behind the picture
`alt` is read aloud to people who can't see the picture, shown when it doesn't load, and read by Google.

::: class
Describe the picture to a friend on the phone. You wouldn't say "image" or "photo 3". You'd say: "Our students at the farewell, everyone throwing paper hats".
:::

| The picture | A good alt |
|---|---|
| A product | `Red cotton kurta with white buttons` |
| A logo that links home | `The Prime Step, home` |
| A chart | What it shows: `Admissions doubled between 2024 and 2026` |
| Pure decoration | `alt=""`, empty but there |

::: mistake
Leaving `alt` out completely. A screen reader then reads the file name: "I M G underscore 2 0 2 6 dot J P G". For decoration write `alt=""`, and it's skipped in silence.
:::

## Why pages jump
You want to press a button, a picture loads above it, everything slides down, and you've pressed an advertisement. You know the feeling.

With `width` and `height` in the HTML, the browser knows the *shape* before the picture arrives and keeps the place free. Google measures this jumping. It's called **CLS**, Cumulative Layout Shift.

Take away `loading="lazy"` from the large picture at the top. That one should come at once: `fetchpriority="high"` tells the browser it's important.

## Which format?
| Format | Good for |
|---|---|
| **SVG** | Logos, icons, drawings. Sharp at any size, tiny |
| **WebP** | Photos. Often clearly smaller than JPEG at the same look |
| **AVIF** | Photos, often smaller still |
| **JPEG** | Photos, understood by everything |
| **PNG** | Screenshots, and pictures with see-through parts |
| **GIF** | Better not. A short video is far smaller |

A photo from a phone is often 4 MB and 4000 pixels wide. On your page it's shown 800 wide. Make it smaller *before* you upload it, for example with squoosh.app. No line of CSS makes a page faster than this.

## A different file for each screen
A small phone shouldn't load the picture for a big monitor. Offer several, and the browser picks:

```html
<img src="class-800.jpg"
     srcset="class-400.jpg 400w, class-800.jpg 800w, class-1600.jpg 1600w"
     sizes="(max-width: 700px) 100vw, 50vw"
     alt="Evening batch in room 2" width="1600" height="1000">
```

- `srcset` says: these files exist, and this is how wide each one is.
- `sizes` says: on small screens the picture is as wide as the screen, otherwise half of it.
- The browser does the maths and also looks at how sharp the screen is.

When you want a *different* picture, or a newer format with a fallback, take `picture`:

```html
<picture>
  <source srcset="team-tall.webp" media="(max-width: 600px)">
  <source srcset="team.avif" type="image/avif">
  <img src="team.jpg" alt="Our five teachers" width="1200" height="600">
</picture>
```

The first `source` that fits wins. `img` always comes last, and it's the one that is really shown.

## A picture with a caption
```live
<figure>
  <img src="/design/photo-2.svg" alt="A calm lake with hills behind it" width="640" height="400">
  <figcaption>Our class trip, December 2026</figcaption>
</figure>
%%
img { width: 100%; height: auto; border-radius: 12px; }
figure { margin: 0; max-width: 420px; }
figcaption { margin-top: 8px; color: #5b6b73; font-size: 0.9rem; }
```

`alt` replaces the picture. `figcaption` adds something for everyone. So they shouldn't say the same.

### A "stupid" question: can I simply take a picture from Google?
Better not. Somebody took it, and it belongs to them. Take your own photo, even a crooked one, or look for free ones on Unsplash or Pexels and read their terms. Your own is usually the better one anyway.

## Check yourself
::: ask When is alt="" right?
When the picture is only decoration, or when the text beside it already says the same.
:::
::: ask Why width and height, when CSS changes the size anyway?
The browser works out the shape from them and keeps the place free. Nothing jumps when the picture arrives.
:::
::: ask Which picture should not be lazy?
The large one you see first. Lazy loading would make it come later.
:::
::: ask Interview: srcset or picture?
`srcset` for the same picture in several sizes, and the browser decides. `picture` when I decide: another crop for phones, or another format.
:::
::: try Take a photo with your phone, look at its size, make a WebP of 1200 pixels, and compare.
It usually shrinks from some megabytes to 100 or 200 KB. Multiply that by every picture and every visitor.
:::

::: remember
Shrink it, describe it, give it width and height. Lazy for all but the first one.
:::
