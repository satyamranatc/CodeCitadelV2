# JavaScript Again: Objects and Lists
part: Stage 1: Before React
> Keeping things together, unpacking them in one line, and why you change a copy and not the original.
---
## The original on the wall
In the office there's a timetable on the wall. Somebody takes a pen, crosses out "Monday" and writes "Tuesday". Next day there's trouble. Nobody saw *that* something had changed. The paper on the wall was the same one as always.

In another office there's a rule: nobody writes on the paper. If something changes, a *new* sheet is hung up. Everybody passing by sees at once: new sheet, so something's different.

React is the second office. This chapter explains why, and how you hang up new sheets without much work.

## Together what belongs together
```run
const student = { name: "Asha", batch: "Evening", marks: [78, 92] };

console.log(student.name);
console.log(student.marks[0], student.marks.at(-1), student.marks.length);
```

An **object** has names, a list, called **array**, has numbers starting with 0.

## Unpacking
```run
const student = { name: "Asha", batch: "Evening", city: "Indore" };

const { name, city, phone = "not given" } = student;
console.log(name, city, phone);

const [first, second] = ["Gold", "Silver", "Bronze"];
console.log(first, second);
```

It's called **destructuring**. Like unpacking a tiffin: you say which boxes you want on the table. In an object the *name* counts, in a list the *place*.

You'll see both in every React file:

```js
function Card({ title, price }) { }         // unpacked from the object of props
const [count, setCount] = useState(0);      // unpacked from a list with two things
```

There's no magic behind the second line. `useState` gives back a list of two, and you choose the names.

## Two names, one thing
```run
const a = { city: "Indore" };
const b = a;
b.city = "Bhopal";

console.log(a.city);
console.log(a === b, { city: "Indore" } === { city: "Indore" });
```

`b = a` didn't copy anything. Now there are two name tags on one box. And two boxes with the same content aren't *the same*. With objects and lists, `===` asks: is it the very same box?

That's exactly the question React asks: "Is it a different box from before?" If not, it does nothing. That's why the new sheet.

## New sheets with three dots
```run
const old = { name: "Asha", batch: "Evening", fees: 1500 };
const next = { ...old, batch: "Morning" };

console.log(old.batch, "->", next.batch);
console.log(next);
```

`...old` means "pour everything out here". What stands after it wins. It's called **spread**. For lists:

```run
const teas = ["Masala", "Ginger", "Plain"];

console.log([...teas, "Lemon"]);                          // add
console.log(teas.filter((t) => t !== "Ginger"));          // take away
console.log(teas.map((t) => (t === "Plain" ? "Green" : t))); // change one
console.log(teas);                                        // the old sheet, untouched
```

Learn these three by heart. Add, take away, change: that's all you'll ever do with lists in React.

## Which ones write on the wall?
| Change the original | Make a new one |
|---|---|
| `push`, `unshift` | `[...list, x]`, `[x, ...list]` |
| `pop`, `splice` | `filter`, `slice` |
| `sort`, `reverse` | `toSorted`, `toReversed` |
| `list[2] = x` | `list.with(2, x)`, `map` |
| `user.name = x` | `{ ...user, name: x }` |

## A box in a box
```run
const user = { name: "Asha", address: { city: "Indore", pin: "452001" } };

const moved = { ...user, address: { ...user.address, city: "Pune" } };
console.log(user.address.city, "->", moved.address.city);
```

The three dots only go *one* floor deep. The inner box is still the same one, so you copy it as well. If that annoys you: keep your boxes flat.

::: mistake
`user.name = "Kabir"` and wondering why the screen doesn't change. The data has changed. But it's the same box, so React says: "Nothing new here."
:::

### A "stupid" question: isn't it slow, always copying everything?
Sounds like it, but it isn't. Only the outer box is new. What's inside is shared, not copied. And in return React can see with a single look whether something is different.

## Check yourself
::: ask Why is {} === {} false?
They're two different boxes. `===` compares whether it's the same box, not the content.
:::
::: ask How do you change the third item of a list without touching the original?
`list.with(2, newOne)` or `list.map((x, i) => (i === 2 ? newOne : x))`.
:::
::: ask What does { ...user, name: "Kabir" } do?
A new object with everything from user, but a different name.
:::
::: ask Interview: why must you not change state directly in React?
React compares whether it got a new object. If you change the old one, the box is the same, and React sees no reason to draw again.
:::
::: try A basket: [{ id: 1, name: "Pen", n: 2 }, { id: 2, name: "Book", n: 1 }]. Raise the pen to 3 without changing the original.
`map`, and inside it a spread. Print old and new to check.
:::

::: remember
Nobody writes on the wall. New sheet, three dots. Add, take away, change: spread, filter, map.
:::
