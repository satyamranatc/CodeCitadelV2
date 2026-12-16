import type { ArtName } from "./roadmaps";
/**
 * Practice problems anyone can read without signing in. `npm run check:practice` runs every solution and compares what
 * it prints with `out`, so a wrong answer can't be published.
 */
export interface Problem { title: string; ask: string; code: string; out: string; why: string }
export interface PracticeSet {
  slug: string; name: string; lang: "python" | "java" | "javascript" | "sql"; notes: string | null; updated: string;
  /** For search results. Each one answers a different search, so no two pages compete. */
  title: string; description: string; h1: string; intro: string[]; setup?: string;
  groups: { name: string; about: string; problems: Problem[] }[];
  mistakes: [wrong: string, right: string][]; faq: [string, string][]; next: string[];
}
const r = String.raw;

const PYTHON: PracticeSet = {
  slug: "python", name: "Python", lang: "python", notes: "python", updated: "2026-12-13",
  title: "Python Practice Programs for Beginners, With Solutions",
  description: "12 Python practice programs for beginners, from a bill maker to counting words. Each has the solution, its output and a plain explanation of why it works.",
  h1: "Python practice programs for beginners",
  intro: ["You don't learn Python by reading it. You learn it in the ten minutes when your program is wrong and you have to find out why.", "These 12 programs go from your first if statement to files and functions. Write your own answer first, even a bad one. Then open the solution and compare."],
  groups: [
    { name: "Decisions and loops", about: "You need variables, if, for and while.", problems: [
      { title: "Electricity bill with slabs", ask: "A house pays ₹5 a unit for the first 100 units, ₹7 for the next 100 and ₹10 for everything above that. Print the bill for 250 units.", code: r`units = 250

if units <= 100:
    bill = units * 5
elif units <= 200:
    bill = 100 * 5 + (units - 100) * 7
else:
    bill = 100 * 5 + 100 * 7 + (units - 200) * 10

print("Bill: ₹", bill, sep="")`, out: "Bill: ₹1700", why: "Each slab only charges for the units inside it. Multiplying all 250 units by 10 is the usual mistake. Test it with 0, 100, 101 and 200, because errors hide at the edges." },
      { title: "Multiplication table", ask: "Print the table of 7, from 7 x 1 to 7 x 10.", code: r`number = 7

for i in range(1, 11):
    print(f"{number} x {i} = {number * i}")`, out: "7 x 1 = 7\n7 x 2 = 14\n7 x 3 = 21\n7 x 4 = 28\n7 x 5 = 35\n7 x 6 = 42\n7 x 7 = 49\n7 x 8 = 56\n7 x 9 = 63\n7 x 10 = 70", why: "range(1, 11) stops before 11, so it gives 1 to 10. The f before the quotes lets you put a calculation inside curly brackets." },
      { title: "Is it a prime number?", ask: "A prime number divides only by 1 and itself. Check whether 29 is prime.", code: r`number = 29
is_prime = number > 1

for divisor in range(2, int(number ** 0.5) + 1):
    if number % divisor == 0:
        is_prime = False
        break

print(number, "is prime" if is_prime else "is not prime")`, out: "29 is prime", why: "If 29 had a divisor bigger than its square root, the matching one would be smaller, and we would have found it already. So checking up to the square root is enough. break stops as soon as we know." },
      { title: "Sum of digits", ask: "Add the digits of 5832 without turning the number into text.", code: r`number = 5832
total = 0

while number > 0:
    total += number % 10
    number //= 10

print(total)`, out: "18", why: "number % 10 gives the last digit and number // 10 removes it. The loop peels the number from the right until nothing is left." },
    ] },
    { name: "Text and lists", about: "You need strings, lists and dictionaries.", problems: [
      { title: "Palindrome check", ask: "Check whether a sentence reads the same backwards, ignoring spaces and capital letters. Try \"Never odd or even\".", code: r`text = "Never odd or even"
clean = text.replace(" ", "").lower()

print(clean == clean[::-1])`, out: "True", why: "Clean first, compare second. [::-1] makes a reversed copy. Without the cleaning step, the spaces and the capital N make the answer False." },
      { title: "Count each word", ask: "Count how many times each word appears in \"the cat and the dog and the bird\".", code: r`sentence = "the cat and the dog and the bird"
counts = {}

for word in sentence.split():
    counts[word] = counts.get(word, 0) + 1

for word, count in counts.items():
    print(word, count)`, out: "the 3\ncat 1\nand 2\ndog 1\nbird 1", why: "get(word, 0) means \"give me the count so far, or 0 if this word is new\". counts[word] += 1 alone would fail with a KeyError the first time." },
      { title: "Second largest number", ask: "Find the second largest number in [12, 45, 7, 45, 30]. Repeated numbers count once.", code: r`numbers = [12, 45, 7, 45, 30]
unique = sorted(set(numbers), reverse=True)

print(unique[1] if len(unique) > 1 else "There is no second number")`, out: "30", why: "set() removes the repeated 45. Sorting the original list and taking position 1 would give 45 again, which is the trap in this question." },
      { title: "Remove duplicates, keep the order", ask: "From [3, 1, 3, 2, 1] make a list without repeats, in the order they first appear.", code: r`numbers = [3, 1, 3, 2, 1]
result = []

for n in numbers:
    if n not in result:
        result.append(n)

print(result)`, out: "[3, 1, 2]", why: "set(numbers) also removes repeats, but it doesn't promise to keep your order. For a long list, list(dict.fromkeys(numbers)) does the same job faster." },
    ] },
    { name: "Functions, errors and files", about: "You need def, try and open.", problems: [
      { title: "A function that returns a grade", ask: "Write grade(marks): A from 75, B from 60, C from 40, otherwise Fail. Print the grades for 82, 60 and 12.", code: r`def grade(marks):
    if marks >= 75:
        return "A"
    if marks >= 60:
        return "B"
    if marks >= 40:
        return "C"
    return "Fail"

for m in [82, 60, 12]:
    print(m, grade(m))`, out: "82 A\n60 B\n12 Fail", why: "return ends the function, so no elif is needed. Notice that the function returns the grade and doesn't print it. That way you can also save it, count it or put it in a file." },
      { title: "Ask again until it's a number", ask: "Turn each of \"abc\", \"\" and \"42\" into a number. Say so when it isn't one, instead of crashing.", code: r`def to_number(text):
    try:
        return int(text)
    except ValueError:
        return None

for text in ["abc", "", "42"]:
    number = to_number(text)
    print(repr(text), "is not a number" if number is None else number)`, out: "'abc' is not a number\n'' is not a number\n'42' 42", why: "Catch ValueError by name. A bare except: hides every other mistake too, even a spelling error in your own code. We compare with None because 0 is a real number, but it counts as false." },
      { title: "Average marks from a file", ask: "Save three lines such as Asha,82 in a file. Read them back and print the average.", code: r`with open("marks.txt", "w") as file:
    file.write("Asha,82\nRavi,67\nMeera,91\n")

total = count = 0
with open("marks.txt") as file:
    for line in file:
        name, marks = line.strip().split(",")
        total += int(marks)
        count += 1

print("Average:", total / count)`, out: "Average: 80.0", why: "with closes the file for you, even if something goes wrong. strip() removes the line break at the end. What you read from a file is always text, so int() is needed before adding." },
      { title: "Bank account class", ask: "Make an Account that can deposit and withdraw, and refuses to go below zero.", code: r`class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount

    def withdraw(self, amount):
        if amount > self.balance:
            print("Not enough money")
            return
        self.balance -= amount

account = Account("Asha", 500)
account.deposit(200)
account.withdraw(1000)
account.withdraw(300)
print(account.owner, account.balance)`, out: "Not enough money\nAsha 400", why: "self is this one account, so two accounts never share a balance. The rule about going below zero lives inside the class, so nobody can forget it." },
    ] },
  ],
  mistakes: [["Using = inside an if", "= stores a value. == asks whether two values are equal."], ["Adding a number to input()", "input() always gives text. Wrap it in int() or float() first."], ["Mixing tabs and spaces", "Set your editor to 4 spaces. Python uses the spacing to know what belongs inside the loop."], ["Changing a list while looping over it", "Loop over a copy, or build a new list. Otherwise some items are skipped."]],
  faq: [["How many Python programs should a beginner practise?", "Fewer than you think. Ten programs that you wrote, broke and repaired yourself teach more than a hundred you copied."], ["What should I do when I'm stuck?", "Read the last line of the error first. Then print your variables just before the line that fails. Look at the solution only after twenty honest minutes."], ["Can I practise Python without installing anything?", "Yes. CodeCitadel's Labs runs Python in the browser. You need a free account to use it."]],
  next: ["dsa", "sql"],
};

const JAVA: PracticeSet = {
  slug: "java", name: "Java", lang: "java", notes: "java", updated: "2026-12-13",
  title: "Java Programs for Practice: 10 Solved Problems",
  description: "10 core Java programs to practise: loops, arrays, strings, OOP and collections. Full code you can run, the expected output and the reason behind each answer.",
  h1: "Java programs for practice, solved and explained",
  intro: ["College exams and interviews in India keep returning to the same handful of Java ideas: loops, arrays, strings, objects and collections. These 10 programs cover them.", "Every solution is a complete Main.java. Paste it, run it, then change something and guess the output before you run it again."],
  groups: [
    { name: "Loops and numbers", about: "You need int, for, while and %.", problems: [
      { title: "Reverse a number", ask: "Reverse 4527 without using a String.", code: r`public class Main {
    public static void main(String[] args) {
        int number = 4527, reversed = 0;
        while (number > 0) {
            reversed = reversed * 10 + number % 10;
            number /= 10;
        }
        System.out.println(reversed);
    }
}`, out: "7254", why: "number % 10 takes the last digit. Multiplying reversed by 10 first makes room for it. Dividing an int by 10 drops the decimal part, which is exactly what we want here." },
      { title: "Fibonacci series", ask: "Print the first 10 numbers of the Fibonacci series.", code: r`public class Main {
    public static void main(String[] args) {
        int a = 0, b = 1;
        for (int i = 0; i < 10; i++) {
            System.out.print(a + " ");
            int next = a + b;
            a = b;
            b = next;
        }
    }
}`, out: "0 1 1 2 3 5 8 13 21 34", why: "You need next as a temporary place. If you write a = b first, the old a is lost before you can add it." },
      { title: "Star pyramid", ask: "Print a pyramid of stars with 4 rows.", code: r`public class Main {
    public static void main(String[] args) {
        int rows = 4;
        for (int i = 1; i <= rows; i++) {
            System.out.println(" ".repeat(rows - i) + "*".repeat(2 * i - 1));
        }
    }
}`, out: "   *\n  ***\n *****\n*******", why: "Don't memorise patterns. Count them. Row i has rows - i spaces and 2 * i - 1 stars. Once you can write those two numbers, any pattern question is easy. repeat() needs Java 11 or newer." },
    ] },
    { name: "Arrays and strings", about: "You need arrays, String methods and StringBuilder.", problems: [
      { title: "Largest number in an array", ask: "Find the largest value in {-8, -3, -15}.", code: r`public class Main {
    public static void main(String[] args) {
        int[] numbers = {-8, -3, -15};
        int largest = numbers[0];
        for (int n : numbers) {
            if (n > largest) largest = n;
        }
        System.out.println(largest);
    }
}`, out: "-3", why: "Start with the first element, never with 0. Every number here is below zero, so starting at 0 would print 0, a number that isn't even in the array." },
      { title: "Check for an anagram", ask: "Two words are anagrams if they use the same letters. Check \"listen\" and \"silent\".", code: r`import java.util.Arrays;

public class Main {
    static boolean isAnagram(String a, String b) {
        char[] x = a.toLowerCase().toCharArray();
        char[] y = b.toLowerCase().toCharArray();
        Arrays.sort(x);
        Arrays.sort(y);
        return Arrays.equals(x, y);
    }

    public static void main(String[] args) {
        System.out.println(isAnagram("listen", "silent"));
    }
}`, out: "true", why: "Sorting puts the same letters in the same order. Use Arrays.equals here. x == y would ask whether they are the same array in memory, and they never are." },
      { title: "Why == fails with strings", ask: "Guess what this prints before you run it.", code: r`public class Main {
    public static void main(String[] args) {
        String a = "java";
        String b = new String("java");
        System.out.println(a == b);
        System.out.println(a.equals(b));
    }
}`, out: "false\ntrue", why: "== compares where two objects live in memory. equals() compares the letters. Interviewers ask this one constantly, and real login bugs come from it." },
    ] },
    { name: "Objects and collections", about: "You need classes, inheritance, ArrayList and HashMap.", problems: [
      { title: "Shapes with an abstract class", ask: "Make Circle and Square share a type, and print the area of each.", code: r`abstract class Shape {
    abstract double area();
}

class Circle extends Shape {
    private final double radius;
    Circle(double radius) { this.radius = radius; }
    double area() { return Math.PI * radius * radius; }
}

class Square extends Shape {
    private final double side;
    Square(double side) { this.side = side; }
    double area() { return side * side; }
}

public class Main {
    public static void main(String[] args) {
        Shape[] shapes = { new Circle(2), new Square(3) };
        for (Shape s : shapes) {
            System.out.printf("%s %.2f%n", s.getClass().getSimpleName(), s.area());
        }
    }
}`, out: "Circle 12.57\nSquare 9.00", why: "The loop doesn't know which shape it has. Java picks the right area() while the program runs. That is polymorphism, and it means a Triangle can be added later without touching the loop." },
      { title: "Count letters with a HashMap", ask: "Count each letter in \"banana\", in alphabetical order.", code: r`import java.util.Map;
import java.util.TreeMap;

public class Main {
    public static void main(String[] args) {
        Map<Character, Integer> counts = new TreeMap<>();
        for (char c : "banana".toCharArray()) {
            counts.merge(c, 1, Integer::sum);
        }
        counts.forEach((letter, count) -> System.out.println(letter + " " + count));
    }
}`, out: "a 3\nb 1\nn 2", why: "merge puts 1 for a new letter and adds 1 to one it has seen. A HashMap would count just as well, but it doesn't promise any order. A TreeMap keeps its keys sorted." },
      { title: "Your own exception", ask: "Refuse an age below 18 with an exception you made yourself.", code: r`class AgeException extends Exception {
    AgeException(String message) { super(message); }
}

public class Main {
    static void register(int age) throws AgeException {
        if (age < 18) throw new AgeException("You must be 18 or older");
        System.out.println("Registered");
    }

    public static void main(String[] args) {
        try {
            register(20);
            register(16);
        } catch (AgeException e) {
            System.out.println(e.getMessage());
        }
    }
}`, out: "Registered\nYou must be 18 or older", why: "throw sends one exception. throws in the method's first line warns callers that it may happen. Because AgeException extends Exception, Java makes every caller handle it." },
      { title: "Sort students by marks", ask: "Sort three students by marks, highest first.", code: r`import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

public class Main {
    record Student(String name, int marks) {}

    public static void main(String[] args) {
        List<Student> students = new ArrayList<>(List.of(
            new Student("Asha", 82), new Student("Ravi", 67), new Student("Meera", 91)));
        students.sort(Comparator.comparingInt(Student::marks).reversed());
        for (Student s : students) System.out.println(s.name() + " " + s.marks());
    }
}`, out: "Meera 91\nAsha 82\nRavi 67", why: "A Comparator says how two students compare. We copy into an ArrayList because List.of() makes a list that can't be changed, and sorting it would throw an error. record needs Java 16 or newer." },
    ] },
  ],
  mistakes: [["A file name that doesn't match", "public class Main must be saved as Main.java, with the same capital letters."], ["Dividing two ints", "5 / 2 is 2 in Java. Write 5 / 2.0 when you want 2.5."], ["Going one step past the end", "An array of 5 ends at index 4. Use i < length, not i <= length."], ["Forgetting new", "A variable of a class type starts as null. Using it before new gives a NullPointerException."]],
  faq: [["Are these programs enough for a Java interview?", "They cover the ideas that come up first. You should also be able to explain each one aloud: why equals() and not ==, why an abstract class and not an interface."], ["Which Java version do I need?", "Java 17 or newer runs everything on this page. The programs that need something newer than Java 8 say so."], ["Should I learn Core Java before Spring Boot?", "Yes. Spring Boot hides a lot behind annotations. Without objects, interfaces and collections you can copy it, but you can't repair it."]],
  next: ["dsa", "sql"],
};

const JAVASCRIPT: PracticeSet = {
  slug: "javascript", name: "JavaScript", lang: "javascript", notes: "javascript", updated: "2026-12-13",
  title: "JavaScript Practice Problems With Solutions and Output",
  description: "10 JavaScript problems on arrays, objects, closures and async code. Guess the output, then read a short, clear reason for it. Made for beginners heading to React.",
  h1: "JavaScript practice problems with solutions",
  intro: ["JavaScript rarely stops you when you're wrong. It quietly prints undefined and carries on. So the skill to practise is predicting the output before you press Run.", "These 10 problems build the parts of JavaScript you use every day in React: array methods, copying objects, closures and waiting for data."],
  groups: [
    { name: "Arrays and text", about: "You need functions, map, filter and reduce.", problems: [
      { title: "Cart total", ask: "Add up a shopping cart where each item has a price and a quantity.", code: r`const cart = [
  { name: "Pen", price: 10, qty: 5 },
  { name: "Notebook", price: 60, qty: 2 },
];

const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
console.log(total);`, out: "170", why: "reduce carries one value through the whole list. The 0 at the end is where it starts. Leave it out and the first sum is a whole object, which gives you strange text in place of a number." },
      { title: "Names of everyone who passed", ask: "From a list of students, get the names of those with 40 or more.", code: r`const students = [
  { name: "Asha", marks: 82 },
  { name: "Ravi", marks: 35 },
  { name: "Meera", marks: 40 },
];

const passed = students.filter((s) => s.marks >= 40).map((s) => s.name);
console.log(passed);`, out: "[ 'Asha', 'Meera' ]", why: "filter decides who stays. map decides what each one becomes. Filter first, so map has less to do." },
      { title: "Capital letter for every word", ask: "Turn \"learn to code in indore\" into \"Learn To Code In Indore\".", code: r`const text = "learn to code in indore";

const result = text
  .split(" ")
  .map((word) => word[0].toUpperCase() + word.slice(1))
  .join(" ");
console.log(result);`, out: "Learn To Code In Indore", why: "Strings can't be changed in place, so you split, build new words and join. Two spaces in a row would make an empty word and word[0] would fail. How would you guard against that?" },
      { title: "Sorting numbers the right way", ask: "Sort [10, 9, 100, 1]. First see what plain sort() does.", code: r`const numbers = [10, 9, 100, 1];

console.log([...numbers].sort());
console.log([...numbers].sort((a, b) => a - b));`, out: "[ 1, 10, 100, 9 ]\n[ 1, 9, 10, 100 ]", why: "sort() compares things as text unless you tell it how, and \"100\" comes before \"9\" in a dictionary. The [...numbers] copy matters too, because sort() changes the array it is called on." },
    ] },
    { name: "Objects and copying", about: "You need objects, spread and references.", problems: [
      { title: "The copy that wasn't a copy", ask: "Guess both lines of output.", code: r`const original = { name: "Asha", address: { city: "Indore" } };
const copy = { ...original };

copy.name = "Ravi";
copy.address.city = "Bhopal";

console.log(original.name);
console.log(original.address.city);`, out: "Asha\nBhopal", why: "Spread copies one level. The inner address is still shared by both. This is the bug behind many React screens that don't update. For a full copy, use structuredClone(original)." },
      { title: "Group students by city", ask: "Turn a list of students into an object with one list for each city.", code: r`const students = [
  { name: "Asha", city: "Indore" },
  { name: "Ravi", city: "Bhopal" },
  { name: "Meera", city: "Indore" },
];

const byCity = {};
for (const { name, city } of students) {
  (byCity[city] ??= []).push(name);
}
console.log(byCity);`, out: "{ Indore: [ 'Asha', 'Meera' ], Bhopal: [ 'Ravi' ] }", why: "??= makes an empty list only when that city has none yet. Without it, the first push would be called on undefined." },
    ] },
    { name: "Closures and waiting", about: "You need functions inside functions, promises and async.", problems: [
      { title: "A private counter", ask: "Write makeCounter(), where nobody outside can change the count directly.", code: r`function makeCounter() {
  let count = 0;
  return () => ++count;
}

const first = makeCounter();
const second = makeCounter();
console.log(first(), first(), second());`, out: "1 2 1", why: "The inner function remembers the count it was born with, even after makeCounter() has finished. That memory is a closure. Each call makes a separate one, so second starts at 1." },
      { title: "What prints first?", ask: "Put these four lines in the order they print.", code: r`console.log("A");
setTimeout(() => console.log("B"), 0);
Promise.resolve().then(() => console.log("C"));
console.log("D");`, out: "A\nD\nC\nB", why: "Ordinary code always finishes first. Then promises get their turn, and timers wait behind them. A timeout of 0 means \"as soon as you can\", not \"now\"." },
      { title: "Wait for two things together", ask: "Two pretend requests take 50 ms each. Get both without waiting 100 ms.", code: r`const load = (value) =>
  new Promise((done) => setTimeout(() => done(value), 50));

async function main() {
  const [user, marks] = await Promise.all([load("Asha"), load(82)]);
  console.log(user, marks);
}
main();`, out: "Asha 82", why: "Two awaits in a row make the second request wait for the first. Promise.all starts both and waits once. If one fails, the whole thing fails, so put it inside try and catch in real code." },
      { title: "Debounce a search box", ask: "Call the search only after typing has stopped for 30 ms.", code: r`function debounce(fn, ms) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

const search = debounce((text) => console.log("Searching:", text), 30);
search("r");
search("re");
search("react");`, out: "Searching: react", why: "Every key press cancels the timer from the one before. Only the last survives. CodeCitadel saves exam answers in this way, so five quick clicks make one save." },
    ] },
  ],
  mistakes: [["Using == ", "\"5\" == 5 is true, because JavaScript converts the types for you. Use === and avoid the surprise."], ["Expecting forEach to return something", "forEach always gives undefined. Use map when you want a new array."], ["Forgetting await", "You get Promise { <pending> } in place of your data."], ["Changing state in place", "In React, make a new array or object. The same one, changed inside, looks unchanged to React."]],
  faq: [["How much JavaScript do I need before React?", "Functions, array methods, objects, spread and async. If you can do every problem on this page without help, start React."], ["Where do I run these?", "Press F12 in your browser and open the Console, or use Node.js. The output here is what Node.js prints."], ["Is JavaScript the same as Java?", "No. They share a name for marketing reasons from 1995. The rules, uses and tools are different."]],
  next: ["dsa", "python"],
};

const EMP = r`CREATE TABLE employees (
  id INTEGER PRIMARY KEY, name TEXT, dept TEXT, salary INTEGER, manager_id INTEGER
);
INSERT INTO employees VALUES
  (1, 'Asha',  'IT',    90000, NULL),
  (2, 'Ravi',  'IT',    60000, 1),
  (3, 'Meera', 'Sales', 55000, 1),
  (4, 'Kabir', 'Sales', 55000, 3),
  (5, 'Neha',  'HR',    48000, 1),
  (6, 'Arjun', NULL,    40000, 3);

CREATE TABLE orders (id INTEGER PRIMARY KEY, employee_id INTEGER, amount INTEGER);
INSERT INTO orders VALUES (1, 3, 12000), (2, 3, 8000), (3, 4, 5000);`;
const SQL: PracticeSet = {
  slug: "sql", name: "SQL", lang: "sql", notes: "sql", updated: "2026-12-13", setup: EMP,
  title: "SQL Practice Questions With Answers (Employee Table)",
  description: "10 SQL queries to practise on one small employee table: WHERE, GROUP BY, JOIN, subqueries and ranking. Includes the table, every answer and its result.",
  h1: "SQL practice questions with answers",
  intro: ["One table of six employees is enough to learn most of the SQL that interviews ask for. It's small on purpose: you can work out the right answer by eye, so you'll know when your query is lying to you.", "Create the two tables below once, then write each query yourself before opening the answer."],
  groups: [
    { name: "Reading and filtering", about: "You need SELECT, WHERE and ORDER BY.", problems: [
      { title: "Top three salaries", ask: "Show the name and salary of the three best-paid employees. Sort equal salaries by name.", code: r`SELECT name, salary
FROM employees
ORDER BY salary DESC, name
LIMIT 3;`, out: "Asha|90000\nRavi|60000\nKabir|55000", why: "Without name in the ORDER BY, Kabir and Meera tie, and the database may return either one. Always break ties. SQL Server writes TOP 3 in place of LIMIT 3." },
      { title: "Employees with no department", ask: "Find everyone whose department is missing.", code: r`SELECT name
FROM employees
WHERE dept IS NULL;`, out: "Arjun", why: "NULL means \"unknown\", so dept = NULL is never true, not even for Arjun. That query gives no rows and no error, which is why this mistake survives so long." },
      { title: "Names with a pattern", ask: "Find names that end in \"a\".", code: r`SELECT name
FROM employees
WHERE name LIKE '%a'
ORDER BY name;`, out: "Asha\nMeera\nNeha", why: "% stands for any number of characters. _ stands for exactly one. A pattern that starts with % can't use an ordinary index, so it gets slow on a big table." },
    ] },
    { name: "Counting and grouping", about: "You need COUNT, AVG, GROUP BY and HAVING.", problems: [
      { title: "Average salary in each department", ask: "Show each known department with its headcount and average salary.", code: r`SELECT dept, COUNT(*) AS people, AVG(salary) AS average
FROM employees
WHERE dept IS NOT NULL
GROUP BY dept
ORDER BY average DESC;`, out: "IT|2|75000.0\nSales|2|55000.0\nHR|1|48000.0", why: "GROUP BY makes one pile for each department, and the functions work on one pile at a time. Every plain column in SELECT must also be in GROUP BY." },
      { title: "Departments with more than one person", ask: "Show departments that have at least two people.", code: r`SELECT dept, COUNT(*) AS people
FROM employees
WHERE dept IS NOT NULL
GROUP BY dept
HAVING COUNT(*) > 1
ORDER BY dept;`, out: "IT|2\nSales|2", why: "WHERE filters rows before they are grouped. HAVING filters the groups afterwards. COUNT(*) doesn't exist yet when WHERE runs, so it can't go there." },
    ] },
    { name: "Joins and subqueries", about: "You need JOIN, LEFT JOIN and a query inside a query.", problems: [
      { title: "Every employee and their manager", ask: "Show each name beside the manager's name. Keep people who have no manager.", code: r`SELECT e.name, COALESCE(m.name, 'No manager') AS manager
FROM employees e
LEFT JOIN employees m ON m.id = e.manager_id
ORDER BY e.id;`, out: "Asha|No manager\nRavi|Asha\nMeera|Asha\nKabir|Meera\nNeha|Asha\nArjun|Meera", why: "This is a self join: the same table used twice under two names. An INNER JOIN would drop Asha without telling you, because she has no match." },
      { title: "Total sales, including zero", ask: "Show the total order amount for everyone in Sales or HR, with 0 for people who sold nothing.", code: r`SELECT e.name, COALESCE(SUM(o.amount), 0) AS total
FROM employees e
LEFT JOIN orders o ON o.employee_id = e.id
WHERE e.dept IN ('Sales', 'HR')
GROUP BY e.id, e.name
ORDER BY total DESC;`, out: "Meera|20000\nKabir|5000\nNeha|0", why: "LEFT JOIN keeps Neha even without orders, and COALESCE turns her empty total into 0. Group by id as well as name, or two people called Neha would be added together." },
      { title: "Second highest salary", ask: "Find the second highest salary. Equal salaries count once.", code: r`SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);`, out: "60000", why: "Find the highest, then the highest below it. If everyone earned the same, this gives NULL, which is an honest answer. Say that aloud in an interview, because it's usually the next question." },
      { title: "Paid above their department's average", ask: "Find people who earn more than the average of their own department.", code: r`SELECT name, dept
FROM employees e
WHERE salary > (SELECT AVG(salary) FROM employees WHERE dept = e.dept);`, out: "Asha|IT", why: "The inner query uses e.dept from the outer one, so it is worked out again for each person. This is a correlated subquery. On a big table, joining to a grouped result is usually faster." },
      { title: "Rank inside each department", ask: "Number the employees in each department by salary, with equal ranks for equal salaries.", code: r`SELECT dept, name, RANK() OVER (PARTITION BY dept ORDER BY salary DESC) AS place
FROM employees
WHERE dept IS NOT NULL
ORDER BY dept, place, name;`, out: "HR|Neha|1\nIT|Asha|1\nIT|Ravi|2\nSales|Kabir|1\nSales|Meera|1", why: "PARTITION BY is like GROUP BY, except that every row stays. After a tie for 1st, RANK() jumps to 3rd, DENSE_RANK() goes to 2nd, and ROW_NUMBER() ignores ties." },
    ] },
  ],
  mistakes: [["DELETE without WHERE", "It empties the table. Write the SELECT first, check the rows, then change SELECT to DELETE."], ["COUNT(column) for counting rows", "It skips NULLs. COUNT(*) counts every row."], ["Filtering a LEFT JOIN in WHERE", "A condition on the right-hand table in WHERE turns it back into an INNER JOIN. Put it in ON."], ["NOT IN with a NULL in the list", "It returns nothing at all. Use NOT EXISTS."]],
  faq: [["Will these queries work in MySQL?", "Yes, in MySQL 8 or newer, and in PostgreSQL and SQLite. The answers shown were produced by SQLite, so an average may show more decimals elsewhere."], ["Which SQL topics come up most in interviews?", "Joins, GROUP BY with HAVING, the second highest salary, and finding duplicates. Window functions such as RANK() come next, mostly for data roles."], ["How long does SQL take to learn?", "You can write useful queries within a week or two of daily practice. Reading someone else's long query calmly takes longer."]],
  next: ["python", "java"],
};

const DSA: PracticeSet = {
  slug: "dsa", name: "DSA", lang: "python", notes: null, updated: "2026-12-13",
  title: "DSA Practice for Beginners: 10 Patterns in Python",
  description: "Learn data structures and algorithms by pattern, not by memory. 10 solved DSA problems in Python, from two pointers to BFS, each with its time complexity.",
  h1: "DSA practice for beginners, one pattern at a time",
  intro: ["There are thousands of DSA questions and only a small number of ideas. Learn the idea once and the next twenty questions look familiar.", "Each problem here teaches one pattern. Solve it the slow way first. Seeing why the slow way is slow is how you find the fast one."],
  groups: [
    { name: "Arrays and strings", about: "Patterns: hash map, two pointers, sliding window, running best.", problems: [
      { title: "Two sum (hash map)", ask: "Find the positions of two numbers in [2, 7, 11, 15] that add up to 9.", code: r`def two_sum(numbers, target):
    seen = {}
    for i, n in enumerate(numbers):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i

print(two_sum([2, 7, 11, 15], 9))`, out: "[0, 1]", why: "Trying every pair takes O(n²). A dictionary remembers what you have passed, so one look per number is enough: O(n) time for O(n) memory. Trading memory for speed is the most useful idea in DSA." },
      { title: "Reverse in place (two pointers)", ask: "Reverse a list without making a second one.", code: r`def reverse(items):
    left, right = 0, len(items) - 1
    while left < right:
        items[left], items[right] = items[right], items[left]
        left += 1
        right -= 1
    return items

print(reverse([1, 2, 3, 4, 5]))`, out: "[5, 4, 3, 2, 1]", why: "One finger at each end, walking towards the middle. O(n) time and O(1) extra memory. The same movement checks palindromes and finds pairs in a sorted list." },
      { title: "Longest part without repeats (sliding window)", ask: "Find the length of the longest stretch of \"abcabcbb\" with no repeated letter.", code: r`def longest_unique(text):
    last_seen = {}
    start = best = 0
    for i, ch in enumerate(text):
        if last_seen.get(ch, -1) >= start:
            start = last_seen[ch] + 1
        last_seen[ch] = i
        best = max(best, i - start + 1)
    return best

print(longest_unique("abcabcbb"))`, out: "3", why: "The window grows on the right and shrinks on the left when a letter repeats. Neither end ever moves back, so it is O(n), even though it looks like a loop in a loop." },
      { title: "Maximum subarray (Kadane)", ask: "Find the largest sum of neighbouring numbers in [-2, 1, -3, 4, -1, 2, 1, -5, 4].", code: r`def max_subarray(numbers):
    best = current = numbers[0]
    for n in numbers[1:]:
        current = max(n, current + n)
        best = max(best, current)
    return best

print(max_subarray([-2, 1, -3, 4, -1, 2, 1, -5, 4]))`, out: "6", why: "At each number, ask one question: is the sum so far helping me, or should I start again here? O(n) time. Starting best at 0 would be wrong for a list of only negative numbers." },
    ] },
    { name: "Searching and stacks", about: "Patterns: halving the search, last in first out.", problems: [
      { title: "Binary search", ask: "Find the position of 23 in a sorted list.", code: r`def binary_search(items, target):
    low, high = 0, len(items) - 1
    while low <= high:
        middle = (low + high) // 2
        if items[middle] == target:
            return middle
        if items[middle] < target:
            low = middle + 1
        else:
            high = middle - 1
    return -1

print(binary_search([4, 8, 15, 16, 23, 42], 23))`, out: "4", why: "Every look throws away half of what is left, so a million items need about 20 looks: O(log n). Write low = middle by mistake and the loop can run for ever. It only works on sorted data." },
      { title: "Balanced brackets (stack)", ask: "Check whether the brackets in \"{[()]}\" and \"{[(])}\" are properly closed.", code: r`def balanced(text):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in text:
        if ch in pairs.values():
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return not stack

print(balanced("{[()]}"), balanced("{[(])}"))`, out: "True False", why: "The bracket opened last must close first, and that is what a stack does. Don't forget the last line: \"((\" never fails inside the loop, but the stack isn't empty." },
    ] },
    { name: "Linked lists, trees and graphs", about: "Patterns: rewiring pointers, recursion, visiting level by level.", problems: [
      { title: "Reverse a linked list", ask: "Reverse 1 → 2 → 3.", code: r`class Node:
    def __init__(self, value, next=None):
        self.value, self.next = value, next

def reverse(head):
    previous = None
    while head:
        following = head.next
        head.next = previous
        previous, head = head, following
    return previous

node = reverse(Node(1, Node(2, Node(3))))
while node:
    print(node.value, end=" ")
    node = node.next`, out: "3 2 1", why: "Save the next node before you turn the arrow around, or the rest of the list is lost. Draw it on paper with three boxes. O(n) time and O(1) memory." },
      { title: "Height of a binary tree (recursion)", ask: "Find how many levels a small tree has.", code: r`class Tree:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right

def height(tree):
    if tree is None:
        return 0
    return 1 + max(height(tree.left), height(tree.right))

print(height(Tree(1, Tree(2, Tree(4)), Tree(3))))`, out: "3", why: "Trust the function. If it can measure the left and right sides, your only job is to take the taller one and add 1. The empty tree is the base case that stops it." },
      { title: "Shortest path in a graph (BFS)", ask: "Find the fewest steps from A to E.", code: r`from collections import deque

def steps(graph, start, goal):
    queue, seen = deque([(start, 0)]), {start}
    while queue:
        place, distance = queue.popleft()
        if place == goal:
            return distance
        for neighbour in graph[place]:
            if neighbour not in seen:
                seen.add(neighbour)
                queue.append((neighbour, distance + 1))
    return -1

graph = {"A": ["B", "C"], "B": ["D"], "C": ["D"], "D": ["E"], "E": []}
print(steps(graph, "A", "E"))`, out: "3", why: "BFS spreads like a ripple: everything 1 step away, then 2 steps. So the first time you reach the goal is the shortest way. Without seen, a loop in the graph would never end. O(places + roads)." },
      { title: "Climbing stairs (dynamic programming)", ask: "You climb 1 or 2 steps at a time. In how many ways can you climb 5 steps?", code: r`def ways(steps):
    a, b = 1, 1
    for _ in range(steps - 1):
        a, b = b, a + b
    return b

print(ways(5))`, out: "8", why: "To reach step 5 you came from step 4 or step 3, so add those two answers. Plain recursion works out the same steps again and again. Keeping only the last two makes it O(n) time and O(1) memory." },
    ] },
  ],
  mistakes: [["Memorising solutions", "You'll freeze when the question changes slightly. Learn to name the pattern instead."], ["Skipping the slow answer", "Say the simple solution and its cost first. It shows you understood the question."], ["Forgetting the small cases", "Try an empty list, one item, and all items equal before you say you're done."], ["list.pop(0) as a queue", "It moves every other item, which is O(n). Use deque and popleft()."]],
  faq: [["Which language is best for DSA?", "The one you already know well. Python is short to write, and Java and C++ are common in college. Interviewers care about your reasoning."], ["In what order should I learn DSA?", "Arrays and strings, hash maps, two pointers, stacks, binary search, linked lists, trees, graphs, then dynamic programming. This page follows that order."], ["How many DSA problems do I need to solve?", "Around five for each pattern, done without looking, is a sound start. Come back to each one after a week. If you can't do it then, you had memorised it."]],
  next: ["python", "java"],
};

export const PRACTICE = [PYTHON, JAVA, JAVASCRIPT, SQL, DSA];
export const practiceFor = (slug: string) => PRACTICE.find((p) => p.slug === slug);
export const problemsIn = (p: PracticeSet) => p.groups.flatMap((g) => g.problems);
export const anchor = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** The same characters the notes use, so a subject looks like itself everywhere. */
export const PRACTICE_ART: Record<string, ArtName> = { python: "snake", java: "cup", javascript: "bolt", sql: "database", dsa: "tree" };
