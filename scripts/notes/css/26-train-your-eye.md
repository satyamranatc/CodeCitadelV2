# Train Your Eye: One Page, Eight Steps
part: Stage 4: Design taste
> We take an ugly page and change one thing at a time, until it looks like a professional made it.
---
## Nobody is born with it
"I'm a developer, I have no eye for design." I hear it in every batch. It's as true as "I have no ear for English" in the first week of a course.

Taste is comparing. You look at two things, decide which is better, and say why. After a thousand times you no longer need the why. In this chapter we do it eight times with one page. It has the same words from beginning to end, so you see exactly what each step brings.

Here is the patient. Look at it for ten seconds and write down everything that disturbs you:

```live
<main><h1>WELCOME TO BRIGHT MINDS ACADEMY!!!</h1><p>We offer the best courses in Indore for students and working people. Learn Python, Web Development and Data in small batches with good teachers. Join today and change your life.</p><button>CLICK HERE</button><button>CONTACT US</button><div class="c"><h2>Python</h2><p>12 weeks</p><p>Rs. 1500/month</p></div><div class="c"><h2>Web Development</h2><p>16 weeks</p><p>Rs. 2000/month</p></div></main>
%%
body { background: linear-gradient(90deg, #ffe600, #ff8a00); font-family: "Times New Roman", serif; text-align: center; margin: 6px; }
h1 { color: #e00000; text-shadow: 2px 2px 3px #333; }
p { color: #0020c0; }
button { background: #00c000; color: yellow; border: 3px solid black; border-radius: 20px; padding: 3px 10px; margin: 2px; }
.c { background: #ffb3de; border: 4px double purple; box-shadow: 5px 5px 5px black; margin: 6px; padding: 2px; }
```

How many did you find? Let's go. The order matters: **first structure, then colour, last decoration.** Beginners do it the other way round.

## Step 1: take everything off
```live
<main><h1>Welcome to Bright Minds Academy</h1><p>We offer the best courses in Indore for students and working people. Learn Python, Web Development and Data in small batches with good teachers. Join today and change your life.</p><button>Click here</button><button>Contact us</button><div class="c"><h2>Python</h2><p>12 weeks</p><p>Rs. 1500/month</p></div><div class="c"><h2>Web Development</h2><p>16 weeks</p><p>Rs. 2000/month</p></div></main>
%%
body { background: white; color: #172323; }
```

No colour, no shadow, no exclamation marks. It isn't pretty yet. But it's *quiet*, and in the quiet you hear what's wrong. When a page of yours doesn't work, always go back to this point.

## Step 2: say something
The words are the design too. "Welcome" says nothing. "The best" says everyone. "Click here" says: I don't know either.

| Before | After | Why |
|---|---|---|
| Welcome to Bright Minds Academy | Learn to code after work | What do *I* get? |
| We offer the best courses... | Small evening batches in Indore. Eight people, one teacher who answers. | Facts, not praise |
| Click here | Book a free class | What happens next |
| Rs. 1500/month | ₹1,500 a month | The way people write it |

From here on, we use the new words.

## Step 3: hierarchy
```live
<main><h1>Learn to code after work</h1><p class="lead">Small evening batches in Indore. Eight people, one teacher who answers.</p><button>Book a free class</button><button class="q">Call us</button><div class="c"><h2>Python</h2><p>12 weeks</p><p>₹1,500 a month</p></div><div class="c"><h2>Web development</h2><p>16 weeks</p><p>₹2,000 a month</p></div></main>
%%
h1 { font-size: 2.5rem; line-height: 1.08; letter-spacing: -0.03em; }
.lead { font-size: 1.125rem; }
h2 { font-size: 1.125rem; }
```

One voice begins. The headline is more than twice as large as the text, and everything else is small. Squint: what do you see? The headline. Right.

## Step 4: room
```live
<main><h1>Learn to code after work</h1><p class="lead">Small evening batches in Indore. Eight people, one teacher who answers.</p><button>Book a free class</button><button class="q">Call us</button><div class="cs"><div class="c"><h2>Python</h2><p>12 weeks</p><p>₹1,500 a month</p></div><div class="c"><h2>Web development</h2><p>16 weeks</p><p>₹2,000 a month</p></div></div></main>
%%
main { max-width: 640px; margin: 0 auto; padding: 32px 8px; }
h1, h2, p { margin: 0; }
h1 { font-size: 2.5rem; line-height: 1.08; letter-spacing: -0.03em; max-width: 12ch; }
.lead { font-size: 1.125rem; margin: 16px 0 24px; max-width: 36ch; }
button { margin-right: 8px; }
.cs { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 56px; }
h2 { font-size: 1.125rem; margin-bottom: 4px; }
```

No colour yet, no line, and already two clear groups. Compare it with step 3. This step usually brings the most, and it's the one people skip.

## Step 5: quiet the second row
```live
<main><h1>Learn to code after work</h1><p class="lead">Small evening batches in Indore. Eight people, one teacher who answers.</p><button>Book a free class</button><button class="q">Call us</button><div class="cs"><div class="c"><h2>Python</h2><p>12 weeks</p><p>₹1,500 a month</p></div><div class="c"><h2>Web development</h2><p>16 weeks</p><p>₹2,000 a month</p></div></div></main>
%%
body { color: #172323; }
main { max-width: 640px; margin: 0 auto; padding: 32px 8px; }
h1, h2, p { margin: 0; }
h1 { font-size: 2.5rem; line-height: 1.08; letter-spacing: -0.03em; max-width: 12ch; }
.lead { font-size: 1.125rem; margin: 16px 0 24px; max-width: 36ch; color: #4b5e63; }
button { font: inherit; font-weight: 600; min-height: 46px; padding: 0 20px; border-radius: 11px; border: 0; background: #172323; color: white; margin: 0 8px 8px 0; }
.q { background: none; color: #172323; }
.cs { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 48px; }
.c { border: 1px solid #dfe7e8; border-radius: 16px; padding: 20px; }
h2 { font-size: 1.125rem; margin-bottom: 4px; }
.c p { color: #5b6b6b; font-size: 0.9375rem; }
```

Two greys and one line. One button is solid, the other is only a word. Without a single colour, this page could go online. Remember this: **if it doesn't work in grey, colour won't save it.**

## Step 6: one colour, at one place
```live
<main><h1>Learn to code after work</h1><p class="lead">Small evening batches in Indore. Eight people, one teacher who answers.</p><button>Book a free class</button><button class="q">Call us</button><div class="cs"><div class="c"><h2>Python</h2><p>12 weeks</p><p>₹1,500 a month</p></div><div class="c"><h2>Web development</h2><p>16 weeks</p><p>₹2,000 a month</p></div></div></main>
%%
body { color: #172323; background: #fbfdfd; }
main { max-width: 640px; margin: 0 auto; padding: 32px 8px; }
h1, h2, p { margin: 0; }
h1 { font-size: 2.5rem; line-height: 1.08; letter-spacing: -0.03em; max-width: 12ch; }
.lead { font-size: 1.125rem; margin: 16px 0 24px; max-width: 36ch; color: #4b5e63; }
button { font: inherit; font-weight: 600; min-height: 46px; padding: 0 20px; border-radius: 11px; border: 0; background: #006d6d; color: white; margin: 0 8px 8px 0; }
.q { background: none; color: #006d6d; }
.cs { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 48px; }
.c { background: white; border: 1px solid #dfe9e9; border-radius: 16px; padding: 20px; }
h2 { font-size: 1.125rem; margin-bottom: 4px; }
.c p { color: #5b6b6b; font-size: 0.9375rem; }
```

Teal only where you can *do* something. And a drop of it in the ground and in the greys.

## Step 7: let the content breathe differently
Two equal lines under each heading. Which fact is important? The price. The duration is an extra:

```live
<main><h1>Learn to code after work</h1><p class="lead">Small evening batches in Indore. Eight people, one teacher who answers.</p><button>Book a free class</button><button class="q">Call us</button><div class="cs"><a class="c"><small>12 weeks</small><h2>Python</h2><p><b>₹1,500</b> a month</p></a><a class="c"><small>16 weeks</small><h2>Web development</h2><p><b>₹2,000</b> a month</p></a></div></main>
%%
body { color: #172323; background: #fbfdfd; }
main { max-width: 640px; margin: 0 auto; padding: 32px 8px; }
h1, h2, p { margin: 0; }
h1 { font-size: clamp(2.25rem, 1.6rem + 3vw, 3.25rem); line-height: 1.05; letter-spacing: -0.035em; max-width: 12ch; text-wrap: balance; }
.lead { font-size: 1.125rem; margin: 16px 0 24px; max-width: 36ch; color: #4b5e63; }
button { font: inherit; font-weight: 600; min-height: 46px; padding: 0 20px; border-radius: 11px; border: 0; background: #006d6d; color: white; margin: 0 8px 8px 0; cursor: pointer; }
.q { background: none; color: #006d6d; }
.cs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 16px; margin-top: 48px; }
.c { background: white; border: 1px solid #dfe9e9; border-radius: 16px; padding: 20px; display: flex; flex-direction: column; }
small { color: #5b6b6b; font-size: 0.875rem; }
h2 { font-size: 1.25rem; line-height: 1.2; letter-spacing: -0.01em; margin: 2px 0 28px; }
.c p { color: #5b6b6b; margin-top: auto; } .c b { color: #172323; font-size: 1.125rem; }
```

## Step 8: the last five percent
```live
<main><h1>Learn to code after work</h1><p class="lead">Small evening batches in Indore. Eight people, one teacher who answers.</p><button>Book a free class</button><button class="q">Call us</button><div class="cs"><a class="c" href="#p"><small>12 weeks</small><h2>Python</h2><p><b>₹1,500</b> a month</p></a><a class="c" href="#w"><small>16 weeks</small><h2>Web development</h2><p><b>₹2,000</b> a month</p></a></div></main>
%%
body { color: #172323; background: #fbfdfd; }
main { max-width: 640px; margin: 0 auto; padding: 32px 8px; }
h1, h2, p { margin: 0; }
h1 { font-size: clamp(2.25rem, 1.6rem + 3vw, 3.25rem); line-height: 1.05; letter-spacing: -0.035em; max-width: 12ch; text-wrap: balance; }
.lead { font-size: 1.125rem; margin: 16px 0 24px; max-width: 36ch; color: #4b5e63; text-wrap: pretty; }
button { font: inherit; font-weight: 600; min-height: 46px; padding: 0 20px; border-radius: 11px; border: 0; background: #006d6d; color: white; margin: 0 8px 8px 0; cursor: pointer; transition: background-color 0.15s, scale 0.15s; }
button:hover { background: #005555; } button:active { scale: 0.98; }
.q { background: none; color: #006d6d; } .q:hover { background: #e8f2f2; }
:is(button, .c):focus-visible { outline: 3px solid #7fc4c4; outline-offset: 3px; }
.cs { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(200px, 100%), 1fr)); gap: 16px; margin-top: 48px; }
.c { background: white; border: 1px solid #dfe9e9; border-radius: 16px; padding: 20px; display: flex; flex-direction: column; color: inherit; text-decoration: none; transition: border-color 0.2s, box-shadow 0.2s, translate 0.2s ease-out; }
.c:hover { border-color: #a9cfcf; box-shadow: 0 1px 2px rgb(10 50 50 / 0.06), 0 14px 30px rgb(10 50 50 / 0.09); translate: 0 -2px; }
small { color: #5b6b6b; font-size: 0.875rem; }
h2 { font-size: 1.25rem; line-height: 1.2; letter-spacing: -0.01em; margin: 2px 0 28px; }
.c p { color: #5b6b6b; margin-top: auto; } .c b { color: #172323; font-size: 1.125rem; font-variant-numeric: tabular-nums; }
```

Hover, focus, press. Nobody will praise you for it. They'll only say: "It feels good."

Now scroll up to the patient. It's the same page.

## The order, on one card
@art flow
{"items":[["1. Take everything off","Black on white"],["2. Words","Say something true"],["3. Hierarchy","What first?"],["4. Room","Who belongs to whom?"],["5. Quiet the rest","Greys, one line"],["6. One colour","Only for doing"],["7. Content","Which fact is the star?"],["8. States","Hover, focus, press"]]}
Whenever you're stuck, go back three steps and not one forward.
@end

::: class
Michelangelo is said to have told people that the figure was already in the stone, he only took away what was too much. Whether he really said it, nobody knows. But six of our eight steps took something away.
:::

::: mistake
When it doesn't look good, adding something: a gradient, an icon, a shadow. It's like putting more salt into food that's already burnt. Ask first: what can go?
:::

### A "stupid" question: how long until I have a good eye?
If you compare two pages every day and write down three reasons, about two months until others notice. It's less than you need for a driving licence.

## Check yourself
::: ask Why does colour only come in step 6?
Because it covers mistakes in the structure. If the page works in grey, colour makes it better. If it doesn't, colour only makes it louder.
:::
::: ask Which step usually brings the most?
Room. And hierarchy before it.
:::
::: ask What do you do when you're stuck?
Go back to an earlier step, often to black on white, and take something away.
:::
::: ask Interview: how do you improve a design that "somehow doesn't look good"?
In a fixed order: content, hierarchy, spacing, then greys, then one accent, then states. I change one thing at a time and compare before and after.
:::
::: try Find an ugly page of a shop near you, and take it through the eight steps.
Keep a picture of each step. That row of eight pictures is worth more in your portfolio than three finished pages, because it shows how you *think*.
:::

::: remember
First structure, then colour, last decoration. If it doesn't work in grey, colour won't save it. When in doubt, take away.
:::
