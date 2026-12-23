# Checking a Form
part: Talking to the reader
> Required, pattern and friendly messages: checks the browser does for you, and the one it can't.
---
You hand in a form, and the man behind the glass says: "Wrong." You ask: "What's wrong?" - "Look for yourself." You go to the back of the queue. How do you feel? Remember that feeling. Many forms on the web make people feel like that, a thousand times a day.

## The browser checks for you
```live
<form>
  <label>Name <input name="name" required minlength="2"></label>
  <label>Email <input type="email" name="email" required></label>
  <label>PIN code <input name="pin" inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6"></label>
  <label>Age <input type="number" name="age" min="14" max="99"></label>
  <button>Send</button>
</form>
%%
form { display: grid; gap: 12px; max-width: 320px; }
label { display: grid; gap: 4px; }
input, button { font: inherit; padding: 10px; border: 1px solid #9fb0b6; border-radius: 8px; }
input:user-invalid { border-color: #b3261e; background: #fdf0ef; }
input:user-valid { border-color: #0b7050; }
button { background: #006666; color: white; border: 0; }
```

Type a wrong email and leave the field. It turns red, without a line of JavaScript. On a real page, *Send* would also refuse and show a message.

| Attribute | Rule |
|---|---|
| `required` | May not be empty |
| `minlength`, `maxlength` | How many letters |
| `min`, `max`, `step` | For numbers and dates |
| `type="email"`, `type="url"` | Must look like one |
| `pattern` | Must fit this pattern |
| `accept` | Which files are offered. Only a suggestion |

## Reading a pattern
A pattern is a small language of its own, a *regular expression*. This is a PIN code:

@art tokens
{"unit":"part","lines":[{"name":"[1-9][0-9]{5}","items":[["[1-9]","one digit, not zero"],["[0-9]","any digit"],["{5}","exactly five of them"]]}]}
Six digits, and the first one isn't zero.
@end

| For | Pattern |
|---|---|
| Indian mobile number | `[6-9][0-9]{9}` |
| PAN | `[A-Z]{5}[0-9]{4}[A-Z]` |
| Only letters and spaces | `[A-Za-z ]+` |

Be careful with names. `[A-Za-z ]+` throws out O'Brien, José and आशा. For names, `required` is enough.

## When does it turn red?
| In CSS | True when |
|---|---|
| `:invalid` | It's wrong, even before anyone typed |
| `:user-invalid` | It's wrong, and the person has already been there |

::: mistake
Using `:invalid`. The empty form then opens all in red, and you're scolded before you've written a letter. Take `:user-invalid`.
:::

::: class
A good form is like a good clerk. A bad one takes your paper, says "wrong", and gives it back. A good one points: "Your PIN code has only five digits, please look again." And you don't have to fill in everything from the beginning.
:::

## A message that helps
```live
<form>
  <label for="ph">Mobile number</label>
  <input id="ph" type="tel" aria-describedby="ph-help ph-bad" aria-invalid="true" value="98260">
  <p id="ph-help">10 digits, without +91.</p>
  <p id="ph-bad" class="bad">This has 5 digits. A mobile number has 10.</p>
</form>
%%
form { max-width: 320px; }
input { font: inherit; width: 100%; box-sizing: border-box; padding: 10px; border: 2px solid #b3261e; border-radius: 8px; margin-top: 4px; }
p { margin: 6px 0 0; color: #5b6b73; font-size: 0.9rem; }
.bad { color: #b3261e; }
```

- Say **what's wrong** and **what to do**. "Invalid input" says neither.
- Put it right at the field, not on top of the page.
- `aria-describedby` connects the words to the field, so they're read aloud with it.
- Don't rely on the colour alone. Some people don't see red.

## Your own words
```html
<input id="pin" pattern="[1-9][0-9]{5}" required>
<script>
  const pin = document.querySelector("#pin");
  pin.addEventListener("input", () => pin.setCustomValidity(""));
  pin.addEventListener("invalid", () => pin.setCustomValidity("Please write the 6 digits of your PIN code."));
</script>
```

The first line matters: as long as a message is set, the field counts as wrong, even when it's right again.

If you want to check everything yourself, write `novalidate` on the form.

## The check that counts is on the server
Anyone can press F12 and delete `required`, or send a request without your page. So checks in the browser are *politeness*. Checks on the server are *safety*.

@art compare
{"left":{"title":"In the browser","sub":"For the person","points":["Answers at once","Works without the internet","Anyone can switch it off"]},"right":{"title":"On the server","sub":"For your data","points":["Nobody can go around it","Knows whether the email is taken","The answer takes a moment"]}}
You always need the right one. The left one makes it pleasant.
@end

### A "stupid" question: if the server checks everything again, why do I check in the browser at all?
For the person. They see at once that a digit is missing, instead of waiting for an answer and losing what they typed. One check is kindness, the other is a lock. You need both.

## Check yourself
::: ask Is a form safe when every field has required and pattern?
No. Both can be removed in the browser. The server must check again.
:::
::: ask Why :user-invalid and not :invalid?
`:invalid` is true from the first second on an empty required field. `:user-invalid` waits until the person has used it.
:::
::: ask What does this pattern allow: [6-9][0-9]{9}?
Ten digits, the first between 6 and 9.
:::
::: ask Interview: how do you make an error message accessible?
Text beside the field, connected with `aria-describedby`, the field marked with `aria-invalid="true"`, and not by colour alone. After sending, I put the focus on the first wrong field.
:::
::: try Add checks to your admission form, and write a helpful message for every field.
Give it to somebody at home. Say nothing, only watch. Where they stop, your form isn't finished.
:::

::: remember
The browser helps the person, the server protects the data. Say what's wrong and how to put it right.
:::
