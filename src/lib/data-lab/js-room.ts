/**
 * The script that waits inside the frame before a student's code arrives. It is text, because it runs there and not here: the frame has an origin
 * of its own, so nothing in it can reach our page, the cookies or a real server. It prints for `console`, stops loops that never end, remembers
 * what `localStorage` is given, answers `fetch` from a small list, and then asks the checks. While it checks, a pretend clock
 * goes from one timer to the next and never waits, so an answer is judged the same on a slow phone as on a fast computer.
 *
 * It is plain JavaScript without backticks, and it starts with `(set)`: mark, code, spare, tests, api, store, judge. For React,
 * `react-room.ts` is put where it says REACT.
 */
export const ROOM = String.raw`(function (set) {
  "use strict";
  var w = window, d = document, up = w.parent, own = d.currentScript;
  if (own) own.remove();
  var realTimeout = w.setTimeout.bind(w), clock = w.performance, zero = clock.now(), time = 0;
  function now() { return set.judge ? time : clock.now() - zero; }
  function tell(o) { o.mark = set.mark; up.postMessage(o, "*"); }
  function isA(v, name) { return typeof w[name] === "function" && v instanceof w[name]; }

  /* How a value is printed, close to what a browser's own console shows. */
  function show(v, deep, seen) {
    var t = typeof v;
    if (t === "string") return deep ? "'" + v.replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\n/g, "\\n") + "'" : v;
    if (t === "bigint") return v + "n";
    if (t === "symbol") return v.toString();
    if (Object.is(v, -0)) return "-0";
    if (v === null || (t !== "object" && t !== "function")) return String(v);
    if (t === "function") { var c = /^class\b/.test(Function.prototype.toString.call(v)); return c ? "class " + v.name : "ƒ " + v.name + "()"; }
    if (v instanceof Error || v instanceof Date || v instanceof RegExp) return String(v);
    if (v instanceof Promise) return "Promise";
    if (v === w) return "Window";
    if (v.nodeType === 9) return "document";
    if (v.nodeType === 3) return "'" + v.data + "'";
    if (v.nodeType === 1) return v.cloneNode(false).outerHTML.replace(/<\/[^>]*>$/, "");
    seen = seen || [];
    if (seen.indexOf(v) >= 0) return "[Circular]";
    var list = Array.isArray(v), name = (v.constructor && v.constructor.name) || "";
    if (deep > 3) return list ? "[…]" : "{…}";
    seen = seen.concat([v]);
    var inner = function (x) { return show(x, (deep || 0) + 1, seen); };
    var many = function (l, f) { return l.slice(0, 60).map(f).join(", ") + (l.length > 60 ? ", … " + (l.length - 60) + " more" : ""); };
    if (list) return "[" + many(Array.from(v), inner) + "]";
    if (v instanceof Map) return "Map(" + v.size + ") {" + many(Array.from(v), function (e) { return inner(e[0]) + " => " + inner(e[1]); }) + "}";
    if (v instanceof Set) return "Set(" + v.size + ") {" + many(Array.from(v), inner) + "}";
    if (isA(v, "NodeList") || isA(v, "HTMLCollection") || isA(v, "DOMTokenList")) return name + "(" + v.length + ") [" + many(Array.from(v), inner) + "]";
    if (isA(v, "Event")) return name + " {type: '" + v.type + "', target: " + inner(v.target) + "}";
    return (name && name !== "Object" ? name + " " : "") + "{" + many(Object.keys(v), function (k) { return (/^[\w$]+$/.test(k) ? k : "'" + k + "'") + ": " + inner(v[k]); }) + "}";
  }

  /* The console. */
  var lines = [], times = [], room = 200;
  function print(kind, args) {
    var text = Array.from(args).map(function (a) { return show(a, 0); }).join(" ");
    if (lines.length < 5000) { lines.push(text); times.push(now()); }
    if (room-- > 0) tell({ line: { kind: kind, text: text.slice(0, 2000) } }); else if (room === -1) tell({ line: { kind: "note", text: "There is more, but only the first 200 lines are shown." } });
  }
  var say = function (kind) { return function () { print(kind, arguments); }; }, note = function (text) { print("note", [text]); };
  Object.assign(w.console, {
    log: say("log"), info: say("log"), debug: say("log"), dir: say("log"), table: say("log"), group: say("log"), groupEnd: function () {}, warn: say("warn"), error: say("error"),
    assert: function (ok) { if (!ok) print("error", ["Assertion failed:"].concat(Array.from(arguments).slice(1))); }, clear: function () { lines.length = times.length = 0; room = 200; tell({ clear: true }); },
  });
  w.alert = function (text) { note("alert: " + (text === undefined ? "" : text)); };
  w.confirm = function (text) { note("confirm: " + (text === undefined ? "" : text) + " (answered yes)"); return true; };
  w.prompt = function () { note("prompt() has no window here. Put the value in a variable instead."); return null; };

  /* Mistakes. The first one is kept for the checks. */
  var began = true, held = null, failed = null, stopped = null, loopLine = 0, plain = function (text) { return text; };
  /* A React component is named in the list of steps that led to a mistake. */
  function lineIn(e) { var m = /App\.jsx:(\d+)/.exec((e && e.stack) || ""); return m ? Number(m[1]) : 0; }
  function fail(text, line) { failed = failed || { text: text, line: line }; tell({ error: { text: text, line: line } }); }
  w.addEventListener("error", function (e) {
    if (!e.message) return;
    e.preventDefault();
    var text = e.error && e.error === stopped ? stopped.message : String(e.message).replace(/^Uncaught /, "").replace(/Failed to execute '\w+' on '\w+': /, "");
    if (e.error && e.error === stopped) fail(text, loopLine); else if (began) fail(plain(text), set.react ? lineIn(e.error) : e.lineno || 0); else held = { text: text, line: e.lineno || 0 };
  });
  w.addEventListener("unhandledrejection", function (e) { e.preventDefault(); if (e.reason && e.reason === stopped) fail(stopped.message, loopLine); else fail("In a promise: " + show(e.reason, 0), 0); });

  /* Loops. Every turn asks here first. A page that never rests can't be stopped from outside. */
  var busy = false, from = 0, turns = 0;
  function guard(above) {
    if (!busy) { busy = true; turns = 0; from = clock.now(); realTimeout(function () { busy = false; }, 0); }
    if ((++turns & 63) === 0 && clock.now() - from > 1200) {
      stopped = new RangeError("This loop never ends, so it was stopped. Check what should make it stop.");
      /* The browser would name the line of this throw. The loop is one or two steps further out. */
      var steps = String(stopped.stack).match(/:\d+:\d+\)?$/gm) || []; loopLine = set.react ? lineIn(stopped) : parseInt((steps[above] || ":0").slice(1), 10) || 0;
      throw stopped;
    }
  }
  var kit = {
    b: function () { began = true; }, g: function () { guard(2); },
    o: function (it) {
      if (it === null || it === undefined || typeof it[Symbol.iterator] !== "function") throw new TypeError(show(it, 1) + " is not iterable");
      return (function* () { for (var x of it) { guard(2); yield x; } })();
    },
    t: function (l) { asked = l; },
  };
  function run(code) { began = false; var s = d.createElement("script"); s.textContent = code; d.body.append(s); s.remove(); return began; }

  /* Timers, storage and a server, all of them pretend enough to be safe and real enough to learn from. */
  /* The pretend clock of the checks. What should happen later stands in a line, and "time" jumps to the next one as soon as all is quiet. */
  var queue = [], count = 0, bell = new MessageChannel(), rung = [], reading = 0;
  bell.port1.onmessage = function () { rung.shift()(); };
  function turn(f) { rung.push(f); bell.port2.postMessage(0); }
  function later(f, ms, again) { ms = Math.max(again ? 4 : 0, Number(ms) || 0); queue.push({ id: ++count, n: count, at: time + ms, again: again ? ms : 0, f: f }); return count; }
  function drop(id) { queue = queue.filter(function (x) { return x.id !== id; }); }
  /* Promises, answers that are being read and what React still has to draw all come first. */
  function quiet(then) { var calm = 0; (function look() { calm = reading ? 0 : calm + 1; if (calm > 6) then(); else turn(look); })(); }
  function drive(over) {
    quiet(function () {
      if (over()) return;
      var next = queue.reduce(function (a, b) { return !a || b.at < a.at || (b.at === a.at && b.n < a.n) ? b : a; }, null);
      if (next) { time = next.at; busy = false; if (next.again) { next.at += next.again; next.n = ++count; } else drop(next.id); turn(next.f); }
      drive(over);
    });
  }
  function after(f, ms) { return set.judge ? later(f, ms) : realTimeout(f, ms); }
  if (set.judge) {
    ["Timeout", "Interval"].forEach(function (k) {
      w["set" + k] = function (f, ms) { var rest = Array.from(arguments).slice(2); return later(function () { if (typeof f === "function") f.apply(w, rest); }, ms, k === "Interval"); };
      w["clear" + k] = drop;
    });
    w.requestAnimationFrame = function (f) { return later(function () { f(time); }, 16); }; w.cancelAnimationFrame = drop;
    if (w.HTMLElement) w.HTMLElement.prototype.focus = function () {};
  }
  function store(start, kept) {
    var m = new Map(Object.entries(start || {})), changed = function () { if (kept) tell({ store: Object.fromEntries(m) }); };
    var api = {
      getItem: function (k) { return m.has(String(k)) ? m.get(String(k)) : null; }, setItem: function (k, v) { m.set(String(k), String(v)); changed(); },
      removeItem: function (k) { m.delete(String(k)); changed(); }, clear: function () { m.clear(); changed(); }, key: function (i) { return Array.from(m.keys())[i] || null; },
    };
    return new Proxy(api, {
      get: function (_, k) { return k === "length" ? m.size : k in api ? api[k] : m.get(k); }, set: function (_, k, v) { api.setItem(k, v); return true; },
      deleteProperty: function (_, k) { api.removeItem(k); return true; },
    });
  }
  Object.defineProperty(w, "localStorage", { configurable: true, value: store(set.store, true) });
  Object.defineProperty(w, "sessionStorage", { configurable: true, value: store({}, false) });
  var calls = [];
  function read(res) {
    ["json", "text"].forEach(function (k) { var real = res[k].bind(res), end = function () { reading--; }; res[k] = function () { reading++; var p = real(); p.then(end, end); return p; }; });
    return res;
  }
  w.fetch = function (address, options) {
    var o = options || {}, path = String((address && address.url) || address).replace(/^https?:\/\/[^/]+/, ""), method = String(o.method || "GET").toUpperCase(), call = { path: path, method: method, body: o.body, from: now(), to: Infinity };
    calls.push(call);
    return new Promise(function (ok, no) {
      var r = set.api[(method === "GET" ? "" : method + " ") + path];
      after(function () {
        call.to = now();
        if (r && r.fails) return no(new TypeError("Failed to fetch"));
        ok(read(new w.Response(JSON.stringify(r ? r.body : { message: "Not found" }), { status: r ? r.status || 200 : 404, headers: { "Content-Type": "application/json" } })));
      }, (r && r.ms) || 300);
    });
  };
  /* A form or a link that isn't stopped would take the page away. */
  w.addEventListener("submit", function (e) { if (!e.defaultPrevented) { e.preventDefault(); left = true; note("The form tried to load a new page. Call event.preventDefault() first."); } });
  w.addEventListener("click", function (e) { if (e.target && e.target.closest && e.target.closest("a[href]")) e.preventDefault(); });

  /* What the checks can ask. */
  var asked = [], left = false, hint = "";
  function same(a, b) {
    if (typeof a === "number" && typeof b === "number") return Object.is(a, b) || Math.abs(a - b) < 1e-9;
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    if (a instanceof Map || a instanceof Set) return a.constructor === b.constructor && same(Array.from(a), Array.from(b));
    var x = Object.keys(a), y = Object.keys(b);
    return x.length === y.length && x.every(function (k) { return Object.prototype.hasOwnProperty.call(b, k) && same(a[k], b[k]); });
  }
  function find(s) { var el = typeof s === "string" ? d.querySelector(s) : s; if (!el) throw new Error("There is no " + s + " on the page."); return el; }
  function words(el) { return el.textContent.replace(/\s+/g, " ").trim(); }
  var t = {
    lines: lines, calls: calls, now: now, same: same, get left() { return left; },
    said: function (text) { var hit = lines.some(function (l) { return l.trim() === String(text); }); if (!hit) hint = lines.length ? "Your console says: " + lines.slice(0, 4).join(" / ") + (lines.length > 4 ? " / …" : "") : "Nothing was printed."; return hit; },
    /* Only these lines, in this order. */
    only: function (list) { var hit = same(lines.map(function (l) { return l.trim(); }), list.map(String)); if (!hit) hint = lines.length ? "Your console says: " + lines.slice(0, 6).join(" / ") + (lines.length > 6 ? " / …" : "") : "Nothing was printed."; return hit; },
    at: function (text) { var i = lines.indexOf(String(text)); return i < 0 ? -1 : times[i]; },
    wait: function (ms) { return new Promise(function (ok) { after(ok, ms); }); },
    all: function (s) { return Array.from(d.querySelectorAll(s)); }, one: find,
    text: function (s) { return words(find(s)); }, texts: function (s) { return t.all(s).map(words); },
    /* Asks the styles and not the size: browsers don't always lay out a frame that nobody sees. */
    seen: function (s) {
      var el = typeof s === "string" ? d.querySelector(s) : s; if (!el || !el.isConnected || w.getComputedStyle(el).visibility !== "visible") return false;
      for (; el; el = el.parentElement) { var look = w.getComputedStyle(el); if (look.display === "none" || look.opacity === "0") return false; }
      return true;
    },
    click: function (s) { find(s).click(); return true; },
    type: function (s, text) { var el = find(s); el.value = text; ["input", "change"].forEach(function (k) { el.dispatchEvent(new w.Event(k, { bubbles: true })); }); return true; },
    press: function (key, s) { ["keydown", "keyup"].forEach(function (k) { (s ? find(s) : d.body).dispatchEvent(new w.KeyboardEvent(k, { key: key, code: key, bubbles: true, cancelable: true })); }); return true; },
    send: function (s) { find(s).requestSubmit(); return true; },
  };
  /* What happens before every check. */
  var ready = function () {}, blank = function () { return ""; };
  /* One check, with the clock running until it has its answer. Nine pretend seconds are the most it gets. */
  function asking(check) {
    var over = false, last = 0, end = function () { over = true; drop(last); }, job = Promise.race([check(t), new Promise(function (ok) { last = later(ok, 9000); })]);
    job.then(end, end); drive(function () { return over; }); return job;
  }
  async function judge() {
    var out = [];
    if (!set.react) run("cc$.t([" + set.tests.map(function (x) { return "async(t)=>(" + x.test + "\n)"; }).join(",") + "]);cc$.b()"); began = true;
    for (var i = 0; i < set.tests.length; i++) {
      var ok = false, x = set.tests[i]; hint = "";
      try {
        ready(); if (!asked[i]) throw new Error("Your code has to run first");
        var got = await asking(asked[i]);
        if ("want" in x) { ok = same(got, x.want); if (!ok) hint = "It should be " + show(x.want, 1) + ", and yours is " + show(got, 1) + "."; } else ok = got === true;
      } catch (e) { hint = e === stopped ? stopped.message : e instanceof Error ? e.message + (/[.!?]$/.test(e.message) ? "" : ".") : show(e, 1); }
      out.push({ ok: ok, hint: ok ? "" : hint || blank() });
    }
    tell({ done: { checks: out, error: failed, lines: lines.slice(0, 60) } });
  }

  /*REACT*/
  Object.defineProperty(w, "cc$", { value: Object.freeze(kit) });
  if (!run(set.code) && !run(set.spare)) { began = true; if (held) fail(held.text, held.line); }
  began = true;
  if (set.judge) w.addEventListener("load", function () { realTimeout(judge, 5); });
})`;
