# Aethria in your room: how the AR experience works

This guide explains what was built, which technology it uses, what came from CodeCitadel, and what each part of the code does.

**Pages:** `/aethria` (for everyone) and `/companion` (after signing in, [section 17](#17-aethria-in-person-companion))
**Status (25 December 2026):** automated tests and the production build pass. The AR code was run in a simulated room, not yet confirmed on a real phone.

## Contents

1. [The idea](#1-the-idea)
2. [Tech stack](#2-tech-stack)
3. [What came from CodeCitadel](#3-what-came-from-codecitadel)
4. [How it was built, step by step](#4-how-it-was-built-step-by-step)
5. [How the files connect](#5-how-the-files-connect)
6. [Code: the shape](#6-code-the-shape-aethria-shapets)
7. [Code: the movements](#7-code-the-movements-aethria-actsts)
8. [Code: the 3D body](#8-code-the-3d-body-aethria-bodyts)
9. [Code: the room](#9-code-the-room-aethria-roomts)
10. [Code: the interface](#10-code-the-interface-aethria-artsx)
11. [Changes to existing files](#11-changes-to-existing-files)
12. [Run it](#12-run-it)
13. [Testing](#13-testing)
14. [Limits](#14-limits)
15. [Change it yourself](#15-change-it-yourself)
16. [Words to know](#16-words-to-know)
17. [Aethria in person](#17-aethria-in-person-companion)

---

## 1. The idea

**The problem:** a 3D model on a web page still feels like a picture. We want the visitor to feel that Aethria is *in the room*.

Think of a guest who visits your home. You believe they are there because they stand on your floor, cast a shadow, go behind the sofa, and look at you when you speak. The code copies each of those signs:

| What a real guest does | What the code does |
| --- | --- |
| Stands on the floor | **Hit test** finds a real, level surface |
| Stays there when you walk around | **Anchor** fixes the spot in the room |
| Has a shadow | Shadow map, plus a dark patch under the feet |
| Is lit by your lamp | **Light estimation** reads the room's light |
| Goes behind furniture | **Depth sensing** hides the covered parts |
| Looks at you | Eyes, then body, then feet turn to the phone |
| Comes in through a door | A portal opens in the floor and it jumps out |

## 2. Tech stack

**No package was added.** Everything was already in the project or in the browser.

| Technology | Used for | Why this one |
| --- | --- | --- |
| **Next.js 16** (App Router) | The `/aethria` page | The project already uses it |
| **React 19** | Buttons, messages, screens | Good for interface state, not for 60 changes a second |
| **TypeScript** | All code | Finds mistakes before the browser does |
| **Three.js** | 3D shapes, materials, light, shadows | Already used by the landing page's castle, and it supports WebXR |
| **WebXR** | Real AR in Chrome on Android | Built into the browser, so there is no app to install |
| **GLSL shaders** | The portal, the glowing edges, hiding behind furniture | These effects need code that runs for every pixel |
| **getUserMedia + DeviceOrientation** | Phones without WebXR | Gives a camera picture and the phone's direction |
| **Web Audio** (`chime.ts`) | Small sounds | The project's own sound kit, no audio files |
| **Tailwind CSS 4** | Styling | The project's design system |
| **qrcode** | QR for people on a computer | Already used for certificates |
| **Vitest** | Tests | Already used by the project |

### WebXR features asked for

| Feature | Needed? | Without it |
| --- | --- | --- |
| `hit-test` | **Yes** | AR does not start, and the page offers camera mode |
| `dom-overlay` | Optional | Our buttons don't show over the camera, but a tap can still place Aethria |
| `anchors` | Optional | The spot may slide a little |
| `light-estimation` | Optional | A pleasant fixed light |
| `depth-sensing` | Optional | Aethria is always drawn in front of furniture |

## 3. What came from CodeCitadel

The project had **no 3D model** of Aethria, only a drawing in code and a logo picture. So the 3D character was made from the existing one.

| Taken from | What was used |
| --- | --- |
| `src/components/aethria-mascot.tsx` | The SVG body outline, face, blush, boots, ribbon, arms, halo and star. Moods such as hop, spin, love, wink, dizzy and sleep inspired the 3D movements. |
| `public/aethria.jpg` | The feel of cut crystal: flat sides, violet to sky blue, a flowing ribbon |
| `src/lib/aethria-fun.ts` | Many spoken lines (`SAYS`, `REACTS`), so it has the same personality |
| `src/components/chime.ts` | All sounds, and the visitor's saved sound on/off choice |
| `src/components/citadel-scene.ts` | The way of working with Three.js: load it late, and free the memory at the end |
| `DESIGN.md` and `globals.css` | Colours, fonts, 44 px buttons, simple English |
| `ui.tsx`, `icons.tsx`, `link.tsx`, `seo.tsx` | Ready-made buttons, icons, links and page information |
| Landing page commits | Aethria already "arrived" at the castle. Here it arrives in your room. |

**New for AR:** the 3D body, the movement system, the portal, the room and light code, finger controls, and the lines in `ROOM_SAYS`.

## 4. How it was built, step by step

1. **Looked first.** Read the project rules, the mascot and the castle scene. Found there was no 3D file.
2. **Ran the checks before changing anything.** 913 tests passed, so any later failure would be ours.
3. **Moved the drawing into 3D numbers.** The SVG outline became a list of widths and heights.
4. **Wrote the sums separately** from Three.js, so they can be tested without a phone.
5. **Built the body** in code: crystal, ribbon, arms, face, crown and boots.
6. **Wrote the movements** as small functions of time.
7. **Wrote the room:** floor, fingers, light, shadow, portal and behaviour.
8. **Added the interface and the fallbacks.**
9. **Tested with a pretend AR phone**, a script that imitated a room with a floor, a wall and a box.
10. **Fixed what that showed.** For example, Aethria first walked off the box straight through the air. Now it finds the real surface under the finger and jumps down.

## 5. How the files connect

```text
Visitor opens /aethria
        |
        v
src/app/aethria/page.tsx          makes the page and the QR code
        |
        v
src/components/aethria-ar.tsx     React: buttons, messages, screens
        |   ^
  asks  |   | tells what changed ("Seen")
        v   |
src/components/aethria-room.ts    the engine: camera, floor, fingers, light, behaviour
        |            \
        v             v
aethria-body.ts     aethria-acts.ts      how it moves and what it says
the 3D body              |
        \                v
         ----->  aethria-shape.ts        pure sums: outline, touch, pinch, walk
```

| File | Lines (about) | Job |
| --- | --- | --- |
| `src/lib/aethria-shape.ts` | 80 | Shape and finger sums |
| `src/lib/aethria-acts.ts` | 80 | Poses, movements, words |
| `src/components/aethria-body.ts` | 160 | The 3D body |
| `src/components/aethria-room.ts` | 340 | The engine |
| `src/components/aethria-ar.tsx` | 100 | The interface |
| `src/app/aethria/page.tsx` | 20 | The page and QR |
| `src/lib/lan.ts` | 4 | The computer's network address, for testing |
| `tests/aethria-room.test.ts` | 45 | Tests |

**Why React does not run the animation:** Aethria changes about 60 times a second. If React handled that, it would redraw the interface each time. So the engine changes Three.js directly, and tells React only when a message or screen must change.

## 6. Code: the shape (`aethria-shape.ts`)

This file contains only maths. It does not know about Three.js or the screen.

### Units

One unit is 100 units of the drawing. The floor is `y = 0`, and Aethria looks along `+z`.

```ts
export const TALL = 1.2;                                     // floor to star
export const SIZE = { least: 0.15, usual: 0.7, most: 2.4 };  // in metres
```

To make it 0.7 m tall, everything is scaled by `0.7 / 1.2`.

### The body

- **`OUTLINE`** is the side of the body as `[half width, height]` points, from the tip to the base. Imagine a potter's profile: turn it around, and you get a solid.
- **`halfWidth(y)`** gives half the width at any height.
- **`reach(angle)`** makes it a crystal and not a cone. It describes eight flat sides that meet in soft edges.
- **`front(x, y)`** finds the depth of the front surface, so the eyes sit *on* the crystal and don't float.

### Touch

- **`touched(from, way)`** draws an imaginary egg around the body and checks whether the finger's ray meets it. An egg is much cheaper to test than thousands of triangles, and easier to tap.
- **`partAt(point)`** says whether that was the star, an eye or the belly.
- **`floorHit(...)`** finds where a ray meets a level floor.

```ts
const t = (y - from[1]) / way[1];   // how far along the ray the floor is
```

### Two fingers

```ts
grow: after / before     // fingers twice as far apart: twice as big
turn: -(angle after - angle before)
```

The minus sign is there because the screen's y goes down, while the room's y goes up.

### The best way for each device

```ts
wayFor(can) => can.xr ? "xr" : can.camera && can.phone ? "camera" : "studio"
```

## 7. Code: the movements (`aethria-acts.ts`)

### A pose

A `Pose` is a photo of the body at one moment: height, squash, lean, hands, eyes, mouth and feet. An animation is many poses, one after another.

### Standing still is never still

`resting(s)` uses slow waves for breathing, swaying and drifting hands:

```ts
squash: 0.012 * sin(s * 1.9)   // breathing
roll:   0.022 * sin(s * 0.83)  // weight from foot to foot
```

The speeds don't match, so the combined movement does not seem to repeat.

### An act

Each act has a length and a function that changes the resting pose:

```ts
wave: { long: 2.6, play: (t, p) => {
  p.right = [0.6 + 0.11 * sin(t * 11), 0.8 + 0.02 * cos(t * 11), 0.14];
  p.mouth = "open";
  if (t > 1.1) p.eyes = "happy";
} }
```

`t` is the seconds since it began. `sin(t * 11)` moves the hand quickly from side to side.

**Squash and stretch** is an old cartoon rule: a body flattens before a jump and when it lands. That is what gives Aethria weight.

### The arrival

| Seconds | What happens |
| --- | --- |
| 0 to 0.75 | The portal opens. Aethria is still under the floor. |
| 0.75 to 1.75 | It jumps out, spinning |
| 1.75 | It lands and squashes |
| 2.2 to 4.7 | It looks left and right, then finds you |
| 5.2 | It waves and speaks |

### The lists

- `ASKS`: the buttons
- `ALONE`: what it does by itself
- `ROOM_SAYS`: what it says only in AR

## 8. Code: the 3D body (`aethria-body.ts`)

| Part | How it is made |
| --- | --- |
| Crystal body | `crystal()` joins rings of points into triangles and gives each point a colour |
| Ribbon and arms | `softTube()`, a tube whose path is laid again every frame |
| Eyes | Flattened balls, with pupils that slide over the surface |
| Mouth | Four ready shapes. Only one is visible at a time. |
| Star and hearts | Flat shapes given thickness (`ExtrudeGeometry`) |
| Halo | A ring (`TorusGeometry`) |

**Why the arms are tubes and not bones:** the code gives only a hand position, and a curve is drawn from the shoulder to it. One number moves the whole arm, and it bends like the ribbon in the drawing.

### The crystal look

`MeshPhysicalMaterial` gives a polished clear coat and a slight rainbow (`iridescence`). A few extra shader lines make the edges glow:

```glsl
float rim = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 2.6);
```

Where the surface turns away from you, `rim` gets larger and more light is added.

**It is real glass where the camera's picture can be read** (on the page, in camera mode and in the mirror). `transmission`, `ior` and `dispersion` bend what is behind it and split the light a little, and splinters of light float inside. In real AR, Chrome keeps the camera's picture to itself, so there the crystal is polished stone.

### Hiding behind furniture

`roomy()` adds one question to the materials of the body and its shadows, for every pixel:

> Is something real closer to the camera than I am? If yes, don't draw me.

The phone's depth picture gives the real distance, and `gl_FragCoord.w` gives Aethria's. A fine grain makes the edge look softer.

### `take(pose)`

This is the one function that puts a pose on the body. It moves the feet, arms, ribbon, crown, eyes and mouth, and it also blinks.

## 9. Code: the room (`aethria-room.ts`)

`openRoom()` creates everything and returns these functions: `enterXR`, `enterCamera`, `leave`, `ask`, `again`, `comeHere`, plus `dispose` for cleaning up.

### Phases

```text
stage ---> search ---> aim ---> here
(page)    (find the   (ring    (in the
           floor)      shown)    room)
              ^                    |
              '---- "New spot" ----'
```

### Real AR: `enterXR()` and `sense()`

`enterXR()` asks Chrome for an `immersive-ar` session. Then `sense()` runs on every frame:

1. Checks that the phone still knows where it is. If not, a message asks to move slowly.
2. Reads the depth picture (`measure()`).
3. Asks what surface is in the middle of the screen. Only level ones count, so walls are refused.
4. Asks what surface is under the finger.
5. Sets an anchor after placing, carrying or walking.
6. If the phone corrects its idea of the room, moves Aethria by the same amount.

### Camera mode: `enterCamera()`

For phones without WebXR. The rear camera is shown behind a clear canvas, and `felt()` turns the 3D camera with the phone. It assumes the phone is 1.35 m above the floor (`HEIGHT`). `readLight()` shrinks the picture to 8 × 8 pixels in the phone's memory to see how bright the room is.

### Fingers: `down()`, `move()`, `up()`

| Finger | Result | Code |
| --- | --- | --- |
| Tap Aethria | Reacts by body part | `poke()` |
| Six quick taps | Gets dizzy | `poke()` |
| Hold | Hug | timer in `down()` |
| Drag Aethria | Carries it | `held` |
| Drag beside it | Turns it (in AR) | `yawTo` |
| Two fingers | Resize and turn | `pinch()` |
| Tap the floor | Walks there | `go()` |

Two small details:

- A finger must move 9 pixels before it is a drag, because no tap is perfectly still.
- A twist counts only after about 8 degrees, because fingers always turn a little while pinching.

### Light: `lights()`

In AR, the sun takes its colour, strength and direction from the room. It never sinks below about 35 degrees, or the shadow would cross the whole floor. In real AR the *reflections* on the crystal still come from a studio setting. In camera mode and the mirror, `aethria-magic.ts` makes them from the camera's picture about once a second.

### On the floor

- `shade`: the real shadow
- `touch`: a dark patch where the feet meet the floor, which stops the "floating" look
- `glow`: a little violet from the crystal
- `gate`: the portal. It is a flat disc that draws rings at several depths, so it looks like a well.

A clipping plane hides everything below the floor. That is why Aethria seems to rise *through* it.

### Behaviour: `mind()`

| Situation | Reaction |
| --- | --- |
| You come very close | Gets shy |
| You go far away | Waves and calls you |
| It was out of view and you return | "There you are!" |
| Nothing happens for 5 to 12 seconds | Does something by itself |
| Quiet for 50 seconds | Falls asleep |

It wanders by itself only on the floor, never on a table.

### One frame: `frame()`

```text
read the phone -> move Aethria -> resting pose -> add the act
-> look at the visitor -> pose the body -> shadows and light -> bubble -> draw
```

**`damp()`** is used everywhere. It moves a value part of the way to its goal on each frame, like a door with a soft closer. It uses the time passed, so slow and fast phones behave alike.

## 10. Code: the interface (`aethria-ar.tsx`)

1. `ableTo()` asks what the device can do.
2. The page shows its words at once, and loads the large Three.js code afterwards:

   ```ts
   import("./aethria-room").then(({ openRoom }) => { ... })
   ```

3. `open()` starts AR or the camera when the button is pressed. Browsers allow this only after a real tap.
4. If it fails, the visitor gets a plain message and, where possible, camera mode.
5. `HINTS` shows four short tips after Aethria is placed.

The canvas and the interface are separate layers. In AR, Chrome shows the camera, then Aethria, then our interface (the `dom-overlay`).

### Fallbacks

| Device | Experience |
| --- | --- |
| Android with AR, in Chrome | Full AR |
| iPhone and other phones | Camera mode |
| Computer | 3D stage and QR code |
| No WebGL | The original 2D Aethria |
| "Reduce motion" is on | Calmer, with far fewer movements by itself |

### The page and QR (`page.tsx`)

On the live site, the QR holds `APP_BASE_URL`. While developing, it holds your computer's network address from `lan.ts`.

## 11. Changes to existing files

| File | Change |
| --- | --- |
| `src/app/(public)/page.tsx` | A button in "Meet Aethria" |
| `src/app/globals.css` | The small moving-phone animation |
| `src/app/sitemap.ts` | `/aethria`, so Google can find it |
| `src/proxy.ts` | Skips the sign-in check for this public page |
| `next.config.ts` | Allows phones on your network, only while developing |
| `package.json` | The `dev:phone` command |
| `.gitignore` | Keeps the test certificate out of git |
| `tests/proxy.test.ts` | Checks the new public page |
| `README.md` | Short notes |

## 12. Run it

On a computer only:

```bash
npm run dev
```

Open `http://localhost:3000/aethria`.

With a phone on the same Wi-Fi:

```bash
npm run dev:phone
```

1. Open `https://localhost:3000/aethria` on the computer.
2. Choose **Advanced**, then **Proceed**. The certificate is home-made, so Chrome warns you.
3. Scan the QR code with the phone and open it in Chrome.
4. Accept the same warning, then tap **Let Aethria in**.

**Why https?** Browsers give the camera and AR only to secure pages. `localhost` is the one exception, and to a phone, your laptop is not `localhost`.

**Common problems**

| Problem | Reason |
| --- | --- |
| "Another next dev server is already running" | One is already open. Use it, or stop it first. |
| The phone can't open the page | Different Wi-Fi, or the network blocks devices from seeing each other |
| "This phone can't measure a room" | Chrome reports no AR. Check Google Play Services for AR. |
| The ring doesn't appear | Shiny, plain or dark floor. Add light and move slowly. |
| The QR opens an old address | Your IP changed. Restart the server. |
| The certificate file is missing | It is not in git. The README has the command to make one. |

## 13. Testing

```bash
npm test
```

`tests/aethria-room.test.ts` checks that:

- the outline is closed and the face lies on the surface
- touch, pinch and floor sums are right
- every movement gives sensible numbers
- only the arrival goes below the floor
- each kind of device gets the right mode

The simulated AR phone was a temporary tool and is not in the project. It checked placing, carrying, resizing, walking, hiding behind a box, lost tracking and leaving.

**Still to check on a real phone:** speed, heat, how strong the light and shadow look, how clean the edges behind furniture are, and the live picture in camera mode.

## 14. Limits

- WebXR AR does not work in Safari on iPhone. Camera mode stays in place when you *turn*, not when you *walk*.
- Hiding behind furniture needs a phone that measures depth, and its edges are never perfect.
- In real AR, reflections are from a studio setting. In camera mode and the mirror they come from the camera's picture.
- Aethria is a polished cartoon character, not a photorealistic one.
- The camera picture is not sent or saved by this feature.

## 15. Change it yourself

**Say something new.** Add a line to `ROOM_SAYS` in `aethria-acts.ts`:

```ts
hello: ["Oh! So this is your room.", "Namaste! Chai ready hai?"],
```

**Change the first size.** In `aethria-shape.ts`, set `usual: 1` for one metre.

**Add a movement with a button:**

```ts
// 1. In ACTS
nod: { long: 1.5, play: (t, p) => { p.pitch += 0.12 * Math.sin(t * 12); } },

// 2. In ASKS
["nod", "Nod"],

// 3. In ROOM_SAYS, because a test expects words for every button
nod: ["Yes. Exactly."],
```

**Common mistake:** writing `p.pitch = ...` in place of `p.pitch += ...`. With `=`, you throw away the breathing underneath, and Aethria looks stiff.

**Practice:** add a "Bow" that leans forward slowly and comes back. Hint: `smooth(t, 0, 0.6)` goes gently from 0 to 1. Look at how `curious` does it.

## 16. Words to know

| Word | Meaning |
| --- | --- |
| **AR** | Digital things shown in the real world through a camera |
| **WebXR** | The browser's own way to do AR and VR |
| **Hit test** | "What real surface is in this direction?" |
| **Anchor** | A pin in the real room |
| **Occlusion** | A near thing covering a far thing |
| **Shader** | A tiny program that runs for every pixel |
| **Ray** | An imaginary straight line, here from the camera through your finger |
| **Frame** | One picture of the animation |
| **Yaw, pitch, roll** | Turn left and right, nod, tilt sideways |
| **Fallback** | The next best thing when the best is not available |

## 17. Aethria in person (`/companion`)

Everyone who is signed in finds **Aethria** in the sidebar. It stands beside them in their own camera picture, hears them, answers out loud, teaches, asks questions and plays. The body, the movements and the room are the same code as above.

### One turn of a talk

```text
microphone --> /api/aethria/talk --> Whisper --> line 1: what was heard
                                       |
                                       v
                       our rules + Notes chapter + AI --> line 2: words, a movement, a board, a question
                                       |
                                       v
             /api/aethria/voice --> voice in two pieces --> the mouth moves with the loudness
```

| File | Job |
| --- | --- |
| `src/app/(app)/companion/page.tsx` | The page. It is closed during an exam. |
| `src/components/companion.tsx` | The screen, the talk, signs by hand, the photo |
| `src/components/companion-play.tsx` | Finger quiz, catch the words, copy me, drawing in the air, holding Aethria |
| `src/components/use-aethria-voice.ts` | The voice, and the browser's own voice when that can't be had |
| `src/components/aethria-sight.ts`, `aethria-eyes.ts`, `aethria-eyes-worker.ts` | Hands, face, body and outline, found by MediaPipe in a worker so the page stays smooth |
| `src/components/aethria-magic.ts` | Glass, reflections, light in the air, hiding behind the person, the halo |
| `src/lib/sight.ts` | Sums only: counting fingers, a pinch, a nod, which way arms point |
| `src/lib/companion.ts` | Modes, topics, quiz questions, first words |
| `src/server/companion.ts` | The AI: rules, limits, safety, reading a picture |

### What hands and heads do

| You do this | It does this |
| --- | --- |
| Hold up 1 to 4 fingers | Picks that answer |
| Show your palm while it talks | It stops and listens |
| Thumbs up or down, a nod or a shake | Yes or no |
| Pinch it with thumb and finger | You carry it |
| Smile | It smiles too |

### Privacy

The live picture is looked at only on the device. A picture is sent only when somebody presses **Take the picture** or **Guess what it is**. It is checked, read once and not kept. Talks are not saved.

### Limits

- 40 answers an hour and 80 a day for one person, and 400 a day for everyone, because the AI's free plan has a limit (`TALK_LIMIT`).
- In real AR on Android the camera's picture is not given to the page, so hands can't be seen there. The mirror and camera mode see them.
- When frames take too long, the picture gets a little coarser, and then the glass turns to stone (`TIERS` in `aethria-room.ts`). It climbs back when there is time again.
- The first visit fetches 20 to 30 MB for seeing. After that the browser keeps it.
