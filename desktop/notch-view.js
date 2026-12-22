/* What Aethria does in the notch. The app says where the pointer is and what is new; everything that moves is here. */
const $ = (q) => document.querySelector(q), body = document.body, island = $("#island"), one = $("#aethria"), rope = $("#rope path"), edge = $("#edge path"), input = $(".home input");
const MID = 340, still = matchMedia("(prefers-reduced-motion: reduce)"), FOCUS = 25 * 60_000, pick = (l) => l[Math.floor(Math.random() * l.length)];
let notch = { width: 180, height: 32, real: true }, state = "closed", until = 0, live = null, about = null, item = null, signedIn = true, linger = 0, hush = 0, here = false, wait = 0, tick = 0;

/* ---- Moods ---- */
let calm = 0;
const mood = (m, ms) => { clearTimeout(calm); one.dataset.mood = m; if (ms) calm = setTimeout(() => { one.dataset.mood = "calm"; }, ms); };

/* ---- Hanging from the notch: a weight on a stretchy ribbon ---- */
const at = { x: MID, y: 0, vx: 0, vy: 0, turn: 0, size: 1 }, home = { x: MID, y: 0 }, hand = { x: 0, y: 0, dx: 0, dy: 0 };
let held = false, frame = 0, last = 0, stretched = 0;
const anchor = () => ({ x: state === "game" ? at.x : home.x, y: state === "say" || state === "open" ? 0 : notch.height - 2 });
function draw() {
  const a = anchor(), lean = body.classList.contains("peek") ? Math.PI : Math.max(-1.1, Math.min(1.1, Math.atan2(a.x - at.x, at.y - a.y + 40)));
  at.turn = lean; one.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) rotate(${lean.toFixed(3)}rad) scale(${at.size.toFixed(3)})`;
  const slack = Math.max(0, 30 - Math.hypot(at.x - a.x, at.y - a.y)) / 2;
  rope.setAttribute("d", state === "game" ? "" : `M${a.x} ${a.y}Q${(a.x + at.x) / 2 + slack} ${(a.y + at.y) / 2} ${at.x} ${at.y}`);
}
function step(now) {
  const dt = Math.min(0.032, (now - last) / 1000 || 0.016); last = now;
  if (held) { const x = Math.max(44, Math.min(636, hand.x - hand.dx)), y = Math.max(notch.height, Math.min(356, hand.y - hand.dy)); at.vx = (x - at.x) / dt * 0.35; at.vy = (y - at.y) / dt * 0.35; at.x = x; at.y = y; }
  else if (still.matches) { at.x = home.x; at.y = home.y; at.vx = at.vy = 0; }
  else {
    // Two small steps a frame, so a hard throw doesn't shake itself apart.
    const away = home.y < 0, pull = state === "game" ? 420 : away ? 160 : 130, drag = state === "game" ? 30 : away ? 22 : 5.5;
    for (let i = 0; i < 2; i++) { const h = dt / 2; at.vx += ((home.x - at.x) * pull - at.vx * drag) * h; at.vy += ((home.y - at.y) * pull - at.vy * drag) * h; at.x += at.vx * h; at.y += at.vy * h; }
    // The sides of its room are bouncy.
    if (at.x < 44 || at.x > 636) { at.x = Math.max(44, Math.min(636, at.x)); at.vx *= -0.7; }
    if (at.y > 360) { at.y = 360; at.vy *= -0.6; } if (home.y > 0 && !body.classList.contains("peek") && at.y < 4) { at.y = 4; at.vy *= -0.6; }
  }
  const size = body.classList.contains("small") ? 0.4 : 1; at.size = still.matches ? size : at.size + (size - at.size) * Math.min(1, dt * 14); if (Math.abs(size - at.size) < 0.004) at.size = size;
  if (playing) play(dt);
  draw();
  const resting = !held && !playing && Math.abs(at.vx) + Math.abs(at.vy) < 3 && Math.hypot(home.x - at.x, home.y - at.y) < 0.6 && (at.size === 1 || at.size === 0.4);
  frame = resting ? 0 : requestAnimationFrame(step);
  // Nothing is drawn, and no picture is kept, once it is back behind the notch.
  if (resting && state !== "open" && state !== "say" && state !== "game" && !body.classList.contains("peek") && !body.classList.contains("small")) body.classList.add("asleep");
}
const move = () => { body.classList.remove("asleep"); if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
/** Below zero it is behind the notch, where nobody sees it. */
const goTo = (x, y) => { home.x = x; home.y = y; body.classList.toggle("away", y < 0); move(); };

/* ---- The black shape ---- */
const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const SIZE = { say: () => Math.max(450, notch.width + 150), open: () => 500, game: () => 580 }, TALL = { say: 92, open: 166, game: 300 };
function show(next) {
  if (next === "closed" && live) next = "live";
  const was = state; state = next; island.dataset.state = next; clearTimeout(linger); body.classList.remove("peek", "small");
  const w = SIZE[next]?.();
  if (next === "say") goTo(MID - w / 2 + 56, notch.height + 3); else if (next === "open") { goTo(MID - w / 2 + 82, notch.height + 44); fill(); }
  else if (next === "game") goTo(MID, notch.height + 214); else rest();
  if (was === "open" || was === "game" || next === "open" || next === "game") mac.say("hold", next === "open" || next === "game");
  grabbed = false;
  if (next !== "open") input.blur();
}
/** Back behind the notch. While the app is open it stays in sight instead: small, hanging in the strip above the page. */
function rest() { const on = here && state === "closed"; body.classList.toggle("small", on); goTo(MID, on ? notch.height - 1 : -110); }
/** Upside down out of the notch, to see who is there. */
function peek() { if (state !== "closed" || here || body.classList.contains("peek")) return; body.classList.add("peek"); mood("calm"); at.x = MID; at.y = notch.height - 20; goTo(MID, notch.height + 58); }
function hide() { if (!body.classList.contains("peek")) return; body.classList.remove("peek"); if (state === "closed") rest(); }

/** How long until then, in words. */
const ahead = (at) => { const m = Math.round((at - Date.now()) / 60_000), h = Math.floor(m / 60); return m < 1 ? "Now" : m < 60 ? `In ${m} min` : h < 24 ? `In ${h} h${m % 60 && h < 6 ? ` ${m % 60} min` : ""}` : h < 48 ? "Tomorrow" : `In ${Math.floor(h / 24)} days`; };
function fill() {
  const [title, sub] = $(".next").children, focus = live?.kind === "focus";
  title.textContent = !signedIn ? "Hi! I'm Aethria." : focus ? `${clock(until - Date.now())} to go` : item?.title ?? "Nothing due right now";
  sub.textContent = !signedIn ? "Sign in, and I'll tell you when class starts." : focus ? "I'm being very quiet. You can too." : item ? [ahead(item.at), item.body].filter(Boolean).join(". ") : pick(["A little practice keeps the fear away.", "Pull me down and let go. I dare you.", "Drink some water. Supreme orders."]);
  $("#focus").textContent = focus ? "Stop focus" : "Focus, 25 min"; $("#app").textContent = signedIn ? "Open app" : "Sign in"; $(".home form").hidden = false;
}
function run(kind, end, total) {
  live = { kind, total }; until = end; body.classList.toggle("focus", kind === "focus"); clearInterval(tick);
  const each = () => {
    const left = until - Date.now(); $("#clock").textContent = clock(left); edge.style.setProperty("--done", String(Math.min(1, 1 - left / live.total)));
    if (state === "open" && live.kind === "focus") $(".next strong").textContent = `${clock(left)} to go`;
    if (left <= 0) { const k = live.kind; stop(); if (k === "focus") { mac.say("done"); say({ title: "25 minutes. You did it.", body: "Stand up, look far away, drink some water.", mood: "spin" }); } else say({ title: "Class is starting now", body: "Click to go in.", href: about?.href, mood: "hop" }); }
  };
  tick = setInterval(each, 1000); each(); if (state === "closed") show("live"); outline();
}
function stop() { clearInterval(tick); live = null; body.classList.remove("focus"); if (state === "live") show("closed"); }
/** The line that fills around the notch as the time passes. */
function outline() { const w = notch.width + 116, h = notch.height, r = 11; edge.setAttribute("d", `M1 0V${h - r}Q1 ${h} ${1 + r} ${h}H${w - r - 1}Q${w - 1} ${h} ${w - 1} ${h - r}V0`); }

/** Something new: it drops out of the notch, says it, and goes back up. */
const queue = [];
function say(n) {
  if (state === "game" || state === "open" || state === "say") { queue.push(n); return; }
  about = n; const [t, b] = $(".say").children; t.textContent = n.title; b.textContent = n.body ?? "";
  if (n.until) run("class", n.until, Math.max(1, n.until - Date.now()));
  at.x = MID; at.y = -60; at.vy = 500; show("say"); mac.say("hold", true); mood(n.mood ?? "hop", 1800);
  clearTimeout(hush); hush = setTimeout(() => done(), 7000);
}
function done() { clearTimeout(hush); mac.say("hold", false); show("closed"); if (queue.length) setTimeout(() => say(queue.shift()), 900); }

/* ---- The pointer ---- */
let spot = { x: 0, y: 999 };
const inside = (p, pad) => { const r = island.getBoundingClientRect(); return p.x > r.left - pad && p.x < r.right + pad && p.y < r.bottom + pad; };
let grabbed = false;
function grab() {
  const on = SIZE[state] !== undefined && (held || inside(spot, 0) || (spot.y > at.y - 12 && spot.y < at.y + 84 && Math.abs(spot.x - at.x) < 44));
  if (on !== grabbed) { grabbed = on; mac.say("grab", on); }
}
function pointer(p) {
  spot = { x: p.x + MID, y: p.y }; grab();
  const eyeX = body.classList.contains("small") || body.classList.contains("peek") || state === "say" || state === "open" || state === "game" ? at.x : MID, dx = spot.x - eyeX, dy = spot.y - (state === "closed" || state === "live" ? 12 : at.y + 40), far = Math.max(60, Math.hypot(dx, dy)), over = body.classList.contains("peek") ? -1 : 1;
  document.documentElement.style.setProperty("--lx", `${(dx / far) * 2.4 * over}px`); document.documentElement.style.setProperty("--ly", `${(dy / far) * 2.8 * over}px`);
  if (state === "closed" || state === "live") {
    const on = Math.abs(p.x) <= notch.width / 2 + (state === "live" ? 58 : 0) && p.y >= 0 && p.y <= notch.height, by = Math.abs(p.x) <= notch.width / 2 + 60 && p.y <= notch.height;
    if (by) peek(); else hide();
    if (!on) { clearTimeout(wait); wait = 0; } else if (!wait) wait = setTimeout(() => { wait = 0; show("open"); mood("hop", 900); }, 260);
  } else if (state === "open" || (state === "game" && !playing)) {
    // It stays while you hold it or write, and gives a moment to come back.
    if (held || inside(spot, 26) || (document.activeElement === input && input.value)) { clearTimeout(linger); linger = 0; } else if (!linger) linger = setTimeout(() => { linger = 0; body.classList.remove("ended"); done(); }, 420);
  }
}

/* ---- Pull it, throw it, tap it ---- */
let taps = [];
one.addEventListener("pointerdown", (e) => { if (state !== "open" && state !== "say") return; one.setPointerCapture(e.pointerId); held = true; stretched = 0; hand.dx = e.clientX - at.x; hand.dy = e.clientY - at.y; hand.x = e.clientX; hand.y = e.clientY; clearTimeout(hush); body.classList.add("held"); move(); });
one.addEventListener("pointermove", (e) => { if (!held) return; hand.x = e.clientX; hand.y = e.clientY; stretched = Math.max(stretched, Math.hypot(at.x - home.x, at.y - home.y)); if (stretched > 14) mood("wow"); });
const let_go = () => {
  if (!held) return; held = false; body.classList.remove("held"); if (state === "say") hush = setTimeout(done, 3500);
  if (stretched > 110) return mood("dizzy", 2400);
  if (stretched > 14) return mood("hop", 960);
  const now = Date.now(); taps = [...taps.filter((t) => now - t < 2500), now];
  if (taps.length >= 6) { taps = []; mood("dizzy", 2600); } else mood(pick(["hop", "spin"]), 950);
};
one.addEventListener("pointerup", let_go); one.addEventListener("pointercancel", let_go);

$(".say").addEventListener("click", () => { if (about?.href) mac.say("open", about.href); done(); });
$(".next").addEventListener("click", () => { if (!signedIn) mac.say("signin"); else mac.say("open", (live?.kind !== "focus" && item?.href) || "/dashboard"); done(); });
$(".home form").addEventListener("submit", (e) => { e.preventDefault(); const q = input.value.trim(); if (!signedIn) mac.say("signin"); else if (q) mac.say("ask", q); else return input.focus(); input.value = ""; done(); });
$("#focus").addEventListener("click", () => { if (live?.kind === "focus") { stop(); fill(); } else { run("focus", Date.now() + FOCUS, FOCUS); mood("sleep", 1200); setTimeout(done, 700); } });
$("#app").addEventListener("click", () => { mac.say(signedIn ? "open" : "signin", "/dashboard"); done(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") { end(); done(); } });

/* ---- Catch stars: they fall out of the notch, and the bugs do too ---- */
const canvas = $("canvas"), pen = canvas.getContext("2d");
let playing = null; const best = () => Number(localStorage.best ?? 0);
function begin() { body.classList.remove("ended"); canvas.width = 580 * devicePixelRatio; canvas.height = (notch.height + 300) * devicePixelRatio; playing = { t: 0, next: 0.4, score: 0, falling: [], bits: [] }; $("#score").textContent = "0"; show("game"); mood("calm"); move(); }
function end() { playing = null; body.classList.remove("ended"); }
$("#play").addEventListener("click", begin); $("#again").addEventListener("click", begin); $("#stop").addEventListener("click", () => { end(); done(); });
function star(x, y, r, turn) { pen.beginPath(); for (let i = 0; i < 10; i++) { const a = turn + (i * Math.PI) / 5, d = i % 2 ? r * 0.48 : r; pen.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } pen.closePath(); pen.fill(); }
function bug(x, y, t) {
  pen.strokeStyle = "#fb7185"; pen.lineWidth = 2; for (const s of [-1, 1]) for (const k of [-5, 0, 5]) { pen.beginPath(); pen.moveTo(x + s * 6, y + k); pen.lineTo(x + s * 13, y + k + Math.sin(t * 18 + k) * 3); pen.stroke(); }
  pen.fillStyle = "#fb7185"; pen.beginPath(); pen.ellipse(x, y, 8.5, 10.5, 0, 0, 7); pen.fill(); pen.fillStyle = "#4c0519"; pen.beginPath(); pen.arc(x, y - 9, 5, 0, 7); pen.fill(); pen.fillRect(x - 0.8, y - 6, 1.6, 15);
}
function play(dt) {
  const g = playing, H = notch.height + 300, off = MID - 290; g.t += dt; home.x = Math.max(off + 44, Math.min(off + 536, spot.x)); $("#left").textContent = String(Math.max(0, Math.ceil(30 - g.t)));
  if (g.t > g.next) { g.next = g.t + Math.max(0.24, 0.62 - g.t * 0.014); g.falling.push({ bug: Math.random() < 0.18 + g.t * 0.006, x: 290 + (Math.random() - 0.5) * notch.width * 0.8, y: notch.height - 6, vx: (Math.random() - 0.5) * 340, vy: 20 + Math.random() * 40, turn: Math.random() * 6 }); }
  pen.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); pen.clearRect(0, 0, 580, H);
  const x = at.x - off, y = at.y + 34;
  g.falling = g.falling.filter((f) => {
    f.vy += 230 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.turn += dt * 3; if (f.x < 14 || f.x > 566) { f.vx *= -1; f.x = Math.max(14, Math.min(566, f.x)); }
    if (Math.hypot(f.x - x, f.y - y) < 40) { g.score = Math.max(0, g.score + (f.bug ? -3 : 1)); $("#score").textContent = String(g.score); mood(f.bug ? "dizzy" : "hop", f.bug ? 700 : 400); for (let i = 0; i < 9; i++) g.bits.push({ x: f.x, y: f.y, vx: Math.cos(i * 0.7) * 130, vy: Math.sin(i * 0.7) * 130 - 40, life: 0.5, c: f.bug ? "#fb7185" : "#f2c94c" }); return false; }
    if (f.bug) bug(f.x, f.y, g.t); else { pen.fillStyle = "#f2c94c"; star(f.x, f.y, 11, f.turn); } return f.y < H + 20;
  });
  g.bits = g.bits.filter((b) => { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; pen.globalAlpha = Math.max(0, b.life * 2); pen.fillStyle = b.c; pen.beginPath(); pen.arc(b.x, b.y, 2.6, 0, 7); pen.fill(); pen.globalAlpha = 1; return b.life > 0; });
  if (g.t < 30) return;
  const old = best(), won = g.score > old; if (won) localStorage.best = String(g.score); playing = null; pen.clearRect(0, 0, 580, H); body.classList.add("ended"); home.x = MID; mood(won ? "spin" : "hop", 960);
  const [t, s] = $(".over").children; t.textContent = `${g.score} ${g.score === 1 ? "star" : "stars"}`; s.textContent = won ? "Your best so far" : `Your best is ${old}`;
}

/* Now and then it does something small, so it feels alive without drawing all the time. */
setInterval(() => { if (state === "closed" && body.classList.contains("small") && !still.matches) mood(...pick([["blinks", 160], ["blinks", 160], ["blinks", 160], ["hop", 960], ["spin", 900], ["sleep", 4000]])); }, 6000);

mac.hear((what, v) => {
  if (what === "pointer") pointer(v);
  else if (what === "shape") { notch = v; body.classList.toggle("plain", !v.real); for (const [k, n] of [["--nw", v.width], ["--nh", v.height]]) document.documentElement.style.setProperty(k, `${n}px`); outline(); if (state === "closed") { at.y = -110; rest(); } }
  else if (what === "here") { here = v; if (state === "closed" && !body.classList.contains("peek")) rest(); }
  else if (what === "next") { item = v.item; signedIn = v.signedIn; if (state === "open") fill(); }
  else if (what === "say") say(v);
  else if (what === "rest") { end(); done(); }
});
