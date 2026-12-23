# Pictures, Sound and Video
> How diffusion turns noise into pictures, how a prompt steers it, how models see photos and hear speech, and how to use these tools with care.
---
Lie on the grass and look at the clouds. For a while it's only white. Then somebody says "an elephant!", and suddenly you see the trunk. Picture models do exactly this: they look into noise until your words turn up in it.

## From noise to a picture
A text model writes left to right. A picture has no left to right. So picture models use a different idea: begin with pure noise and clean it, a little at a time.

@art noise
{"back":true}
Training goes from right to left: real photos are spoiled step by step. Making goes from left to right.
@end

Why should that work? In training, the model gets a real photo with some noise added, and must guess **which noise** was added. That is easy to check, because we added it ourselves. After millions of photos it is very good at guessing noise.

Now trick it. Give it *only* noise, and say, “there is a picture in here, take the noise away.” It finds one.

::: class
Lie on the grass and look at the clouds. “I can see an elephant!” Nobody drew it. Your brain has seen elephants and finds one in a random shape. A diffusion model does that, and then pushes the cloud a little until everyone can see it.
:::

You can see the step-by-step cleaning in a few lines:

```run
import random

random.seed(1)
picture = [0, 0, 9, 9, 9, 0, 0]
now = [random.uniform(0, 9) for _ in picture]
show = lambda row: "".join(" .:-=+*#%@"[min(9, max(0, round(v)))] for v in row)
print("start |" + show(now) + "|")
for step in range(1, 5):
    now = [v + (p - v) * 0.5 for v, p in zip(now, picture)]
    print(f"step {step}|" + show(now) + "|")
```

We cheated here, because this code knows the picture. A real model has to guess the direction at each step. That guess is all it has learned.

## How your words steer it
“A castle at sunset” must push the cleaning in the right direction. For that, words and pictures need a shared map. A model such as **CLIP** learns one from millions of pictures with captions: the picture of a dog and the words “a dog” are put in the same place.

@art heat
{"side":"","cols":["“a dog”","“a castle”","“a bus”"],"rows":["photo of a dog","photo of a castle","photo of a bus"],"cells":[[0.91,0.12,0.15],[0.1,0.88,0.18],[0.14,0.2,0.9]]}
Invented scores. In training, the pairs on the diagonal are pulled together, and all others are pushed apart.
@end

Now the whole machine:

@art graph
{"nodes":["Your prompt","The seed, a number","Words to meaning","Pure noise, small","Cleaning model, 20 to 50 steps","Decoder: small to large","The picture"],"links":[[0,2,""],[1,3,""],[2,4,"steers"],[3,4,""],[4,5,""],[5,6,""]]}
The cleaning is done on a small, squeezed version, called latent space. That makes it many times cheaper.
@end

| Setting | What it does |
|---|---|
| **Seed** | The starting noise. The same seed and prompt give the same picture again |
| **Steps** | More steps, finer picture, until it hardly changes any more |
| **Guidance** | How strictly it follows your words. Too high looks harsh |
| **Negative prompt** | What you don't want. Not every model has it |

## Prompts for pictures
A picture prompt describes. Say what is there, then how it looks.

| Part | Example |
|---|---|
| Subject | an old bookseller behind a wooden counter |
| Place | a narrow street in Indore, after rain |
| Light | warm lamp light, late evening |
| View | from the side, close, blurred background |
| Style | a photograph, natural colours |

Change one part at a time and keep the seed, so you can see what each word does. Text inside pictures, hands and exact counts (“seven apples”) were weak for a long time. They are much better now, but look twice.

## How a model sees a photo
A **multimodal** model takes pictures as well as words. But a transformer wants a row of tokens. So the photo is cut into squares, called **patches**.

@art patches
{}
Each square becomes a list of numbers, just like a word. From then on, picture pieces and word pieces go through the same attention.
@end

That is why the word “this” in your question can listen to a corner of the photo. And it's why a large photo costs tokens, often hundreds or more.

```python
import base64

photo = base64.b64encode(open("bill.jpg", "rb").read()).decode()
messages = [{"role": "user", "content": [
    {"type": "text", "text": "What is the total on this bill? Reply with the number only."},
    {"type": "image_url", "image_url": {"url": f"data:image/jpeg;base64,{photo}"}},
]}]
```

Send this with a model that can see. It is good at reading bills, explaining charts and describing scenes. It is weaker at measuring, at counting many small things and at tiny print.

::: mistake
Believing a number just because it was read from a photo. 8 and 3, or 1 and 7, get mixed up. If money depends on it, check that the items add up to the total.
:::

## Hearing and speaking
Two jobs, two kinds of model.

@art sound
{}
Speech to text: the wave is cut into short pieces, and a transformer turns them into words.
@end

- **Speech to text** (STT), such as Whisper. It copes with accents and mixed Hindi and English. In silence it sometimes invents words, so cut silence off first.
- **Text to speech** (TTS). It makes the sound of a voice reading your text. The good ones pause and stress like people.

Put the two around an LLM, and you have a voice assistant:

@art talk
{"who":["You","Ears: STT","Brain: LLM","Mouth: TTS"],"says":[[0,1,"you speak"],[1,2,"your words"],[2,3,"reply, as text"],[3,0,"you hear it"]]}
This is how the speaking coach on this site works. Each stop takes time, so every one of them must be quick.
@end

Because the brain only gets *text*, it can't hear your tone or your pauses. Newer models take sound in and give sound out directly. They are quicker and hear *how* you said something, but they are harder to check and often dearer.

### What makes a voice feel natural
Between people, the gap between one speaker and the next is about a fifth of a second. Above one second, it feels like a bad phone line.

```run
steps = {"notice you stopped": 500, "speech to text": 250, "first words of the LLM": 400, "first sound": 150}
total = 0
for name, ms in steps.items():
    total += ms
    print(f"{name:<24}{ms:>5} ms   so far {total}")
print("Start speaking after the first sentence, not after the whole answer.")
```

These are typical sizes, not a measurement. The trick in the last line saves more than any faster model.

## Video
A video is many pictures that must *agree* with each other. The shirt has to stay blue when the man turns round. So a video model cleans all frames together, with patches that go through time as well.

That is heavy, so clips are usually short, and long films are stitched together. Look for things that melt, appear or pass through each other. The model has seen the world, but it doesn't have the laws of physics.

## With care
These tools can copy a face or a voice. So:

1. **Ask first.** Never make a picture, voice or video of a real person without their permission.
2. **Say so.** Mark made pictures as made. Some tools put in a hidden mark, or a record called Content Credentials.
3. **Mind the rights.** Who owns the result, and what was learned from, is still argued in courts. Don't copy a living artist's style for a client.
4. **Doubt what you see.** A voice on the phone that sounds like your brother and asks for money may be a machine. Hang up and call him back.

::: remember
Diffusion: learn to remove noise, then start from nothing but noise. Seeing: cut the photo into squares and read them like words.
:::

### A "stupid" question: why do the hands look so strange?
Hands are small in photos, always bent differently, half hidden. The model knows roughly what a hand looks like, but doesn't count. It has become much better. Look anyway.

## Check yourself
::: ask Why is the model trained on spoiled photos?
Because we know exactly which noise was added, so every guess can be checked without a person. Once it can remove noise, it can start from pure noise.
:::
::: ask What does the seed do, and when is it useful?
It decides the starting noise. Keep it the same while you change one word in the prompt, and you can see what that word does.
:::
::: try Put a photo of a shop's bill into a chatbot that can see. Ask for the items as a table, and for the total. Then add the items yourself.
If the sum doesn't match, find the digit that was misread. Now you know why the check matters.
:::
