# Arrays
> Many values under one name, counting from zero, going through them, the helpers in Arrays, copying without surprises, and tables with rows and columns.
part: Text and lists
---
Forty students, forty marks. `int marks1, marks2, marks3...` By `marks9` you want to go home. And then somebody asks for the average.

Think of the letter boxes in the hall of an apartment block. One block, one name, and every box has a number. That's an **array**.

## Making one
```run
int[] marks = {88, 72, 95, 61, 79};

System.out.println(marks[0]);
System.out.println(marks[4]);
System.out.println(marks.length);

marks[1] = 74;
System.out.println(marks[1]);
```

`int[]` says: a row of ints. The number in the square brackets is the **index**, and it starts at **0**.

@art cells
{"items":[{"name":"marks","cells":["88","72","95","61","79"],"hot":[0],"note":"index 0 to 4. Five boxes, and the last one is number 4"}]}
The last index is always `length - 1`.
@end

### A "stupid" question: why on earth start at 0?
Don't read the index as "the first, the second". Read it as **how far from the start**. The first box is zero steps away. The computer finds a box by going from the start that many steps along, and that's why it's so quick, for box 3 as for box 3 million.

### If you don't know the values yet
```run
int[] seats = new int[4];
String[] names = new String[3];
boolean[] present = new boolean[2];

System.out.println(Arrays.toString(seats));
System.out.println(Arrays.toString(names));
System.out.println(Arrays.toString(present));
```

`new int[4]` gives you four boxes, and they're never empty of meaning: 0 for numbers, `false` for booleans, `null` for text and objects.

The size is fixed **for ever**. No fifth box will ever grow on this one. If you need something that grows, wait for `ArrayList` in chapter 18.

## Box number 5 doesn't exist
```run fails
int[] marks = {88, 72, 95, 61, 79};
System.out.println(marks[5]);
```

Five boxes, 0 to 4. The message even tells you the index and the length. You'll see this exception often, and it's nearly always a `<=` where a `<` should be.

## Going through all of them
```run
int[] marks = {88, 72, 95, 61, 79};

for (int i = 0; i < marks.length; i++) {
    System.out.print(i + ":" + marks[i] + "  ");
}
System.out.println();

for (int m : marks) {
    System.out.print(m + " ");
}
```

The second is the short **for each** loop. Read it as "for every m in marks". Take it whenever you don't need the index.

::: mistake
Trying to change an array with the short loop: `for (int m : marks) m = 0;`. `m` is a copy of each value, so the array stays as it was. To change something you need the index: `marks[i] = 0`.
:::

### Four questions you'll ask every day
```run
int[] marks = {88, 72, 95, 61, 79};

int sum = 0, best = marks[0], passed = 0, where = -1;
for (int i = 0; i < marks.length; i++) {
    sum += marks[i];
    if (marks[i] > best) best = marks[i];
    if (marks[i] >= 75) passed++;
    if (marks[i] == 61) where = i;
}

System.out.println("Average " + (double) sum / marks.length);
System.out.println("Best " + best + ", with 75 or more " + passed + ", 61 is at " + where);
```

Total, largest, how many, where. `best` starts with the **first value**, not with 0. With 0, an array of temperatures below zero would give you a wrong answer.

## The helpers in Arrays
`Arrays` with an s is a box of ready-made tools. In your file it needs `import java.util.Arrays;`.

```run
int[] marks = {88, 72, 95, 61, 79};

System.out.println(marks.length + " " + Arrays.toString(marks));
Arrays.sort(marks);
System.out.println(Arrays.toString(marks));
System.out.println(Arrays.binarySearch(marks, 79));

int[] top = Arrays.copyOfRange(marks, 3, 5);
System.out.println(Arrays.toString(top));

int[] more = Arrays.copyOf(marks, 7);
System.out.println(Arrays.toString(more));

int[] zeros = new int[3];
Arrays.fill(zeros, 9);
System.out.println(Arrays.toString(zeros));
System.out.println(Arrays.equals(new int[] {1, 2}, new int[] {1, 2}));
```

| Method | Does |
|---|---|
| `toString(a)` | makes it readable |
| `sort(a)` | sorts, small to large, and changes the array itself |
| `binarySearch(a, x)` | finds x quickly, but **only if it's sorted**. Below zero means it isn't there |
| `copyOf(a, n)` | a new array of length n, filled up with 0 or cut |
| `copyOfRange(a, from, to)` | a piece. `to` isn't included |
| `equals(a, b)` | the same values in the same order? |
| `fill(a, x)` | x into every box |

::: mistake
`System.out.println(marks)` without `Arrays.toString` prints something like `[I@7a81197d`. That's no error, only the kind of thing it is and a number for it. `marks == other` has the same problem: it compares addresses, not values.
:::

## Copying: one array or two?
```run
int[] a = {1, 2, 3};
int[] same = a;
int[] real = Arrays.copyOf(a, a.length);

a[0] = 99;
System.out.println(same[0] + " " + real[0]);
```

@art heap
{"stack":[["a",0],["same",0],["real",1]],"heap":[["int[]","99, 2, 3"],["int[]","1, 2, 3"]]}
`same = a` copies the key. `copyOf` builds a second house.
@end

## Tables: arrays of arrays
Three students, three subjects. Rows and columns:

```run
int[][] marks = {
    {88, 72, 95},
    {61, 79, 58},
    {90, 85, 91}
};

System.out.println(marks[0][2]);
System.out.println(marks[2][0]);
System.out.println(marks.length + " rows, " + marks[0].length + " columns");
```

First the **row**, then the **column**. Like in a cinema: row first, then the seat.

@art grids
{"items":[{"name":"marks[row][column]","head":["","0","1","2"],"rows":[["0","88","72","95"],["1","61","79","58"],["2","90","85","91"]],"on":[0]}],"arrows":[]}
`marks[1][2]` is row 1, column 2: 58.
@end

```run
String[] names = {"Asha", "Ravi", "Meera"};
int[][] marks = {{88, 72, 95}, {61, 79, 58}, {90, 85, 91}};

for (int r = 0; r < marks.length; r++) {
    int total = 0;
    System.out.printf("%-6s", names[r]);
    for (int m : marks[r]) {
        System.out.printf("%4d", m);
        total += m;
    }
    System.out.printf("  = %d%n", total);
}
```

Really, a table is an array whose boxes hold arrays. So the rows may even have different lengths, which is called a **jagged** array:

```run
int[][] steps = {{1}, {1, 2}, {1, 2, 3}};
System.out.println(Arrays.deepToString(steps));
```

## Sorting by hand, once
Nobody writes their own sort at work. Everybody should have done it once, because it teaches you to think in steps. **Bubble sort**: compare neighbours, swap them if they stand wrong, and go again.

```run
int[] a = {5, 3, 8, 1};

for (int end = a.length - 1; end > 0; end--) {
    for (int i = 0; i < end; i++) {
        if (a[i] > a[i + 1]) {
            int spare = a[i];
            a[i] = a[i + 1];
            a[i + 1] = spare;
        }
    }
    System.out.println(Arrays.toString(a));
}
```

After each round the largest one has bubbled to the end. With 4 numbers that's 6 comparisons, with 10,000 it's about 50 million. `Arrays.sort` needs far fewer. *Isliye jo bana hua hai, use karo.*

## Practice
::: try Turn an array around, without a second array.
```run
int[] a = {1, 2, 3, 4, 5};
for (int i = 0, j = a.length - 1; i < j; i++, j--) {
    int spare = a[i];
    a[i] = a[j];
    a[j] = spare;
}
System.out.println(Arrays.toString(a));
```
One finger at each end, both walk to the middle. That idea is called **two pointers**.
:::
::: try Find the second largest number without sorting.
```run
int[] a = {14, 92, 37, 92, 60};
int first = Integer.MIN_VALUE, second = Integer.MIN_VALUE;
for (int n : a) {
    if (n > first) { second = first; first = n; }
    else if (n > second && n < first) second = n;
}
System.out.println(second);
```
Did you think of 92 being there twice?
:::
::: try The numbers 1 to 6, but one is missing: 1, 2, 4, 5, 6. Which one?
All of them together should be 6 x 7 / 2 = 21. Subtract the real sum, 18. The answer is 3, without any searching.
:::
::: ask `length` or `length()`?
An array has `length`, without brackets. A String has `length()`, with brackets. And lists have `size()`. Yes, it's a mess. Your editor remembers it for you.
:::

::: remember
From 0 to `length - 1`. The size never changes. `Arrays.toString` to look, `Arrays.copyOf` to copy. Row first, then column.
:::
