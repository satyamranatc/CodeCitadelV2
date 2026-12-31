"use client";
import { answerWait, CHEER_GAP_MS, directPlan, joinText, pace, readDown, readUp, retryWait, tryOf, VIDEO_TAB, type Cheer, type Down, type JoinStep, type Person, type Up } from "@/lib/live-direct";
import type { Signal } from "@/lib/live-sync";
import { MOVED, SENDS_NOTHING, taste, tellSlow, within, type Call, type Picture, type Tile } from "./live-call";
import { wakeEncoder, canWatch, ScreenReceiver, ScreenSender, streamPicture } from "./screen-codec";

/** Someone watching, as the teacher's browser knows them. */
interface Link { from: string; id: string; name: string; staff: boolean; pc: RTCPeerConnection; say?: RTCDataChannel; pic?: RTCDataChannel; mic: boolean; behind: boolean; /** What they hear: the teacher and everyone else who is speaking, but not themselves. */ ear?: MediaStreamAudioDestinationNode; voice?: MediaStreamAudioSourceNode; receiver?: RTCRtpReceiver; el?: HTMLAudioElement; late?: ReturnType<typeof setTimeout>; /** Runs out when this try has taken too long. */ wait?: ReturnType<typeof setTimeout>; cheerAt?: number }
export type CallNews = Pick<Call, "state" | "why" | "slow" | "alone" | "weak" | "tiles" | "silent" | "own" | "filmed">;
interface Setup { classId: string; me: string; name: string; canTeach: boolean; /** This browser starts as the one everybody watches. */ host: boolean; ice: RTCIceServer[]; news: (n: CallNews) => void; hand: (name: string, id: string) => void; /** The screen went away without the button here being pressed. */ stopped: (why: string) => void; cheer: (k: Cheer, name: string) => void; joined: () => void; /** The teacher says this person's name. */ called: (n: number) => void; /** A student answered a call. */ here: (id: string, name: string) => void }

const GATHER_MS = 1500, GIVE_UP_MS = 25_000, ROUTE_MS = 15_000, /** People breathe between words. Without this, a name would blink. */ BREATH_MS = 1200, POST_MS = 8000, LATE_MS = 5000, TALK = 0.02;
/** The server speaks every 5 seconds. A stream that says nothing for this long is dead, whatever the browser thinks. */
const SILENT_MS = 12_000, LOOK_MS = 4000;
/** After this a student gets a button to start over, and the step they are on is written down. */
const SLOW_MS = 10_000;
/** A teacher who is there answers sooner than this. After a few tries without an answer nobody is there either. */
const ALONE_MS = 2500, ALONE_TRIES = 4;
/** More than this waiting to go out means the picture is falling behind the voice. */
const FULL = 500_000, EMPTY = 64_000;
const ENDED = "The live class has ended.";
const gathered = (pc: RTCPeerConnection) => new Promise<void>((done) => {
  if (pc.iceGatheringState === "complete") return done();
  const t = setTimeout(done, GATHER_MS);
  pc.addEventListener("icegatheringstatechange", () => { if (pc.iceGatheringState === "complete") { clearTimeout(t); done(); } });
});

/**
 * The video of a small class with nobody in between. Our server only introduces the browsers (`/api/live/[id]/peer`); after that the
 * teacher's sends its screen and the voices straight to each student's. Nothing is kept on the way. Only the Architect's browser may make a recording, for itself (`class-recorder.ts`).
 */
export function directCall(o: Setup) {
  const tab = VIDEO_TAB + crypto.randomUUID(), mine = `${o.me}.${tab}`, links = new Map<string, Link>(), hands = new Set<string>(), voiced = new Map<string, number>(), seen = new Map<string, number>();
  const bin = document.createElement("div"); bin.hidden = true; document.body.append(bin);
  let host = o.host, claimedAt = 0, state: CallNews["state"] = "connecting", why = "", weak = false, silent = false, over = false, told = false, film = false, filming = false;
  let events: EventSource | null = null, retry: ReturnType<typeof setTimeout> | undefined, tries = 0, target = "", drawing: ReturnType<typeof setTimeout> | undefined, roster = "";
  let people: Person[] = [], micTrack: MediaStreamTrack | null = null, micOn = false, sound: AudioContext | null = null, micNode: MediaStreamAudioSourceNode | null = null, screenSound: MediaStreamAudioSourceNode | null = null, meter: AnalyserNode | null = null;
  let sender: ScreenSender | null = null, ownScreen: Picture | null = null, receiver: ScreenReceiver | null = null, up: Link | null = null, load = { step: 0, bad: 0, good: 0 };
  let heardAt = 0, deaf = false, looking = false, joinStep: JoinStep = "teacher", trouble: JoinStep = "answer"; const began = Date.now(), slowAt = new Set<JoinStep>();

  const talks = (id: string, on: boolean, loudNow: boolean) => { if (!on) { voiced.delete(id); return false; } if (loudNow) voiced.set(id, Date.now()); return Date.now() - (voiced.get(id) ?? 0) < BREATH_MS; };
  const draw = () => {
    drawing = undefined; if (over) return;
    if (host) {
      const order = [...hands];
      people = [{ id: o.me, name: o.name, teacher: true, mic: micOn, speaking: talks(o.me, micOn, loud(meter)), hand: 0 }, ...[...links.values()].filter((l) => l.say?.readyState === "open").map((l) => ({ id: l.id, name: l.name, teacher: l.staff, mic: l.mic, speaking: talks(l.id, l.mic, speaking(l.receiver)), hand: order.indexOf(l.id) + 1 }))];
      const text = JSON.stringify({ t: "all", people, ...(film && { film }) } satisfies Down);
      if (text !== roster) { roster = text; for (const l of links.values()) tell(l, text); }
    }
    const from = host ? o.me : up?.id;
    const tiles: Tile[] = people.map((p) => ({ ...p, me: p.id === o.me, cam: null, screen: p.id !== from ? null : host ? ownScreen : receiver?.show ? receiver.picture : null }));
    tiles.sort((a, b) => Number(b.teacher) - Number(a.teacher) || a.name.localeCompare(b.name));
    o.news({ state, why, slow: !told && Date.now() - began > SLOW_MS, alone: !host && state === "connecting" && Date.now() - began > ALONE_MS && (joinStep === "teacher" || (joinStep === "answer" && tries >= ALONE_TRIES)), weak, silent, tiles, filmed: film, own: state === "off" ? SENDS_NOTHING : { screen: sender?.track ?? null, noise: screenSound?.mediaStream.getAudioTracks()[0] ?? null, mic: micTrack } });
  };
  const sync = () => { if (!drawing && !over) drawing = setTimeout(draw, 80); };
  const set = (s: CallNews["state"], text = "") => { state = s; why = text; sync(); };
  const tell = (l: Link | null, m: string | Down | Up) => { if (l?.say?.readyState === "open") try { l.say.send(typeof m === "string" ? m : JSON.stringify(m)); } catch { /* It is closing. */ } };
  const post = (to: string, kind: Signal["kind"], sdp = "", re = "") => fetch(`/api/live/${o.classId}/peer`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tab, to, kind, sdp, ...(re && { re }) }), signal: within(POST_MS) }).then(async (r) => (r.ok ? ((await r.json()) as { at: number }).at : 0), () => 0);

  /* Sound */
  const context = () => {
    if (sound) return sound;
    sound = new AudioContext(); sound.onstatechange = () => { if (sound?.state === "running" && host) silent = false; sync(); };
    void sound.resume().catch(() => {}); setTimeout(() => { if (sound?.state === "suspended" && host) { silent = true; sync(); } }, 800);
    return sound;
  };
  const play = (l: Link, track: MediaStreamTrack) => {
    const el = l.el ??= document.createElement("audio"), speaker = taste().speaker; el.autoplay = true; el.srcObject = new MediaStream([track]); bin.append(el);
    if (speaker) void (el as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }).setSinkId?.(speaker).catch(() => {});
    void el.play().catch((e: Error) => { if (e.name === "NotAllowedError") { silent = true; sync(); } });
  };
  /** Joins one student's voice to what everyone else hears, or takes it out. */
  const hearAll = (l: Link, on: boolean) => {
    l.mic = on; l.voice?.disconnect(); l.voice = undefined;
    if (on && l.receiver) { l.voice = context().createMediaStreamSource(new MediaStream([l.receiver.track])); for (const x of links.values()) if (x !== l && x.ear) l.voice.connect(x.ear); }
    sync();
  };
  const openMic = async (device = taste().mic) => {
    const t = (await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, ...(device && { deviceId: { ideal: device } }) } })).getAudioTracks()[0]!;
    if (over) return void t.stop();
    micTrack?.stop(); micTrack = t; micNode?.disconnect(); micNode = null; t.enabled = micOn;
    t.onended = () => { if (micTrack === t) { micTrack = null; void setMic(false); } };
    if (!host) return void (await voiceOf(up)?.replaceTrack(t));
    const c = context(); micNode = c.createMediaStreamSource(new MediaStream([t])); meter = c.createAnalyser(); meter.fftSize = 512; micNode.connect(meter);
    for (const l of links.values()) if (l.ear) micNode.connect(l.ear);
  };
  const voiceOf = (l: Link | null) => l?.pc.getTransceivers()[0]?.sender;
  const setMic = async (on: boolean) => {
    micOn = on;
    try { if (on && !micTrack) await openMic(); } catch (err) { micOn = false; sync(); throw err; }
    if (micTrack) micTrack.enabled = on;
    if (!host) { tell(up, { t: "mic", on }); people = people.map((p) => (p.id === o.me ? { ...p, mic: on } : p)); }
    sync();
  };

  /* The screen */
  const watching = () => [...links.values()].filter((l) => l.pic?.readyState === "open");
  const plan = () => directPlan(watching().length, taste(), load.step);
  const fitScreen = () => sender?.use(plan());
  const spread = (all: Uint8Array<ArrayBuffer>[], key: boolean) => {
    for (const l of watching()) {
      const waiting = l.pic!.bufferedAmount;
      if (l.behind ? !key || waiting > EMPTY : waiting > FULL) { if (!l.behind) { l.behind = true; tell(l, { t: "slow", on: true }); } continue; }
      if (l.behind) { l.behind = false; tell(l, { t: "slow", on: false }); }
      try { for (const p of all) l.pic!.send(p); } catch { l.behind = true; }
    }
  };
  const stopShare = () => {
    if (!sender) return;
    sender.close(); sender = null; ownScreen = null; screenSound?.mediaStream.getTracks().forEach((t) => t.stop()); screenSound?.disconnect(); screenSound = null; load = { step: 0, bad: 0, good: 0 }; weak = false;
    for (const l of watching()) l.pic!.send(JSON.stringify({ off: true }));
    sync();
  };
  const share = async () => {
    if (sender) return stopShare();
    const like = taste(), p = directPlan(1, like), stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: { max: p.width }, height: { max: p.height }, frameRate: { max: p.fps } }, audio: { restrictOwnAudio: true }, selfBrowserSurface: "include", surfaceSwitching: "include" } as DisplayMediaStreamOptions);
    if (over) return stream.getTracks().forEach((t) => t.stop());
    if (!host) await claim();
    // Without `restrictOwnAudio` the sound of a whole screen would bring the students' voices back into the class, and into a recording.
    const track = stream.getVideoTracks()[0]!, noise = stream.getAudioTracks()[0]; track.contentHint = like.moving ? "motion" : "detail";
    track.onended = () => { if (!sender) return; stopShare(); o.stopped("Your screen is no longer shared. The window was closed, or sharing was stopped."); };
    if (noise) { screenSound = context().createMediaStreamSource(new MediaStream([noise])); for (const l of links.values()) if (l.ear) screenSound.connect(l.ear); }
    ownScreen = streamPicture(new MediaStream([track]));
    sender = new ScreenSender(track, plan(), { show: (s) => { for (const l of watching()) l.pic!.send(JSON.stringify(s)); }, piece: spread, broke: () => { stopShare(); o.stopped("This computer couldn’t send the screen. Try again, or share a window instead."); } });
    sync();
  };

  /* Connections, on the side everybody watches */
  const drop = (l: Link) => {
    if (links.get(l.from) === l) links.delete(l.from);
    if (up === l) up = null;
    clearTimeout(l.late); clearTimeout(l.wait); l.voice?.disconnect(); l.ear?.disconnect(); l.el?.remove(); l.pc.close();
    if (host) { if (![...links.values()].some((x) => x.id === l.id)) hands.delete(l.id); fitScreen(); }
    sync();
  };
  const watch = (l: Link, gone: () => void) => {
    l.pc.onconnectionstatechange = () => {
      const s = l.pc.connectionState; clearTimeout(l.late);
      if (s === "failed" || s === "closed") gone(); else if (s === "disconnected") l.late = setTimeout(gone, LATE_MS);
    };
  };
  const answer = async (s: Signal) => {
    const l: Link = { from: s.from, id: s.from.split(".")[0]!, name: s.name || "Student", staff: s.staff === true, pc: new RTCPeerConnection({ iceServers: o.ice }), mic: false, behind: false };
    const old = links.get(s.from); if (old) drop(old);
    links.set(s.from, l); watch(l, () => { if (links.get(s.from) === l) drop(l); });
    l.wait = setTimeout(() => { if (l.say?.readyState !== "open" && links.get(s.from) === l) drop(l); }, GIVE_UP_MS);
    l.pc.ondatachannel = ({ channel: ch }) => {
      if (ch.label === "say") {
        l.say = ch;
        ch.onopen = () => {
          clearTimeout(l.wait);
          // One person is in the video once. The newest tab wins.
          hands.delete(l.id);
          for (const x of [...links.values()]) if (x !== l && x.id === l.id) { tell(x, { t: "moved" }); setTimeout(() => drop(x), 300); }
          roster = ""; sync();
        };
        ch.onmessage = (e) => heard(l, readUp(e.data)); if (ch.readyState === "open") ch.onopen(new Event("open"));
      } else if (ch.label === "pic") {
        l.pic = ch; ch.bufferedAmountLowThreshold = EMPTY;
        ch.onbufferedamountlow = () => { if (l.behind) sender?.key(); };
        ch.onopen = () => { if (sender?.show) { ch.send(JSON.stringify(sender.show)); sender.key(); } fitScreen(); }; if (ch.readyState === "open") ch.onopen(new Event("open"));
      }
    };
    try {
      await l.pc.setRemoteDescription({ type: "offer", sdp: s.sdp });
      const t = l.pc.getTransceivers()[0]; if (!t) throw new Error("no sound line");
      t.direction = "sendrecv"; l.receiver = t.receiver; play(l, t.receiver.track);
      l.ear = context().createMediaStreamDestination(); l.ear.channelCount = 1; micNode?.connect(l.ear); screenSound?.connect(l.ear);
      for (const x of links.values()) if (x !== l && x.voice) x.voice.connect(l.ear);
      await t.sender.replaceTrack(l.ear.stream.getAudioTracks()[0]!);
      await l.pc.setLocalDescription(await l.pc.createAnswer()); await gathered(l.pc);
      for (let n = 0; n < 3 && links.get(s.from) === l; n++) if (await post(s.from, "answer", l.pc.localDescription!.sdp, tryOf(s.sdp))) break;
    } catch { drop(l); }
  };
  const heard = (l: Link, m: Up | null) => {
    if (!m) return;
    if (m.t === "key") return sender?.key();
    if (m.t === "mic") return hearAll(l, m.on);
    if (m.t === "cheer") { const now = Date.now(); if (now - (l.cheerAt ?? 0) < CHEER_GAP_MS) return; l.cheerAt = now; return cheerAll(m.k, l.name); }
    if (m.t === "hand") { if (m.on === hands.has(l.id)) return; if (m.on) { hands.add(l.id); o.hand(l.name, l.id); } else hands.delete(l.id); return sync(); }
    // Who teaches is said by our server when it introduces them, so no student can do this to another.
    if (m.t === "here") { for (const x of links.values()) if (x.staff && x !== l) tell(x, { t: "here", id: l.id, name: l.name }); return o.here(l.id, l.name); }
    if (l.staff && m.t === "call") return summon(m.id, m.n);
    if (l.staff && (m.t === "lower" || m.t === "mute")) (m.t === "lower" ? lower : mute)(m.id || undefined);
  };
  const summon = (id: string, n: number) => { if (!host) return tell(up, { t: "call", id, n }); for (const l of links.values()) if (l.id === id && !l.staff) tell(l, { t: "call", n }); };
  const cheerAll = (k: Cheer, name: string) => { for (const l of links.values()) tell(l, { t: "cheer", k, name }); o.cheer(k, name); };
  const lower = (id?: string) => { if (!id) return; if (!host) return tell(up, { t: "lower", id }); if (hands.delete(id)) for (const l of links.values()) if (l.id === id) tell(l, { t: "lower" }); sync(); };
  const mute = (id?: string) => { if (!host) return tell(up, { t: "mute", id: id ?? "" }); for (const l of links.values()) if (id ? l.id === id : !l.staff) { tell(l, { t: "mute" }); hearAll(l, false); } };

  /** Says to the class "watch this browser". The server writes down when, so the last to say it is the one. */
  const claim = async () => {
    host = true; void wakeEncoder(); clearTimeout(retry); if (up) drop(up); receiver?.close(); receiver = null; people = []; film = filming; hands.clear(); claimedAt = Infinity;
    for (let wait = 1000; !over && host; wait = Math.min(15_000, wait * 2)) {
      const at = await post("*", "host");
      if (at) { claimedAt = at; listen(); if (micTrack) void openMic().catch(() => {}); set("on"); return; }
      set("connecting", "Still trying to reach the class."); await new Promise((ok) => setTimeout(ok, wait));
    }
  };

  /* Connections, on the side that watches */
  const lost = () => { if (over || host) return; clearTimeout(retry); if (state === "on") set("again"); receiver?.close(); receiver = null; listen(); retry = setTimeout(() => void connect(), retryWait(tries) * (0.6 + Math.random() * 0.8)); };
  const connect = async () => {
    if (over || host || !target) return;
    if (up) drop(up);
    const to = target, pc = new RTCPeerConnection({ iceServers: o.ice }), l: Link = { from: to, id: to.split(".")[0]!, name: "", staff: true, pc, mic: false, behind: false };
    up = l; tries++; joinStep = "answer"; if (state !== "again") set("connecting", joinText(trouble, tries));
    const gone = () => { if (up !== l) return; trouble = joinStep; if (state === "connecting") why = joinText(trouble, tries + 1); drop(l); lost(); };
    l.wait = setTimeout(gone, POST_MS + GATHER_MS + 1000);
    watch(l, gone);
    try {
      const t = pc.addTransceiver("audio", { direction: "sendrecv" }); play(l, t.receiver.track);
      if (micTrack) await t.sender.replaceTrack(micTrack);
      l.say = pc.createDataChannel("say"); l.pic = pc.createDataChannel("pic"); l.pic.binaryType = "arraybuffer";
      l.say.onopen = () => {
        clearTimeout(l.wait); const took = tries; tries = 0; weak = false; set("on"); events?.close(); events = null;
        if (micOn) tell(l, { t: "mic", on: true }); if (raisedByMe) tell(l, { t: "hand", on: true });
        if (!told) { told = true; o.joined(); if (slowAt.size) tellSlow(o.classId, trouble, took, waited(), true); }
      };
      l.say.onclose = gone;
      l.say.onmessage = (e) => { const m = readDown(e.data); if (m && up === l) said(m); };
      const screen = receiver = new ScreenReceiver(() => tell(l, { t: "key" }));
      l.pic.onmessage = (e: MessageEvent<string | ArrayBuffer>) => { if (up !== l) return; if (typeof e.data === "string") { screen.text(e.data); sync(); } else screen.piece(e.data); };
      await pc.setLocalDescription(await pc.createOffer()); await gathered(pc);
      if (up !== l) return;
      const sent = await post(to, "offer", pc.localDescription!.sdp);
      if (up !== l || pc.signalingState !== "have-local-offer") return; // the answer can be here first
      if (!sent) { joinStep = "send"; return gone(); }
      clearTimeout(l.wait); l.wait = setTimeout(gone, answerWait(tries));
    } catch { gone(); }
  };
  let raisedByMe = false;
  const said = (m: Down) => {
    if (m.t === "all") { people = m.people; film = m.film === true; }
    else if (m.t === "cheer") return o.cheer(m.k, m.name);
    else if (m.t === "call") return o.called(m.n);
    else if (m.t === "here") return o.here(m.id, m.name);
    else if (m.t === "slow") weak = m.on;
    else if (m.t === "mute") void setMic(false);
    else if (m.t === "lower") raisedByMe = false;
    else if (m.t === "moved") return finish(MOVED);
    else if (m.t === "end") return finish(ENDED);
    else if (m.t === "bye") { if (up) drop(up); target = ""; people = []; receiver?.close(); receiver = null; joinStep = "teacher"; listen(); return set("connecting", "Your teacher stepped out of the video. It comes back by itself."); }
    sync();
  };

  const meet = (s: Signal) => {
    if (over || s.at <= (seen.get(s.from + s.kind) ?? 0)) return;
    seen.set(s.from + s.kind, s.at);
    if (s.kind === "host") {
      if (host) {
        if (s.at <= claimedAt) return;
        // The same teacher opened another tab, or another teacher has started sharing.
        if (s.from.startsWith(`${o.me}.`)) return finish(MOVED);
        stopShare(); for (const l of [...links.values()]) drop(l); host = false; sound?.suspend().catch(() => {}); set("connecting");
      }
      target = s.from; tries = 0; trouble = "answer"; clearTimeout(retry); retry = setTimeout(() => void connect(), Math.random() * 500); // a whole class answers at once
    } else if (s.kind === "offer") { if (host && s.to === mine) void answer(s); }
    else if (up?.from === s.from && up.pc.signalingState === "have-local-offer" && (!s.re || s.re === tryOf(up.pc.localDescription?.sdp ?? ""))) { const l = up; joinStep = "route"; clearTimeout(l.wait); l.wait = setTimeout(() => { if (up === l && l.say?.readyState !== "open") { trouble = "route"; if (state === "connecting") why = joinText(trouble, tries + 1); drop(l); lost(); } }, ROUTE_MS); l.pc.setRemoteDescription({ type: "answer", sdp: s.sdp }).catch(() => { if (up === l) { drop(l); lost(); } }); }
  };
  const listen = () => {
    if (events || over) return;
    const es = events = new EventSource(`/api/live/${o.classId}/stream?tab=${tab}`);
    heardAt = Date.now(); const alive = () => { heardAt = Date.now(); if (events === es) deaf = false; };
    es.addEventListener("here", alive);
    es.addEventListener("peer", (e) => { alive(); meet(JSON.parse((e as MessageEvent<string>).data) as Signal); });
    // Sent once, when the class is over. The teacher's browser hears it first and tells the rest, who have no stream open.
    es.onmessage = (e: MessageEvent<string>) => { if (!(JSON.parse(e.data) as { live: boolean }).live) ended(); };
    es.onerror = () => { if (es.readyState === EventSource.CLOSED && events === es) { events = null; setTimeout(() => { if (host || !up || state !== "on") listen(); }, 4000); } };
  };
  const ended = () => { if (host) for (const l of links.values()) tell(l, { t: "end" }); finish(ENDED); };
  /** Asks for what the stream should have brought. */
  const look = async () => {
    if (looking) return;
    looking = true;
    const r = await fetch(`/api/live/${o.classId}/peer?tab=${tab}`, { signal: within(POST_MS) }).then(async (x) => ({ status: x.status, d: (await x.json()) as { live?: boolean; signals?: Signal[]; message?: string } }), () => null).catch(() => null);
    looking = false; if (over || !r) return;
    if (r.status === 401) return finish(r.d.message);
    if (r.d.live === false) return ended();
    for (const s of r.d.signals ?? []) meet(s);
  };
  const waited = () => Math.round((Date.now() - began) / 1000);
  const slowed = (step: JoinStep) => { if (slowAt.has(step)) return; slowAt.add(step); tellSlow(o.classId, step, tries, waited()); };
  /** Nobody waits on something that has died: a silent stream is opened again, and until it speaks the server is asked instead. */
  if (!host) setTimeout(sync, ALONE_MS + 50);
  const care = setInterval(() => {
    if (over) return;
    if (events && Date.now() - heardAt > SILENT_MS) { events.close(); events = null; deaf = true; slowed("stream"); listen(); }
    const waiting = !host && state !== "on";
    if (deaf || waiting) void look();
    if (waiting && !told && Date.now() - began > SLOW_MS) { slowed(joinStep); sync(); }
  }, LOOK_MS);
  const finish = (text = "") => { if (over) return; if (text) { people = []; set("off", text); clearTimeout(drawing); draw(); } close(); };

  /** Twice a second is enough to see who is speaking and who can't keep up. */
  let turn = 0;
  const beat = setInterval(() => {
    if (!host) return;
    sync();
    if (!sender || ++turn % 4) return;
    const all = watching(), next = pace(load, all.filter((l) => l.behind).length, all.length), changed = next.step !== load.step;
    load = next; if (changed) { weak = load.step > 0; fitScreen(); }
  }, 500);
  const bye = () => { if (host && why !== ENDED) for (const l of links.values()) tell(l, { t: "bye" }); };
  window.addEventListener("pagehide", bye);
  const close = () => {
    if (over) return;
    bye(); over = true; window.removeEventListener("pagehide", bye); clearInterval(beat); clearInterval(care); clearTimeout(retry); clearTimeout(drawing); events?.close(); events = null;
    sender?.close(); sender = null; screenSound?.mediaStream.getTracks().forEach((t) => t.stop()); micTrack?.stop(); receiver?.close(); receiver = null;
    for (const l of [...links.values()]) { clearTimeout(l.late); clearTimeout(l.wait); l.pc.close(); } links.clear(); if (up) { clearTimeout(up.late); clearTimeout(up.wait); up.pc.close(); } up = null;
    void sound?.close().catch(() => {}); bin.remove();
  };

  if (!canWatch()) { state = "off"; why = "This browser is too old for the live screen. Update it, or open CodeCitadel in Chrome."; queueMicrotask(() => { draw(); close(); }); }
  else if (host) { people = [{ id: o.me, name: o.name, teacher: true, mic: false, speaking: false, hand: 0 }]; void claim(); }
  else { why = "Waiting for your teacher’s screen."; listen(); sync(); }

  return {
    close, share, lower, mute, setMic, summon, imHere: () => tell(up, { t: "here" }), cheer: (k: Cheer) => (host ? cheerAll(k, o.name) : tell(up, { t: "cheer", k })),
    micOn: () => micOn, sharing: () => Boolean(sender), film: (on: boolean) => { filming = on; if (host && film !== on) { film = on; sync(); } },
    hand: () => { if (host || !up) return; raisedByMe = !people.find((p) => p.id === o.me)?.hand; tell(up, { t: "hand", on: raisedByMe }); },
    hear: () => { silent = false; void sound?.resume(); for (const el of bin.querySelectorAll("audio")) void el.play().catch(() => {}); sync(); },
    device: async (kind: MediaDeviceKind, id: string) => {
      if (kind === "audioinput") { if (micTrack) await openMic(id); }
      else if (kind === "audiooutput") for (const el of bin.querySelectorAll("audio")) await (el as HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> }).setSinkId?.(id);
    },
    // The capture was asked for at one size, so a larger picture has to be asked for again.
    light: () => { const p = plan(); void sender?.track.applyConstraints({ width: { max: p.width }, height: { max: p.height }, frameRate: { max: p.fps } }).catch(() => {}); fitScreen(); },
  };
}
const speaking = (r?: RTCRtpReceiver) => (r?.getSynchronizationSources?.()[0]?.audioLevel ?? 0) > TALK;
const level = new Uint8Array(256);
function loud(m: AnalyserNode | null) { if (!m) return false; m.getByteTimeDomainData(level); let top = 0; for (const x of level) top = Math.max(top, Math.abs(x - 128)); return top / 128 > TALK * 2; }
