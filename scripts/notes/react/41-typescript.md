# TypeScript with React
part: Stage 6: Professional React
> Labels on the boxes: types for props, state, events and data, only what you need every day.
---
## Labels on the spice jars
In a kitchen without labels you know your way around: the red one is chilli. Then your mother-in-law comes to visit and cooks for you. Too bad that the red one was sweet paprika.

JavaScript is a kitchen without labels. As long as you're alone and it's *today*, that's fine. TypeScript sticks labels on. And if somebody wants to put chilli in the kheer, someone calls "Stop!" *before* the stove is on.

It only looks while you're writing. In the finished app there's nothing left of it.

## Props with labels
```tsx
type CourseProps = {
  name: string;
  weeks: number;
  level?: "beginner" | "advanced";       // ? may be missing. Only these two words
  tags: string[];
  onBook: (id: string) => void;          // a function that gives nothing back
  children?: React.ReactNode;            // anything that can be shown
};

export function Course({ name, weeks, level = "beginner", tags, onBook, children }: CourseProps) { … }
```

Now try `<Course name="SQL" weeks="six" />`. A red line, at once: *Type 'string' is not assignable to type 'number'*. And `tags` is missing too. You haven't even saved yet.

The real present isn't the red line. It's that the editor *offers* you everything that fits when you type `<Course `. You no longer have to look it up.

## "Only these words"
`"beginner" | "advanced"` is called a **union**, one of these. It's the most useful thing in the whole of TypeScript. Look what it does with the states of a request:

```tsx
type Answer =
  | { state: "loading" }
  | { state: "error"; message: string }
  | { state: "ready"; courses: Course[] };

function List({ answer }: { answer: Answer }) {
  if (answer.state === "loading") return <Spinner />;
  if (answer.state === "error") return <p>{answer.message}</p>;
  return <ul>{answer.courses.map((c) => <li key={c.id}>{c.name}</li>)}</ul>;
}
```

`answer.courses` only exists when `state` is "ready", and TypeScript *knows* that. If you want to get at it earlier, it calls stop. The mistake "loading and yet there's data" can't be written down any more.

## State
```tsx
const [n, setN] = useState(0);                          // it sees that this is a number
const [user, setUser] = useState<User | null>(null);    // here you have to say it
const [items, setItems] = useState<Item[]>([]);         // an empty list of WHAT?
const field = useRef<HTMLInputElement>(null);
```

Usually it works things out by itself. Only help it where the beginning is empty.

## Events
```tsx
function change(e: React.ChangeEvent<HTMLInputElement>) { setText(e.target.value); }
function send(e: React.FormEvent<HTMLFormElement>) { e.preventDefault(); }
```

Nobody knows that by heart. The trick: write it *directly* into the JSX, `onChange={(e) => …}`, move the mouse over `e`, and copy what it says there.

## Building on real elements
```tsx
type ButtonProps = React.ComponentProps<"button"> & { kind?: "solid" | "quiet" };

export function Button({ kind = "solid", ...rest }: ButtonProps) {
  return <button data-kind={kind} {...rest} />;
}
```

"Everything a real button can take, *and* a kind." One line, and `disabled`, `type`, `aria-label` are right.

## What comes from outside
```tsx
const course = (await res.json()) as Course;   // You claim it. Nobody checks
```

TypeScript believes you *everything*. If the server sends something else, it breaks at a completely different place. For data from outside, check it for real, with Zod for example:

```tsx
const Course = z.object({ id: z.string(), name: z.string(), weeks: z.number() });
type Course = z.infer<typeof Course>;          // the type comes along as a present

const course = Course.parse(await res.json()); // complains here, and clearly
```

::: mistake
`any`. It means: "Look away." One `any`, and it spreads through everything that touches it. If you really don't know what something is, write `unknown`. Then you have to check before you use it.
:::

::: class
A spelling checker doesn't write a good story for you. But you can't send off a letter any more that begins with "Dear Mahdam".
:::

### A "stupid" question: do I have to learn it now, or first JavaScript?
First JavaScript, first React. If you don't yet know what `map` does, the labels only confuse you. But then soon: most jobs expect it, and after two weeks you won't want to go back.

## Check yourself
::: ask What does level?: "a" | "b" mean?
May be missing, and if it's there, then only one of these two words.
:::
::: ask When do you have to help useState?
When the start value doesn't say it: `null`, or an empty list.
:::
::: ask Does TypeScript check what the server sends?
No. It has gone by the time the app runs. For that you need a check such as Zod.
:::
::: ask Interview: what does TypeScript bring to a React project?
Mistakes become visible while writing, props are documentation that's always right, and changes in large projects become safe, because all the affected places are marked. Unions make impossible states impossible.
:::
::: try Turn your Button from "Styling" into TypeScript. Then try to use it wrongly in five ways.
How many of them does it catch? And which one does it let through?
:::

::: remember
Labels on the jars. Unions for states. Help only where it begins empty. And never simply believe what comes from outside.
:::
