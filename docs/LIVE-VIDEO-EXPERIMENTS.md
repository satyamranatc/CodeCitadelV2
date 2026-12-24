# Live video: every road we looked at

23 December 2026. **Classes of up to 40 students go browser to browser, larger ones through LiveKit.** To send every class through LiveKit again, set `DIRECT_MOST` to 0 in `src/lib/live-direct.ts`.

The need: 12 batches a day of 6 to 12 students, for free, inside CodeCitadel, screen and voice only. No faces, nothing recorded.
That is about 1,87,000 participant minutes a month (10 people, 60 minutes, 12 classes, 26 days).

| Road | Cost | Result |
|---|---|---|
| LiveKit Cloud, free plan | ₹0 | 5,000 minutes a month, less than one day of classes. **Used for classes of more than 40.** When it can’t be reached, the class moves to browser to browser by itself. |
| LiveKit Ship plan | from $50 a month | Works as it is. Not tried. |
| LiveKit on a free Oracle server | ₹0 | 2 cores, 12 GB, 10 TB a month. Oracle may take back an idle server. Not tried. |
| LiveKit on Hostinger KVM 2 | ₹799 a month for 24 months paid at once, then ₹1,199 | 8 TB a month, server in India. Not tried. The best next step if browser to browser isn't enough. |
| Cloudflare Realtime | 1,000 GB free, then $0.05 per GB | Needs new video code. Not tried. |
| YouTube Live from the browser (DASH) | ₹0 | YouTube accepts WebM and its server answers a browser's request. No real stream was sent. About 10 to 30 seconds late (a guess), and students can't speak. |
| Google Meet inside the site | ₹0 | Not possible: Meet refuses to open inside another site. Free meetings of 3 or more end at 60 minutes. |
| Video through Vercel | 1 TB in Pro | Not tried. We would use 1 to 2 TB, on top of the website. |
| **Browser to browser** | ₹0 | **Works. Measured below.** |

## Measured on the MacBook Air M2, 12 viewers on the same Mac

Percent of one core; the Mac has eight, so 800% is everything. The first three rows are a bare test page that scrolled code a third of the time.

| How the screen was sent | Teacher's Chrome | What arrived |
|---|---|---|
| One video made for each student (the usual WebRTC way), 2560 x 1440 | 797% | 2 pictures a second at 6 students, and less at 12 |
| Made once, VP8, same copy to all | 39% | all of it |
| Made once, H.264 on the Mac's chip, same copy to all | 16% | all of it, about 1 Mbps for each student |
| The real Live Class page, sharing, nobody watching | 18% | |
| **The real Live Class page, 12 students** | **34%** | **2560 x 1440, 15 pictures a second for each of the 12** |

## How browser to browser works

- Vercel only introduces the browsers (`/api/live/[id]/peer`). Screen and voice then go straight from the teacher to each student, encrypted, and are never stored.
- `screen-codec.ts` makes the picture once (H.264 on the chip, or VP8) and rebuilds it for students. `direct-call.ts` holds the connections, mixes the voices and connects again by itself. `live-direct.ts` has the rules: quality by class size, and checks on messages from other browsers.
- A slow student is only sent less. When half the class is slow, everybody's picture gets smaller.
- Nobody waits on something that has died. The stream speaks every 5 seconds; one that is silent for 12 is opened again, and meanwhile the browser asks `GET /api/live/[id]/peer`. Every request has a time limit, tries follow each other within seconds, and after 10 seconds the student gets **Try again now**.
- A slow join is written down with its step and the kind of device, never the person: `[live join]` in the host's log, and counted on the admin's Activity page. Steps: `pass` (the token), `stream`, `teacher` (not there yet), `send` (the offer didn't leave), `answer` (the teacher's browser didn't answer), `route` (the two networks don't meet, which is what the relay below is for).
- `live-kit.tsx` and `live-direct.tsx` feed the same screen, so the floating window, hands, Lab and Questions are shared.
- A class of up to 40 goes direct, a larger one through LiveKit. It is decided when the class starts (`LiveSession.direct`).
- Optional: `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` (Cloudflare, 1,000 GB free) for students whose network blocks direct connections.

## Tried in the real page

All on one Mac, with test students in Chrome unless it says otherwise.

| What | Result |
|---|---|
| Voices | The teacher is heard by all, a student is heard by the teacher and the others, nobody hears their own echo |
| A cut connection, a reload, a second tab | The student is back in about 2 seconds. When the teacher reloads, students are told so and come back by themselves |
| A second teacher shares, and the first takes it back | Works |
| Floating window, its own window, Lab, Questions, chat | One connection all the time, the picture keeps moving on other pages |
| End class | Everybody's video closes at once. Before this check, the teacher's screen stayed shared for some seconds |
| A real Chrome tab with code, 12 students | 45% of one core, 9.1 Mbps upload in all, 2560 x 1306, 7 pictures a second |
| One student on 500 kbps | That student gets 2 pictures a second and loses about 6% of the sound. The other three notice nothing |
| 3% of everything lost | 5 to 6 pictures a second for the others, about 2% of the sound lost |
| The teacher sends only 2.5 Mbps, 4 students | 3 to 5 sharp pictures a second, sound fine, "Your internet is weak" is shown. Normal again by itself |
| Safari's engine on macOS 26.2, laptop and phone size | Watching works, 2560 x 1306 |
| A class through LiveKit, after its code moved to `live-kit.tsx` | Sharing, camera circle, hands, Mute everyone, floating window and End class work |

Slow internet was made on the Mac itself, by leading the video through a small program that limits speed and drops pieces.

## Not tried yet

- A real iPhone, a real Android phone, Windows, Firefox, mobile data, and a real home upload. The picture above needed 9 Mbps for 12 students; a video or fast scrolling may need 15 to 18.
- The Cloudflare relay with a real key. Only our side is tested (`tests/turn.test.ts`). Without it, some students on mobile data or office networks may not get the video.
- Several classes at the same time. Each uses its own teacher's upload, so teachers on one Wi-Fi share that upload.
- Sharing from Safari or Firefox. Teachers need Chrome, Edge or our app.
