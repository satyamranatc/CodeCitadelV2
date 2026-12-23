# Forms and Inputs
part: Talking to the reader
> Fields, labels and buttons, the right keyboard on a phone, and what is really sent.
---
Think of the last form you filled in at an office. A line much too short for your address. "Please fill in field 7b." A pen on a string that doesn't write. Now you're the one who makes the form. You can do to others what was done to you, or you can do it better.

## The smallest useful form
```live
<form action="/enquiry" method="post">
  <label for="name">Your name</label>
  <input id="name" name="name" autocomplete="name">
  <button>Send</button>
</form>
%%
form { display: grid; gap: 8px; max-width: 320px; }
input, button { font: inherit; padding: 10px 12px; border-radius: 8px; border: 1px solid #9fb0b6; }
button { background: #006666; color: white; border: 0; cursor: pointer; }
```

| Part | What for |
|---|---|
| `action` | The address that gets the answers |
| `method` | `get`: into the address. `post`: into the letter |
| `label for` with `id` | Which words belong to which field |
| `name` | The name under which the value is sent |

::: class
A form is an envelope. `action` is the address, each field is a slip of paper, and `name` is what's written on the slip. A slip without a name goes into the bin before the post leaves.
:::

::: mistake
A field without `name`. Everything looks fine, you press Send, and the server gets nothing from that field. `id` is for the label, `name` is for the server. You need both.
:::

## A label is not a placeholder
```live
<p><label>Email <input type="email" placeholder="asha@example.com"></label></p>
<p><label><input type="checkbox"> Send me the syllabus</label></p>
%%
input { font: inherit; }
input[type=email] { display: block; padding: 10px; border: 1px solid #9fb0b6; border-radius: 8px; }
```

Click on the *words*: the field reacts. On a phone that's the difference between hitting a small box and missing it three times. A placeholder disappears as soon as you type, and then nobody knows what the field was for. Use it for an example, never instead of the label.

## The right type brings the right keyboard
```live
<label>Phone <input type="tel" autocomplete="tel"></label>
<label>Date of birth <input type="date"></label>
<label>Marks <input type="number" min="0" max="100" value="80"></label>
<label>Password <input type="password" autocomplete="new-password"></label>
<label>How sure are you? <input type="range" min="0" max="10" value="7"></label>
<label>Colour <input type="color" value="#008080"></label>
%%
body { display: grid; gap: 14px; max-width: 320px; }
label { display: grid; gap: 4px; }
input { font: inherit; padding: 8px; border: 1px solid #9fb0b6; border-radius: 8px; }
[type=range], [type=color] { padding: 0; }
```

| Type | On a phone | Take it for |
|---|---|---|
| `email` | Keyboard with @ | Email addresses |
| `tel` | Number pad | Phone numbers |
| `url` | Keyboard with / | Web addresses |
| `number` | Digits | Amounts you calculate with |
| `date` | Calendar | Dates |
| `search` | A search key | Search fields |
| `file` | Camera and gallery | Uploads |

An Aadhaar number, a PIN code or an OTP is not a `number`: nobody adds PIN codes, and a leading zero would be lost. Use text with a number pad: `inputmode="numeric"`.

For an OTP, `autocomplete="one-time-code"` lets the phone offer the code from the SMS.

## One of many, some of many
```live
<fieldset>
  <legend>Which batch?</legend>
  <label><input type="radio" name="batch" value="morning"> Morning</label>
  <label><input type="radio" name="batch" value="evening" checked> Evening</label>
</fieldset>
<fieldset>
  <legend>What do you know?</legend>
  <label><input type="checkbox" name="knows" value="html"> HTML</label>
  <label><input type="checkbox" name="knows" value="css"> CSS</label>
</fieldset>
<label>City
  <select name="city">
    <option value="">Please choose</option>
    <option>Indore</option>
    <option>Bhopal</option>
  </select>
</label>
<label>Message
  <textarea name="message" rows="3"></textarea>
</label>
%%
body { display: grid; gap: 14px; max-width: 340px; }
fieldset { border: 1px solid #b9c8cc; border-radius: 10px; display: flex; gap: 16px; flex-wrap: wrap; }
label { display: block; }
select, textarea { font: inherit; display: block; width: 100%; box-sizing: border-box; padding: 8px; border: 1px solid #9fb0b6; border-radius: 8px; }
```

- Radio buttons with the *same* `name` are a group: only one can be on.
- `fieldset` with `legend` asks the question for the whole group.
- Up to five choices: show them all. More: `select`.
- If people may type something of their own, `datalist` gives suggestions:

```live
<label>Course <input list="courses"></label>
<datalist id="courses">
  <option>Python</option>
  <option>Java</option>
  <option>Web development</option>
</datalist>
```

## What is really sent?
With `get`, the answers are in the address. Good for searching, because you can share the link:

```text
/search?q=python&city=Indore
```

With `post`, they're in the body of the request. For everything that changes something, and for everything private. A password must never stand in an address: addresses are kept in the history and in logs.

`get` against `post` doesn't mean open against encrypted. Only **https** encrypts.

For files, the form needs one more word:

```html
<form action="/upload" method="post" enctype="multipart/form-data">
  <input type="file" name="photo" accept="image/*">
</form>
```

## Three kinds of buttons
| Written as | What it does |
|---|---|
| `<button>` | Sends the form. That's the default |
| `<button type="button">` | Nothing by itself. For your JavaScript |
| `<button type="reset">` | Empties everything. Nobody ever wanted that |

If your "Show password" button suddenly sends the form, `type="button"` is missing.

### A "stupid" question: why does the page reload when I press my button?
Because a button in a form sends it. That's its job, and the browser goes to the address in `action`. If yours should do something else, write `type="button"`.

## Check yourself
::: ask What is the difference between id and name on a field?
`id` connects it with its label and must be unique. `name` is the key under which the value is sent.
:::
::: ask Why isn't a phone number type="number"?
It isn't an amount. `+91` and leading zeros don't fit, and scrolling the wheel could change it. Take `tel`.
:::
::: ask Two radio buttons can both be switched on. What's wrong?
They have different names. The same `name` makes them a group.
:::
::: ask Interview: when GET, when POST?
GET when I only ask and nothing changes, so it can be shared and cached. POST when something is created or changed, or when the data is private.
:::
::: try Build the admission form of your institute: name, phone, birthday, course, batch, message.
Then use it with the keyboard only: Tab, space, arrows, Enter. If you get stuck, that's a mistake in the HTML.
:::

::: remember
Every field has a label and a name. The right `type` brings the right keyboard. A button that sends nothing has `type="button"`.
:::
