/** Each line is one 45-minute class: title | what you can do after it | points to cover | what to try. */
export const PYTHON = `
# Getting started
What is programming? | Explain in your own words what a program is. | A program is a list of instructions for a computer; Where we use programs every day: ATM, maps, games; What Python is and why beginners start with it; What you will build in this course | Write the steps to make tea so clearly that a robot could follow them.
Installing Python and VS Code | Open your computer and run Python on it. | Download and install Python; Install VS Code and its Python extension; Check it works by typing python --version; Make one folder for all your practice | Install both at home, or note down the exact error message and bring it.
Your first program with print | Show any message on the screen. | Making a file that ends in .py; print() and why words need quotes; Running a file; Reading your first error without fear | Print your name, your city and your favourite food on three lines.
More with print, and comments | Print neat output and leave notes in your code. | Printing many things with commas; sep and end inside print(); New line with \\n and gap with \\t; Comments with # | Print a small visiting card with your name, phone and city.
Variables | Store a value and use it again. | A variable is a name for a stored value, like a labelled box; Storing words and numbers; Changing the value later; Rules for good names | Store your name, age and city in variables and print one sentence using all three.
Types of data | Tell numbers, words and yes/no values apart. | Whole numbers are int; Numbers with a point are float; Words are str; True and False are bool; Checking with type() | Make one variable of each type and print its type.
Taking input from the user | Ask a question and use the answer. | input() waits for the person to type; What they type is always text; Saving the answer in a variable; A friendly greeting program | Ask for a name and a city, then print: Hello Riya from Indore.
Changing one type to another | Do maths with what the user typed. | Why "5" + "5" gives 55; int(), float() and str(); What happens when someone types letters instead of a number; Adding two numbers typed by the user | Ask for two numbers and print their sum.
Revision and small project: bill maker | Build a tiny useful program on your own. | Quick recap of print, variables, input and types; Planning before typing; Building a shop bill together; Common mistakes and how to spot them | Ask for an item name, price and quantity, then print the total.

# Making calculations and decisions
Maths operators | Do every basic calculation in Python. | + - * and /; // gives the whole part only; % gives the remainder; ** gives the power; Which part is worked out first, and using brackets | Ask for a number of minutes and print it as hours and minutes.
Comparing values | Ask yes or no questions in code. | == != > < >= <=; The answer is always True or False; One = stores, two == compares; Comparing words | Ask for age and print True if the person is 18 or more.
Joining conditions: and, or, not | Check two things at once. | and needs both to be true; or needs at least one; not turns the answer around; Reading conditions aloud like a sentence | Check if a number is between 1 and 100.
Decisions with if | Run code only when something is true. | Why programs need choices; Writing if and the colon; The gap at the start of a line (indentation) and why it matters; Trying true and false cases | Ask for marks and print Pass only when marks are 33 or more.
if and else | Choose between two paths. | What else means; Odd or even using %; Bigger of two numbers; Checking a password | Ask for a number and say whether it is odd or even.
Many choices with elif | Choose between many paths. | Using elif; Why order matters; Grades from marks; Testing the edge values such as 32, 33 and 34 | Print grade A, B, C or Fail from the marks typed in.
Conditions inside conditions | Handle choices that depend on other choices. | if inside another if; Login example: first the name, then the password; When and or or is simpler; Keeping code easy to read | Make an ATM check: first the PIN, then whether there is enough money.
Project: simple calculator | Join input, maths and choices. | Planning on paper; Asking for two numbers and a sign; Choosing the right calculation; Stopping a divide by zero | Add % and ** to your calculator.

# Repeating work with loops
while loop | Repeat something until a condition changes. | Why we repeat with loops instead of copying lines; Start, check, change; Counting from 1 to 10; What an endless loop is and how to stop it | Print the numbers from 10 down to 1.
for loop and range | Repeat something a known number of times. | for i in range(5); Start, stop and step; The stop number is not included; When to pick for and when while | Print the multiplication table of any number.
Running totals | Add, count and find results inside a loop. | Starting a total at 0; Adding to it each time; Counting only some numbers; Average of numbers typed in | Ask for 5 numbers and print their total and average.
break and continue | Leave a loop early or skip one turn. | break stops the loop; continue jumps to the next turn; Asking again until the input is right; Searching and stopping when found | Keep asking for a password until it is correct, at most 3 times.
Loops inside loops | Build patterns and tables. | How the inner loop finishes first; Rows and columns; Star patterns; Tracing on paper | Print a triangle of stars with 5 rows.
Project: guess the number | Build your first real game. | Getting a random number; Giving hints: too high, too low; Counting tries; Ending the game nicely | Let the player choose easy or hard.
Revision and practice test 1 | Know what is clear and what needs another look. | Quick recap of everything so far; Solving 5 small problems together; Short test; Going through the answers | Redo every question you got wrong, without looking.

# Working with text
Text and positions | Pick letters out of a word. | Every letter has a number starting at 0; Counting from the end with -1; len() gives the length; Text cannot be changed in place | Print the first and last letter of a name typed in.
Cutting pieces of text | Take any part of a sentence. | word[start:stop]; Leaving start or stop empty; Steps, and reversing with [::-1]; Checking if a word reads the same backwards | Ask for a word and say if it is the same backwards.
Useful text tools | Clean and change text. | upper(), lower() and title(); strip() removes extra spaces; replace(); split() and join(); find() and count() | Count how many times the letter a appears in a sentence.
Neat sentences with f-strings | Put values inside a sentence easily. | Writing f"Hello {name}"; Doing maths inside { }; Showing only 2 digits after the point; Lining up columns | Print a neat bill with item, price, quantity and total.

# Keeping many values together
Lists | Store many values in one variable. | Making a list with [ ]; Reading items by position; Changing an item; Lists can hold any type | Make a list of 5 friends and print the second and the last.
Adding and removing from a list | Keep a list up to date. | append() and insert(); remove(), pop() and del; Checking with in; len(), min(), max() and sum() | Build a shopping list where the user can add and remove items.
Going through a list | Do something with every item. | for item in list; Getting the position with enumerate(); Finding the biggest without max(); Making a new list from an old one | From a list of marks, print only those above 60.
Sorting and slicing lists | Put items in order and take parts. | sort() and sorted(); Reverse order; Slices work like text; Why b = a does not make a copy | Show the top 3 marks from a list.
Tuples | Store values that should not change. | Making a tuple with ( ); Why you would want it fixed; Taking values out into variables; Swapping two variables in one line | Store a date as day, month, year and print it as text.
Sets | Keep only different values. | Making a set with { }; No repeats and no order; What is common to two sets; Removing repeats from a list | Find the names present in both of two lists.
Dictionaries | Look up a value by its name. | Pairs of key and value, like a phone book; Adding, reading and changing; get() when the key may be missing; Deleting a pair | Make a phone book where you can search by name.
Going through a dictionary | Use every pair in a dictionary. | keys(), values() and items(); Counting how often each word appears; A dictionary inside a list; A list inside a dictionary | Count how many times each letter appears in a word.
Short way to make lists | Write a small loop in one line. | [x * 2 for x in numbers]; Adding a condition; When the long way is easier to read; Practice turning loops into one line | Make a list of the squares of even numbers from 1 to 20.
Project: student marks register | Use lists and dictionaries together. | Planning what to store; Adding a student; Showing everyone in a neat table; Finding the topper | Add a search by roll number.
Revision and practice test 2 | Choose the right way to store data. | List, tuple, set or dictionary: which and when; Solving 5 problems together; Short test; Going through the answers | Redo the questions you got wrong.

# Functions
Making your own functions | Give a name to a piece of work and reuse it. | Why we avoid writing the same code twice; def and calling a function; Values you pass in; Running order | Write a function that prints a greeting for any name.
Getting an answer back with return | Use a function's result later. | return and print are different things; Saving the answer; Returning more than one value; Code after return does not run | Write a function that returns the bigger of two numbers.
Flexible functions | Let people leave some values out. | Default values; Passing values by name; Any number of values with *args; Named values with **kwargs, just the idea | Write a function that adds any number of numbers.
Where variables live | Know why a variable is sometimes not found. | Inside a function and outside it; Why this keeps code safe; What global does and why to avoid it; Passing values in instead | Find and fix the mistakes in three short programs.
Tiny functions, map and filter | Write very short functions for small jobs. | lambda in plain words; Sorting by the second value; map() changes every item; filter() keeps some items | Sort a list of students by marks.
A function that calls itself | Understand recursion with small examples. | The idea: solve a smaller copy of the same problem; The stopping rule; Factorial step by step; When a loop is better | Write a countdown without using a loop.
Modules | Use code other people wrote. | import math, random and datetime; Importing one thing only; Making your own file and importing it; Installing a package with pip | Print today's date and a random number from 1 to 6.

# Files and mistakes
Reading and writing files | Save data so it is still there tomorrow. | Opening a file safely with with open(); Reading all or line by line; Writing and adding at the end; Where the file is saved | Save a list of names to a file and read it back.
CSV and JSON files | Work with table data and saved settings. | What a CSV file looks like; Reading and writing CSV; What JSON looks like; Saving a dictionary as JSON | Save your marks register to a file and load it again.
Handling errors | Keep the program running when something goes wrong. | Common error names and what they mean; try and except; else and finally; Catching only the error you expect | Make your calculator survive wrong input.
Finding bugs step by step | Fix your own code calmly. | Reading the last line of an error first; Printing values on the way; Using the debugger in VS Code; Explaining the code aloud to someone | Fix five broken programs.
Project: expense tracker | Build something you can use daily. | Planning the menu; Adding an expense with a date; Saving to a file; Totals for each category | Show how much was spent this month.

# Classes and objects
Why classes? | Keep data and its actions together. | A class is a plan, an object is the real thing; Making a class; Making two objects from it; Giving an object some data | Make a class for a Book with a title and a price.
Setting up objects with __init__ | Give every object its starting values. | What runs when an object is made; What self means; Functions inside a class; Printing an object nicely with __str__ | Make a BankAccount with deposit and withdraw.
Building on another class | Reuse a class and add to it. | Parent and child class; super() in plain words; Changing what a child does; When not to do it | Make Student and Teacher from a Person class.
Keeping data safe inside a class | Stop values being changed by mistake. | Names starting with _; Checking a value before saving it; Using @property; The same action on different objects | Do not let the account balance go below zero.
Project: library system | Use classes in a full program. | Finding the classes from the story; Book, Member and Library; Issuing and returning; Saving to a file | Show every book that is late.

# Using Python for real work
Getting data from the internet | Ask a website for data and use it. | What an API is: a menu a website offers to programs; Using the requests package; Reading the JSON answer; What to do if it fails | Show today's weather for a city.
Storing data in a database | Save data properly with SQLite. | What a database and a table are; Making a table; Adding and reading rows; Passing values safely with ? | Move the expense tracker to a database.
Working with tables: first look at pandas | Answer questions from a spreadsheet. | Installing pandas; Reading a CSV; Picking rows and columns; Averages by group | Find the average marks for each subject.
A window with buttons | Make a program people can click. | What tkinter is; Label, text box and button; Running a function on click; Placing things neatly | Turn your calculator into a window.
Final project: plan | Know exactly what you will build. | Choosing an idea that helps someone; Writing the features on paper; What to build first; Making the folder | Finish the plan and show it to one friend.
Final project: build the main part | Have a working first version. | Writing the main functions; Testing each part as you go; Saving data; Asking for help the right way | Complete the main feature.
Final project: finish and test | Make it ready for others. | Handling wrong input; Cleaning names and comments; Letting a friend try it; Writing how to run it | Fix everything your friend found.
Show your project, and what comes next | Present your work and choose your next step. | Everyone shows their project; What went well and what was hard; Putting code on GitHub; Next paths: web, data or automation | Share your project in the Community.
`;
