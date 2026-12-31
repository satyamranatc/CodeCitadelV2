/**
 * What the room of `js-room.ts` also does for React. It is text and becomes a part of that script, so it sees everything there: `set`, `kit`, `t`,
 * `fail`, `print`. React itself (`public/react-practice.js`) is already on the page. It is the one that explains mistakes, and what it says is
 * put into plain words here. Every check begins with the app opened new, with an empty storage and no timer left from the check before.
 */
export const REACT = String.raw`
  var R = w.cc$R, K = w.cc$K, box = d.getElementById("root"), root = null, App = null, warned = [], focused = null, timers = new Set(), ears = [], endless = false, enough = new Error("");
  delete w.cc$R;
  var PLAIN = [
    [/unique "key" prop/, "Give every item of this list its own key, such as key={item.id}. React uses it to tell the items apart."],
    [/two children with the same key, .([^\x60]*)./, "Two items of a list have the same key: $1. Every key has to be different."],
    [/Too many re-renders/, "This component changes its state while it is being drawn, so it is drawn again and again. Put the change into a function, such as onClick={() => setCount(count + 1)}."],
    [/Maximum update depth exceeded/, "An effect changes the state, and the new state starts the effect again, without end. Check the list in the square brackets of useEffect."],
    [/Objects are not valid as a React child \(found: ([^)]*)\)/, "An object can’t be shown on the page ($1). Show one of its values, such as {user.name}."],
    [/Functions are not valid as a React child/, "A function can’t be shown on the page. Call it with (), or write a component as a tag, such as <Card />."],
    [/Element type is invalid[\s\S]*?but got: ([\w ]+)/, "One of your tags isn’t a component, it is $1. Check how its name is written."],
    [/Rendered (?:more|fewer) hooks|change in the order of Hooks/, "Hooks such as useState have to run every time, and always in the same order. Take them out of an if, a loop, or the lines after an early return."],
    [/Invalid hook call/, "A hook such as useState only works at the top of a component or of your own hook."],
    [/without an .onChange. handler/, "This field has a value but no onChange, so nobody can change it."],
    [/uncontrolled input to be controlled/, "The value of this field was undefined at first. Give its state a start, such as an empty text."],
    [/controlled input to be uncontrolled/, "The value of this field became undefined. Give it a text every time."],
    [/Invalid DOM property .([\w-]+)..*Did you mean .([\w-]+)./, "In JSX, $1 is written $2."],
    [/Invalid event handler property .(\w+)..*Did you mean .(\w+)./, "In JSX, $1 is written $2."],
    [/Expected .(\w+). listener to be a function/, "$1 needs a function, such as $1={() => save()}. Without the arrow it is called at once, while the page is drawn."],
    [/style. prop expects a mapping/, 'style needs an object, such as style={{ color: "red" }}.'],
    [/The tag <([^>]+)> is unrecognized/, "The browser knows no tag <$1>. The name of a component starts with a capital letter."],
    [/<([^>]+)> is using incorrect casing/, "<$1> was taken for a tag of the browser. The name of a component starts with a capital letter."],
    [/Cannot update a component/, "This component changes the state of another one while it is being drawn. Do it in a click or in an effect."],
    [/must not return anything besides a function/, "An effect may only give back a function that tidies up. An async function gives back a promise, so write it inside the effect and call it there."],
    [/Received NaN for the .(\w+)./, "$1 is NaN, which means a calculation with something that isn’t a number."],
    [/^(?:\w*Error: )?([A-Z]\w*) is not defined/, "There is no component called $1. Check its name, or write it first."],
    [/^(?:\w*Error: )?(use[A-Z]\w*) is not defined/, "$1 has to be imported first: import { $1 } from 'react';"],
    [/void element tag/, "This tag can’t have anything inside it. Close it at once, such as <input />."],
  ];
  plain = function (text) {
    text = String(text);
    for (var i = 0; i < PLAIN.length; i++) { var m = PLAIN[i][0].exec(text); if (m) return PLAIN[i][1].replace(/\$(\d)/g, function (_, n) { return m[n]; }); }
    return text.split(/\n| See https| Check the render method/)[0];
  };
  function heard(args) {
    var list = Array.from(args), text = typeof list[0] === "string" ? list.shift().replace(/%[sdoOc]/g, function (s) { var v = list.shift(); return s === "%c" ? "" : String(v); }) : show(list[0], 0);
    if (/not wrapped in act|testing environment|DevTools|error boundary|recreate this component tree/.test(text)) return;
    warned.push(text);
    var line = lineIn({ stack: R.react.captureOwnerStack && R.react.captureOwnerStack() });
    /* From here on nothing more is drawn. It would go on for ever, and take the whole page with it. */
    if (/Maximum update depth/.test(text)) { if (!endless) { endless = true; fail(plain(text), line); } return; }
    print("warn", [plain(text) + (line ? " (line " + line + ")" : "")]);
  }
  K.error = K.warn = function () { heard(arguments); };
  function broken(e, info) { if (e && e.errors) e = e.errors[0]; if (e === enough) return; fail(e === stopped ? "This never comes to an end, so it was stopped. " + (loopLine ? "Look at the loop, or at what draws the component again and again." : "Something draws the component again and again.") : e instanceof Error ? plain(e.message) : show(e, 1), lineIn(e) || lineIn({ stack: info && info.componentStack })); }

  /* Timers and listeners are counted, so that a check can see whether a component tidies up. */
  ["Timeout", "Interval"].forEach(function (k) {
    var begin = w["set" + k], stop = w["clear" + k].bind(w);
    w["set" + k] = function (f) { var rest = Array.from(arguments).slice(1), id = begin.apply(null, [function () { if (k === "Timeout") timers.delete(id); f.apply(null, arguments); }].concat(rest)); timers.add(id); return id; };
    w["clear" + k] = function (id) { timers.delete(id); stop(id); };
  });
  [w, d].forEach(function (on) {
    var add = on.addEventListener.bind(on), take = on.removeEventListener.bind(on);
    on.addEventListener = function (name, f, o) { if (name !== "selectionchange" && f) ears.push([on, name, f]); add(name, f, o); };
    on.removeEventListener = function (name, f, o) { ears = ears.filter(function (x) { return x[0] !== on || x[1] !== name || x[2] !== f; }); take(name, f, o); };
  });

  /* In a check everything a click causes has happened when the click is over. */
  function act(f) {
    if (!set.judge) return R.dom.flushSync(f);
    w.IS_REACT_ACT_ENVIRONMENT = true;
    try { R.react.act(function () { f(); }); } catch (e) { broken(e); } finally { w.IS_REACT_ACT_ENVIRONMENT = false; }
  }
  function close() { if (root) { var old = root; root = null; act(function () { old.unmount(); }); } }
  function mount(el) {
    close(); var next = d.createElement("div"); next.id = "root"; box.replaceWith(next); box = next;
    root = R.createRoot(box, { onUncaughtError: broken, onCaughtError: function () {}, onRecoverableError: function () {} });
    act(function () { root.render(el); });
  }
  kit.m = { react: R.react, dom: R.dom };
  kit.h = function () { if (endless) throw enough; guard(2); return R.react.createElement.apply(null, arguments); };
  kit.a = function (what, list) { App = what; asked = list; };
  function open() {
    if (typeof App !== "function" && !(App && App.$$typeof)) return fail("What you export has to be a component: a function that gives back JSX.", 0);
    mount(R.react.createElement(App));
  }
  ready = function () { close(); timers.clear(); queue = []; ears = []; calls.length = lines.length = times.length = 0; focused = null; d.title = ""; ["localStorage", "sessionStorage"].forEach(function (k) { w[k].clear(); }); Object.entries(set.store || {}).forEach(function (e) { w.localStorage.setItem(e[0], e[1]); }); if (App) open(); };
  blank = function () { return App && root && !box.childNodes.length ? "The page is empty. Does your component give something back with return?" : ""; };

  if (w.HTMLElement && set.judge) w.HTMLElement.prototype.focus = function () { focused = this; };
  function put(el, text) {
    var kind = el instanceof w.HTMLTextAreaElement ? w.HTMLTextAreaElement : el instanceof w.HTMLSelectElement ? w.HTMLSelectElement : w.HTMLInputElement;
    Object.getOwnPropertyDescriptor(kind.prototype, "value").set.call(el, text);
    el.dispatchEvent(new w.Event(kind === w.HTMLSelectElement ? "change" : "input", { bubbles: true }));
  }
  var plainPress = t.press, plainSend = t.send;
  Object.assign(t, {
    click: function (s) { var el = find(s); act(function () { el.click(); }); return true; },
    type: function (s, text) { var el = find(s); act(function () { put(el, String(text)); }); return true; },
    press: function (key, s) { act(function () { plainPress(key, s); }); return true; },
    send: function (s) { act(function () { plainSend(s || "form"); }); return true; },
    hover: function (s, off) { var el = find(s); act(function () { el.dispatchEvent(new w.MouseEvent(off ? "mouseout" : "mouseover", { bubbles: true, relatedTarget: d.body })); }); return true; },
    /* The element whose own words are these. */
    named: function (text, s) { var el = t.all(s || "button, a, label, [role=tab]").find(function (x) { return words(x) === text || x.getAttribute("aria-label") === text; }); if (!el) throw new Error("There is no button “" + text + "” on the page."); return el; },
    /* Another component in place of the app. */
    show: function (el) { mount(el); return true; },
    /* The page is closed, and opened again. What the browser remembers stays. */
    leave: function () { close(); return true; }, again: function () { close(); open(); return true; },
    value: function (s) { return find(s).value; }, focused: function (s) { return focused !== null && focused === find(s); },
    timers: function () { return timers.size; }, ears: function (name) { return ears.filter(function (x) { return !name || x[1] === name; }).length; },
    warned: function (what) { return warned.some(function (x) { return x.indexOf(what) >= 0; }); },
    /* The page as it is now, for the picture of the goal. */
    snap: function () {
      t.all("input,textarea,select").forEach(function (x) { if (x.type === "checkbox" || x.type === "radio") x.toggleAttribute("checked", x.checked); else if (x.localName === "textarea") x.textContent = x.value; else if (x.localName === "select") Array.from(x.options).forEach(function (o) { o.toggleAttribute("selected", o.selected); }); else x.setAttribute("value", x.value); });
      tell({ snap: box.innerHTML }); return true;
    },
  });
  if (!set.judge) realTimeout(function () { if (!App) return; try { open(); } catch (e) { broken(e); } if (!failed) { tell({ shown: true }); var b = blank(); if (b) note(b); } }, 0);
`;
