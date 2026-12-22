# Live video: every road we looked at

Branch `experiment/direct-screen-share`, 23 December 2026. **`main` stays on LiveKit.** Nothing here is live.

The need: 12 batches a day of 6 to 12 students, for free, inside CodeCitadel, screen and voice only. No faces, nothing recorded.
That is about 1,87,000 participant minutes a month (10 people, 60 minutes, 12 classes, 26 days).

| Road | Cost | Result |
|---|---|---|
| LiveKit Cloud, free plan | ₹0 | 5,000 minutes a month, less than one day of classes. **Used on `main`.** |
| LiveKit Ship plan | from $50 a month | Works as it is. Not tried. |
| LiveKit on a free Oracle server | ₹0 | 2 cores, 12 GB, 10 TB a month. Oracle may take back an idle server. Not tried. |
| LiveKit on Hostinger KVM 2 | ₹799 a month for 24 months paid at once, then ₹1,199 | 8 TB a month, server in India. Not tried. The best next step if this branch isn't enough. |
| Cloudflare Realtime | 1,000 GB free, then $0.05 per GB | Needs new video code. Not tried. |
| YouTube Live from the browser (DASH) | ₹0 | YouTube accepts WebM and its server answers a browser's request. No real stream was sent. About 10 to 30 seconds late (a guess), and students can't speak. |
| Google Meet inside the site | ₹0 | Not possible: Meet refuses to open inside another site. Free meetings of 3 or more end at 60 minutes. |
| Video through Vercel | 1 TB in Pro | Not tried. We would use 1 to 2 TB, on top of the website. |
| **Browser to browser (this branch)** | ₹0 | **Works. Measured below.** |

## Measured on the MacBook Air M2, 12 viewers on the same Mac

Percent of one core; the Mac has eight, so 800% is everything. The first three rows are a bare test page that scrolled code a third of the time.

| How the screen was sent | Teacher's Chrome | What arrived |
|---|---|---|
| One video made for each student (the usual WebRTC way), 2560 x 1440 | 797% | 2 pictures a second at 6 students, and less at 12 |
| Made once, VP8, same copy to all | 39% | all of it |
| Made once, H.264 on the Mac's chip, same copy to all | 16% | all of it, about 1 Mbps for each student |
| The real Live Class page on this branch, sharing, nobody watching | 18% | |
| **The real Live Class page, 12 students** | **34%** | **2560 x 1440, 15 pictures a second for each of the 12** |

## How this branch works

- Vercel only introduces the browsers (`/api/live/[id]/peer`). Screen and voice then go straight from the teacher to each student, encrypted, and are never stored.
- `screen-codec.ts` makes the picture once (H.264 on the chip, or VP8) and rebuilds it for students. `direct-call.ts` holds the connections, mixes the voices and connects again by itself. `live-direct.ts` has the rules: quality by class size, and checks on messages from other browsers.
- A slow student is only sent less. When half the class is slow, everybody's picture gets smaller.
- `live-kit.tsx` and `live-direct.tsx` feed the same screen, so the floating window, hands, Lab and Questions are shared.
- A class of up to 15 goes direct, a larger one through LiveKit. It is decided when the class starts (`LiveSession.direct`).
- Optional: `TURN_KEY_ID` and `TURN_KEY_API_TOKEN` (Cloudflare, 1,000 GB free) for students whose network blocks direct connections.

## Tried in the real page

12 students watching; raising and lowering a hand; a student's microphone; Mute everyone.

## Not tried yet

- Real phones, Safari, Firefox, Windows, mobile data, and a real home upload. 12 students may need 15 to 18 Mbps while code scrolls.
- Hearing the voices by ear (only the switches were checked), lost connections, reloading, the floating window, and a second teacher.
- LiveKit classes after its code moved to `live-kit.tsx`. **Check this before merging.**
- The Cloudflare relay. Sharing needs Chrome, Edge or our app.
