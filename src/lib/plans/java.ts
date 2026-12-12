/** Each line is one 45-minute class: title | what you can do after it | points to cover | what to try. */
export const JAVA = `
# Getting started
What is programming, and what is Java? | Explain what a program is and where Java is used. | A program is a list of instructions; Where Java runs: banks, Android phones, big websites; Why the same Java program runs on any computer; What you will build in this course | Write the steps to withdraw money from an ATM, one by one.
Installing Java and an editor | Get your computer ready. | Installing the JDK, the kit that builds and runs Java; Installing VS Code or IntelliJ; Checking with java --version; Making a practice folder | Install both at home and bring any error message you see.
Your first program | Print a message on the screen. | Making a file called Main.java; What class and main mean for now; System.out.println(); Compiling and running | Print your name, city and favourite food on three lines.
Reading your first program line by line | Know why each word is there. | Curly brackets hold a block together; Every instruction ends with a semicolon; print and println; Comments with // and /* */ | Break the program in three ways and note each error.
Variables | Store a value and use it again. | A variable is a labelled box; Java wants the type first; int, double, char, boolean and String; Rules for names | Store your name, age and height and print them in one sentence.
More about types | Pick the right type for a value. | Small and big whole numbers: byte, short, int and long; float and double; Why 7 / 2 gives 3; Values that never change with final | Print the area of a circle, keeping PI as final.
Taking input with Scanner | Ask the user a question. | import and Scanner in plain words; nextInt(), nextDouble() and nextLine(); Why nextLine() sometimes gets skipped; A greeting program | Ask for a name and an age, then print a sentence.
Changing one type to another | Mix types without surprises. | Small to big happens by itself; Big to small needs a cast; Text to number with Integer.parseInt(); Number to text | Ask for marks in 3 subjects and print the average with a decimal point.
Revision and small project: shop bill | Build a tiny useful program on your own. | Recap of print, variables, input and types; Planning first; Building the bill together; Neat numbers with printf | Add a 5% discount to the bill.

# Making decisions
Maths operators | Do every basic calculation. | + - * / and %; Which part is worked out first; ++ and --; Short forms such as += | Turn a number of seconds into hours, minutes and seconds.
Comparing values | Ask yes or no questions in code. | == != > < >= <=; The answer is true or false; One = stores, two == compares; Comparing text with equals() | Check if two words typed in are the same.
Joining conditions | Check two things at once. | && needs both to be true; || needs at least one; ! turns the answer around; Reading conditions aloud | Check if a year is between 2000 and 2030.
if and else | Choose between two paths. | Why programs need choices; Writing if and else; Odd or even; Why we always use curly brackets | Say whether a person can vote.
Many choices with else if | Choose between many paths. | Writing else if; Why order matters; Grades from marks; Testing values at the edge | Print the electricity bill using three price slabs.
switch | Choose from a fixed list neatly. | When switch is easier to read than if; case, break and default; The newer arrow style; Day number to day name | Make a menu: 1 for tea, 2 for coffee, 3 for juice.
Project: simple calculator | Join input, maths and choices. | Planning on paper; Two numbers and a sign; Using switch; Stopping a divide by zero | Add a remainder option.

# Repeating work with loops
while loop | Repeat until something changes. | Why loops exist; Start, check, change; Counting; Stopping an endless loop | Print the digits of a number one by one.
do while loop | Run at least once, then check. | How it differs from while; Showing a menu again and again; Asking until the input is right; Choosing between the two | Keep asking for a PIN until it is correct.
for loop | Repeat a known number of times. | The three parts of for; Counting up and down; Multiplication table; When to use which loop | Print the table of any number.
Totals, break and continue | Get results out of a loop. | Adding up; Counting; break stops the loop; continue skips one turn | Check whether a number is prime.
Loops inside loops | Print rows and columns. | The inner loop finishes first; Star patterns; Number patterns; Tracing on paper | Print a pyramid with 5 rows.
Project: guess the number | Build your first game. | Getting a random number; Hints: too high, too low; Counting tries; Playing again | Give a score based on the number of tries.
Revision and practice test 1 | Know what is clear and what is not. | Recap so far; Solving 5 problems together; Short test; Going through the answers | Redo every question you got wrong.

# Arrays and text
Arrays | Store many values of one type. | Making an array; Positions start at 0; Reading and changing; length | Store 7 daily temperatures and print the third.
Going through an array | Use every item. | Normal for loop; The short for each loop; Total and average; The error when you go past the end | Find the biggest and smallest number.
Searching and sorting | Find items and put them in order. | Looking one by one; Sorting by swapping neighbours, step by step; Using Arrays.sort(); Why sorted lists are quicker to search | Sort marks from high to low.
Tables with two-way arrays | Store rows and columns. | An array of arrays; Reading with row and column; Printing as a table; Adding two tables | Store marks of 3 students in 3 subjects and print totals.
Text with String | Work with words and sentences. | length(), charAt() and substring(); toUpperCase(), trim() and replace(); Comparing with equals(); Text cannot be changed in place | Count the vowels in a sentence.
Building text quickly | Join lots of text the right way. | Why joining in a loop is slow; StringBuilder; append() and reverse(); Splitting a sentence into words | Check if a word is the same backwards.

# Methods
Making your own methods | Give a name to a piece of work. | Why we avoid repeating code; Writing a method; Calling it; What void means | Write a method that prints a line of 20 stars.
Values in, answer out | Pass values and get a result. | Parameters; return; Return types; Using one method inside another | Write isEven() and use it in a loop.
Same name, different inputs | Understand method overloading. | Why println() accepts anything; Writing two add() methods; How Java picks one; Keeping it clear | Write area() for a square and for a rectangle.
A method that calls itself | Understand recursion with small examples. | Solve a smaller copy of the same problem; The stopping rule; Factorial step by step; When a loop is better | Print numbers from 1 to 10 without a loop.
Revision and practice test 2 | Use arrays, text and methods together. | Recap; Solving 5 problems together; Short test; Going through the answers | Redo the questions you got wrong.

# Classes and objects
Why classes? | Keep data and its actions together. | A class is a plan, an object is the real thing; Fields hold data; Methods do work; Making objects with new | Make a Car class with a brand and a speed.
Constructors | Give every object its starting values. | What a constructor is; What this means; More than one constructor; The one Java gives you for free | Make a Student with a name and a roll number.
Keeping data safe | Stop wrong values getting in. | private and public; Getters and setters; Checking before saving; Why this matters in a bank | Make a BankAccount that never goes below zero.
static | Know what belongs to the class itself. | One shared value for all objects; Static methods such as Math.max(); Why main is static; Counting how many objects were made | Give every student an automatic roll number.
Building on another class | Reuse a class and add to it. | extends in plain words; What the child gets; super; When it makes sense: is a car a vehicle? | Make Manager from Employee with a bonus.
Same action, different result | Understand overriding. | Changing a parent's method; @Override; A parent variable holding a child object; Why this saves code | Let Dog, Cat and Cow each make their own sound.
Abstract classes | Write a half-finished plan for others to complete. | When a parent has no sensible answer; abstract class and abstract method; The child must fill it in; Shape example | Make Shape with Circle and Square.
Interfaces | Promise what a class can do. | An interface is a promise; implements; One class, many promises; Interface or abstract class? | Make a Payable interface for Cash and UPI.
Packages and tidy projects | Organise a bigger program. | Folders for code; import; What other files can see; Naming things well | Split your library code into packages.
Project: bank system | Use classes in a full program. | Finding classes from the story; Savings and current accounts; Deposit, withdraw and transfer; A menu | Add a history of every transaction.

# Handling problems and storing data
When things go wrong | Keep the program running. | What an exception is; try and catch; finally; Catching the right one | Make your calculator survive wrong input.
Making your own errors | Stop bad actions with a clear message. | throw and throws; Writing your own exception; Good messages; Checked and unchecked, just the idea | Throw an error when withdrawing too much money.
ArrayList | Use a list that can grow. | Why arrays are not always enough; add, get, set and remove; What <String> means; Going through it | Make a to-do list with add and remove.
HashMap and HashSet | Look things up quickly. | Pairs of key and value; Adding and finding; A set keeps only different values; Going through a map | Count how often each word appears in a sentence.
Sorting objects | Put your own objects in order. | Why Java needs your help; Comparable; Comparator; Sorting by marks, then by name | Sort students from highest marks to lowest.
Short functions and streams | Filter and change lists in fewer lines. | Lambda in plain words; filter() and map(); collect(); When a loop is clearer | List the names of students above 75, in order.
Reading and writing files | Save data for tomorrow. | Writing a text file; Reading it line by line; Closing files with try; Where the file is saved | Save your to-do list and load it again.
Project: student records | Put it all together. | Student class and ArrayList; Add, search, edit and delete; Saving to a file; Testing with a friend | Show the top three students.

# Using Java for real work
What is a database? | Store data in tables. | Tables, rows and columns; Adding and reading with SQL; Changing and deleting; The id of a row | Make a students table and add five rows.
Connecting Java to a database | Save from your program. | What JDBC does; Connecting; Safe queries with PreparedStatement; Reading the answer | Show every student from the table.
Doing two things at once | Understand threads with simple examples. | What a thread is; Starting one; The problem when two change the same value; synchronized, just the idea | Run two counters at the same time.
Testing your code | Let the computer check your work. | Why we test; Your first JUnit test; Testing edge values; Fixing a bug with a test first | Write three tests for your calculator.
Final project: plan | Know exactly what you will build. | Choosing an idea that helps someone; Features on paper; The classes you need; What to build first | Finish the plan and show a friend.
Final project: build the main part | Have a working first version. | Writing the main classes; Testing as you go; Saving data; Asking for help the right way | Complete the main feature.
Final project: finish and test | Make it ready for others. | Handling wrong input; Cleaning the code; Letting a friend try it; Writing how to run it | Fix everything your friend found.
Show your project, and what comes next | Present your work and choose a path. | Everyone shows their project; What was hard; Putting code on GitHub; Next paths: websites with Spring Boot, or Android | Share your project in the Community.
`;
