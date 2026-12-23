# JavaScript Again: Small Signs
part: Stage 1: Before React
> Template strings, spread and rest, optional chaining, and how to read a line that looks like a secret code.
---
## Like SMS in 2005
"C u 2moro @ 5." Your grandmother would think it's a mistake. You read it without noticing. It isn't difficult, it's only *short*, and you've seen it a hundred times.

Modern JavaScript is like that. The signs aren't clever, they're abbreviations for something you already know. In this chapter I write the long version beside each one.

## Text with holes
```run
const name = "Asha", n = 3;

console.log("Hello " + name + ", you have " + n + " tests.");
console.log(`Hello ${name}, you have ${n} ${n === 1 ? "test" : "tests"}.`);
```

The slanted quotes make a text with holes. In `${ }` you may write anything that gives a value.

In React you use it for class names: `` className={`card ${open ? "is-open" : ""}`} ``.

## Three dots, two jobs
**Pouring out** you know. The other job is **collecting the rest**:

```run
const { name, ...rest } = { name: "Asha", city: "Indore", age: 21 };
console.log(name);
console.log(rest);

const sum = (...numbers) => numbers.length;
console.log(sum(4, 8, 15));
```

How do you know which is which? On the right of `=`, or in a call, it pours. On the left, or in the brackets of a new function, it collects. In React:

```js
function Button({ children, ...rest }) {     // collect whatever else came
  return <button {...rest}>{children}</button>; // and pour it onto the real button
}
```

## The careful question mark
```run fails
const order = { customer: null };
console.log(order.customer.name);
```

The most famous error in the world. You've certainly seen it: *Cannot read properties of null*. It means: "You're looking for something in a box that isn't there."

```run
const order = { customer: null };

console.log(order.customer?.name);
console.log(order.customer?.name ?? "No name");
console.log(order.items?.[0], order.print?.());
```

`?.` means: "If there's something, go on. If not, stop politely and say `undefined`." With data from a server, that's half your life.

::: mistake
Question marks everywhere, `a?.b?.c?.d`, just to be safe. Then nothing ever breaks loudly, it's just quietly empty, and you search for hours. Put one only where something *may* be missing.
:::

## Short ways of writing objects
```run
const name = "Asha", city = "Indore", field = "email";

const user = { name, city, [field]: "a@example.com", hello() { return "Hi"; } };
console.log(user.name, user.email, user.hello());
```

- `{ name }` is `{ name: name }`.
- `[field]` in square brackets takes the *value* of the variable as the name. With that you'll handle a whole form with one function in chapter 19.

## Reading a real line
Now a line from a real project. Don't be frightened, breathe:

```js
setUsers((old) => old.map((u) => (u.id === id ? { ...u, ...changes } : u)));
```

@art lines
{"title":"From the inside to the outside","rows":[["old.map(...)","A new list from the old one"],["u.id === id ? … : u","Is it the one? Otherwise leave it as it is"],["{ ...u, ...changes }","A new sheet: everything old, then the changes on top"],["(old) => …","A recipe that gets the old value"],["setUsers(…)","Hang up the new list"]]}
"Take the list, and change only the one with this id." One sentence.
@end

When a line overwhelms you, do exactly that. Begin at the inside, name every part in your own language, then go outwards. In Hindi, if you like. The computer doesn't mind.

::: class
Reading code is like listening to fast speech in a foreign language. You don't get faster by listening faster. You take a sentence apart, slowly, ten times. The eleventh one you understand by yourself.
:::

### A "stupid" question: do I have to write as short as that?
No. Write it so that you'll still understand it in two months. Three clear lines are better than one brilliant one. But you must be able to *read* the short ones, because others write them.

## Check yourself
::: ask What does user?.address?.city give when user is missing?
`undefined`, without an error.
:::
::: ask Where do three dots pour, and where do they collect?
They pour where values are used, in a new object, list or call. They collect where you're unpacking or taking in parameters.
:::
::: ask What is { [key]: value }?
An object whose field name comes from the variable `key`.
:::
::: ask Interview: what is the difference between rest and spread?
The same three dots. Spread takes something apart into single pieces, rest gathers single pieces into one list or object.
:::
::: try Look for the longest line in some React project on GitHub, and translate it into one sentence.
Write the sentence above it as a comment. Then check whether the sentence is shorter than the line. If not, the line was too long.
:::

::: remember
It isn't difficult, it's only short. Read from the inside to the outside. `?.` for what may be missing.
:::
