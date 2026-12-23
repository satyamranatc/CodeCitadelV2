# Tailwind: A Complete Page
part: Stage 6: Tailwind CSS
> From an empty file to a finished, responsive page, section by section, thinking aloud.
---
## Thinking aloud
You don't learn to cook from a photo of the finished dish. You stand beside somebody and hear: "Now wait, it's still too hot." So this time I'll think aloud, also at the places where I change my mind.

The job: a page for a small institute. Hero, three courses, a form. Phone first.

## 1. First the questions
- **Who comes?** Somebody of 24 with a job, at ten in the evening, on a phone.
- **What do they want to know?** Can I do this beside my work? What does it cost? Can I have a look first?
- **What should happen?** They book a free class. *One* thing.

Now the star of the page is clear: the button "Book a free class". Everything else answers questions until somebody presses it.

## 2. Tokens
```css
@import "tailwindcss";
@theme {
  --color-action: #006d6d;
  --color-ink: #172323;
  --color-muted: #4f6164;
  --color-paper: #f6f9f9;
  --color-line: #dfe8e8;
}
```

Five colours. "Isn't that too few?" That's what I thought too. If I need a sixth, I'll notice.

## 3. The hero
```live tw sizes
<section class="bg-paper px-5 py-14 sm:px-10 lg:py-24">
  <div class="mx-auto max-w-5xl">
    <p class="font-medium text-action">Evening batches in Indore</p>
    <h1 class="mt-3 max-w-[14ch] text-4xl leading-[1.05] font-bold tracking-tight text-balance text-ink sm:text-6xl">Learn to code after work</h1>
    <p class="mt-5 max-w-[42ch] text-lg text-muted">Eight people, one teacher who answers, and in week three you build the bill of a chai shop.</p>
    <div class="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
      <a href="#book" class="rounded-xl bg-action px-6 py-3.5 text-center font-semibold text-white">Book a free class</a>
      <a href="#courses" class="px-3 py-3.5 text-center font-semibold text-action">See the courses</a>
    </div>
  </div>
</section>
%%
@theme { --color-action: #006d6d; --color-ink: #172323; --color-muted: #4f6164; --color-paper: #f6f9f9; --color-line: #dfe8e8; }
```

What I was thinking:

- `max-w-[14ch]` on the headline: two or three short lines have more strength than one long one.
- `leading-[1.05]`: large letters need little air. Chapter 20.
- On the phone the buttons are as wide as the screen, for the thumb. From `sm` they stand in a row.
- I first had a third button, "Call us". Then I read question 3 again and took it out.
- "The bill of a chai shop" instead of "practical projects". Specific beats beautiful.

## 4. The courses
```live tw sizes
<section id="courses" class="px-5 py-14 sm:px-10">
  <div class="mx-auto max-w-5xl">
    <h2 class="text-2xl font-bold tracking-tight text-ink sm:text-3xl">Three courses</h2>
    <p class="mt-2 text-muted">All in the evening, all from zero.</p>
    <ul class="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <li class="flex flex-col rounded-2xl border border-line p-6"><p class="text-sm text-muted">12 weeks</p><h3 class="mt-1 text-xl font-semibold text-ink">Python</h3><p class="mt-2 mb-6 text-muted">For everyone who has never written a line of code.</p><p class="mt-auto text-muted"><b class="text-lg text-ink tabular-nums">₹1,500</b> a month</p></li>
      <li class="flex flex-col rounded-2xl border border-line p-6"><p class="text-sm text-muted">16 weeks</p><h3 class="mt-1 text-xl font-semibold text-ink">Web development</h3><p class="mt-2 mb-6 text-muted">From the first page to an app of your own, online.</p><p class="mt-auto text-muted"><b class="text-lg text-ink tabular-nums">₹2,000</b> a month</p></li>
      <li class="flex flex-col rounded-2xl border border-line p-6 sm:max-lg:col-span-2"><p class="text-sm text-muted">6 weeks</p><h3 class="mt-1 text-xl font-semibold text-ink">SQL</h3><p class="mt-2 mb-6 text-muted">Ask a database a question and trust the answer.</p><p class="mt-auto text-muted"><b class="text-lg text-ink tabular-nums">₹900</b> a month</p></li>
    </ul>
  </div>
</section>
%%
@theme { --color-action: #006d6d; --color-ink: #172323; --color-muted: #4f6164; --color-paper: #f6f9f9; --color-line: #dfe8e8; }
```

- It's a `ul`, because it's a list. Tailwind doesn't care, a screen reader does.
- `flex flex-col` and `mt-auto`: all prices stand on one line, however long the text is.
- On the tablet the third card would stand alone. `sm:max-lg:col-span-2` lets it take the whole row.
- No shadow, no icon. I tried icons. They only said "course" three times.

## 5. The form
```live tw sizes
<section id="book" class="bg-paper px-5 py-14 sm:px-10">
  <form class="mx-auto grid max-w-md gap-5">
    <div><h2 class="text-2xl font-bold tracking-tight text-ink">Come and have a look</h2><p class="mt-2 text-muted">Saturday at four. It costs nothing, and there's tea.</p></div>
    <label class="grid gap-1.5 font-medium text-ink">Your name<input name="name" autocomplete="name" class="min-h-12 rounded-xl border border-gray-400 bg-white px-4 font-normal focus-visible:outline-3 focus-visible:outline-teal-400"></label>
    <label class="grid gap-1.5 font-medium text-ink">Mobile number<input name="phone" type="tel" autocomplete="tel" class="min-h-12 rounded-xl border border-gray-400 bg-white px-4 font-normal focus-visible:outline-3 focus-visible:outline-teal-400"><span class="text-sm font-normal text-muted">We send you the address on WhatsApp. Nothing else.</span></label>
    <button class="min-h-12 rounded-xl bg-action font-semibold text-white">Book my seat</button>
  </form>
</section>
%%
@theme { --color-action: #006d6d; --color-ink: #172323; --color-muted: #4f6164; --color-paper: #f6f9f9; --color-line: #dfe8e8; }
```

- Two fields. I had five. Every field costs you people, so ask: do I need this *today*?
- The sentence below the number answers the fear: "Will they call me every day now?"
- "Book *my* seat" instead of "Submit".

## 6. Then do the checking
1. Pull it from 320 to 1600 pixels.
2. Tab through it. Is the ring there everywhere?
3. Set the longest course name you can think of.
4. Zoom to 200 percent.
5. Squint. Do you see headline and button first?
6. Tomorrow morning, look at it again with fresh eyes, and take *one* thing away.

::: mistake
Starting with the prettiest detail. Three hours for a hover effect, and then the page has no prices. Go through the whole page roughly once, then once more finely. Painters do it like that too.
:::

### A "stupid" question: couldn't AI have built this in a minute?
Yes, something like it. But who would have thrown out the third button? Who would have known that there's tea? You've learnt to *decide*. The typing you may gladly leave to a machine.

## Check yourself
::: ask What comes before the first line of code?
Three questions: who comes, what do they want to know, and which *one* thing should happen?
:::
::: ask How do prices in cards of different heights stand on one line?
Card as `flex flex-col`, price with `mt-auto`.
:::
::: ask Why only two fields in the form?
Every extra field makes some people leave. The rest can be asked on Saturday.
:::
::: ask Interview: how do you go about building a new page?
Goal and visitor first, then content in order, tokens, phone layout, larger screens, states, and checks for keyboard, zoom and long texts.
:::
::: try Build the same page for a yoga studio, a dentist and a cricket club. Same structure, new answers to the three questions.
You'll notice: after the questions, the page nearly designs itself.
:::

::: remember
Three questions, then code. Rough first, then fine. Take one thing away before you send it.
:::
