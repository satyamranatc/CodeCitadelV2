# Audio, Video and Embeds
part: Pictures, lists and tables
> Play sound and video without a library, and put a map or a YouTube video on your page.
---
Try to explain in words how to tie a turban. You'll give up after the second sentence and say: "Come here, I'll show you." Some things have to be seen or heard. This chapter is about how to show them without making people wait and without shouting at them.

## Video
```html
<video controls width="1280" height="720" poster="lesson-1.webp" preload="metadata">
  <source src="lesson-1.webm" type="video/webm">
  <source src="lesson-1.mp4" type="video/mp4">
  <track kind="captions" src="lesson-1.en.vtt" srclang="en" label="English" default>
  Your browser can't play this. <a href="lesson-1.mp4">Download the video</a>.
</video>
```

| Attribute | What it does |
|---|---|
| `controls` | Shows play, volume and time. Without it there's nothing to press |
| `poster` | The picture before it starts |
| `preload="metadata"` | Loads only length and size, not the whole film |
| `muted`, `loop`, `autoplay` | Silent, again and again, by itself |
| `playsinline` | On an iPhone it plays in the page, not full screen |

The browser takes the first `source` it can play. MP4 is understood everywhere.

::: class
Autoplay with sound is somebody who shouts into the room when you open the door. That's why browsers block it. A film starts by itself only when it's `muted`.
:::

## Subtitles are a text file
```text
WEBVTT

00:00:01.000 --> 00:00:04.000
Welcome to the first lesson.

00:00:04.500 --> 00:00:08.000
Today we build a page.
```

This format is called WebVTT. Deaf people need it, and so does everyone who watches in the bus without headphones. Most videos in a feed are watched silently.

## Audio
```html
<audio controls preload="none" src="chapter-1.mp3"></audio>
```

Good for a podcast, or for the right way to say a word in an English course.

## Somebody else's page inside yours
`iframe` is a window that shows another page: a map, a YouTube video, a payment form.

```html
<iframe src="https://www.youtube-nocookie.com/embed/VIDEO_ID"
        title="Lesson 1: What is HTML?"
        width="560" height="315" loading="lazy" allowfullscreen></iframe>
```

- `title` tells a screen reader what's in the window.
- `loading="lazy"` matters here: one YouTube video brings about a megabyte before anyone presses play.
- For Google Maps, open the place, press *Share*, then *Embed a map*, and copy.

Some pages refuse to be shown in a frame. Your bank does, and for a good reason: otherwise a thief could put your bank under his own invisible buttons. That trick is called *clickjacking*.

If you don't fully trust what's inside, lock the window:

```html
<iframe src="https://example.com/widget" sandbox title="Weather"></iframe>
```

`sandbox` alone forbids nearly everything: scripts, forms, new windows. You allow single things again, for example `sandbox="allow-scripts"`. The examples in these notes live in such locked windows.

## Never a stretched video
A frame has a fixed height, so on a phone it gets black bars. Two lines of CSS solve it:

```live
<div class="video">16 : 9</div>
%%
.video {
  width: 100%; aspect-ratio: 16 / 9;
  display: grid; place-items: center;
  background: #0f3d3e; color: white; border-radius: 12px;
}
```

Give `iframe` or `video` the same `width` and `aspect-ratio`.

::: mistake
Putting a 200 MB film into your project and onto GitHub. Files over 100 MB are refused there, and every visitor pays with mobile data. Long videos belong on YouTube or a video service.
:::

### A "stupid" question: why not simply put the video file into my project?
Because every visitor then loads it from *your* server, all 200 megabytes. A video service sends each person the size that fits their phone. For a clip of ten seconds, your own file is fine.

## Check yourself
::: ask A video doesn't start by itself. Why?
It has sound. Add `muted`, and `playsinline` for iPhones. Better still: ask whether it has to start by itself.
:::
::: ask What is the track element for?
Subtitles and captions, from a `.vtt` file.
:::
::: ask Why does an iframe need a title?
Without it, a screen reader says only "frame", and nobody knows what's in it.
:::
::: ask Interview: what does sandbox do on an iframe?
It takes away rights from the page inside: no scripts, no forms, no pop-ups, no access to my page. I give back only what's needed.
:::
::: try Embed a map of your college with a title and lazy loading, and make it 16:9 with CSS.
If it stays small, check whether `width: 100%` and `aspect-ratio` are on the `iframe` itself.
:::

::: remember
`controls`, a poster, subtitles. No sound without being asked. Long films live somewhere else.
:::
