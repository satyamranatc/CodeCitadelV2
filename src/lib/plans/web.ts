/** Each line is one 45-minute class: title | what you can do after it | points to cover | what to try. */
export const HTML = `
# Getting started
How websites work | Explain what happens when you open a website. | Browser, website and server in plain words; What an address (URL) is; HTML is the skeleton, CSS the clothes, JavaScript the movement; Looking at the code of a real page | Open any website, right click, choose Inspect, and find its heading.
Setting up VS Code and your first page | See your own page in the browser. | Installing VS Code and Live Server; Making index.html; A tag opens and closes; Seeing changes at once | Make a page that shows your name.
The basic shape of every page | Write the starting lines and know why they are there. | DOCTYPE, html, head and body; The title on the browser tab; Letters and phone screens: the two meta lines; Leaving a clean gap inside each tag | Write the basic shape from memory, three times.

# Words, links and pictures
Headings and paragraphs | Put text on a page in a clear order. | h1 to h6 and using only one h1; Paragraphs; Line break and dividing line; Why extra spaces disappear | Write a page about your city with headings.
Making words stand out | Mark important words the right way. | strong and em; mark, small, sub and sup; Quotes; Comments in HTML | Write a recipe and mark the important steps.
Links | Go from one page to another. | The a tag and href; Opening in a new tab; Links to your own pages; Email and phone links | Make two pages that link to each other.
Pictures | Show images properly. | The img tag and src; Why alt text matters to people who cannot see; Width and height; Keeping images in a folder | Add three photos with good alt text.
Files and folders | Never lose an image again. | Tidy folders; Same folder, inside a folder, one folder up; Why a picture does not show; Naming files | Move your photos into a folder and fix every path.
Lists | Show steps and points. | Bullet lists; Number lists; A list inside a list; Word and meaning lists | Write your daily timetable as a list.
Project: about me page | Build your first full page. | Planning on paper; Photo, story, hobbies and links; Checking for missing closing tags; Showing a friend | Add a list of your five favourite websites with links.

# Tables and forms
Tables | Show data in rows and columns. | table, tr, th and td; Head and body of a table; Joining cells; When not to use a table | Make your weekly class timetable.
Forms | Collect information from people. | What a form does; Text box and button; Every box needs a label; What happens on submit | Make a form that asks for a name and an email.
More kinds of inputs | Pick the right input for each question. | Email, number, date and password; Choose one with radio; Choose many with checkbox; Drop-down list and big text box | Add gender, hobbies and city to your form.
Checking what people type | Stop empty and wrong answers. | required; Smallest and biggest values; Placeholder is not a label; Friendly messages | Make an admission form that cannot be sent half empty.
Project: admission form | Build a form a real institute could use. | Choosing the questions; Grouping them with fieldset; Testing with the keyboard only; Fixing problems | Ask two people to fill it and note where they got stuck.

# Building pages properly
Parts of a page | Give every area its right name. | header, nav, main, section, article and footer; Why names are better than only div; How this helps search and blind users; Drawing a page as boxes | Mark the parts of a news website on paper.
div, span, id and class | Group things so CSS can find them. | div for blocks, span for words; class for many, id for one; Good names; Blocks and inline parts | Group your about me page into sections.
Video, audio and maps | Add things from other places. | The video and audio tags; Showing a YouTube video; Showing a map; Keeping pages quick | Add your favourite song's video to your page.
Being found and being fair to everyone | Make pages that work for all. | Title and description for search; Heading order; Alt text check; Using the page without a mouse | Check your page with the Lighthouse tool.
Final project: three-page website | Build a small site from start to end. | Choosing a shop or a person; Home, about and contact pages; The same menu on each page; Putting it online | Share your link in the Community.
`;
export const CSS = `
# Getting started
What CSS does | Change how a page looks. | HTML is the skeleton, CSS the clothes; A rule: who, what and value; Three places to write CSS; Why a separate file is best | Change the colour of every heading on your page.
Choosing what to style | Pick exactly the right part. | By tag, class and id; Many at once; Something inside something; Which rule wins when two disagree | Style three boxes, each in a different way.
Colours | Use colours well. | Names, hex and rgb; See-through colours; Text must be easy to read on its background; Picking three colours and sticking to them | Choose colours for a tea shop page.
Fonts and text | Make reading comfortable. | Font family and size; Thickness and line height; Lining up text; Adding a Google Font | Make a story page that is pleasant to read.

# Boxes and space
Everything is a box | Understand space on a page. | Content, padding, border and margin; Seeing the box in Inspect; Top and bottom, left and right; box-sizing: border-box | Make a card with space inside and outside.
Width, height and units | Give things the right size. | px, % and rem; max-width; Screen height units; What happens when text does not fit | Make a box that never gets wider than 600px.
Borders, corners and shadows | Give boxes a clean look. | Border styles; Round corners; Soft shadows; Less is more | Design a visiting card.
Backgrounds | Use pictures and blends behind content. | Background colour and image; Cover and position; Soft colour blends; Keeping text readable on a photo | Make a top banner with a photo and a heading.
Block, inline and hiding things | Know why items sit where they do. | Block takes the full line; Inline sits in the line; inline-block; Two ways to hide | Turn a list of links into a menu in one line.
Project: profile card | Use everything so far. | Photo, name, text and button; Equal space; Round photo; Comparing with a real design | Make three cards with different colours.

# Placing things
Flexbox: things in a row | Put items side by side. | display: flex; Row and column; gap; Space between and centre | Put a logo on the left and a menu on the right.
Flexbox: lining up and stretching | Control how items share space. | Lining up from top to bottom; Going to the next line; Growing and shrinking; Perfect centre in two lines | Centre a login box on the screen.
Practice: build a menu bar and cards | Use flexbox without help. | Reading a design as boxes; Menu bar; Row of cards; Fixing common mistakes | Copy the top part of a website you like.
Grid: rows and columns | Build a full layout. | display: grid; Columns and fr; gap; repeat() | Make a photo gallery with three columns.
Grid: bigger items and whole pages | Place items where you want. | Taking two columns; Naming areas; Cards that fit by themselves; Grid or flexbox? | Make a page with top, side, middle and bottom parts.
Position | Put things on top of others. | Normal flow; relative and absolute; fixed and sticky; Which one is on top: z-index | Make a menu that stays on top while you scroll.

# Every screen size
Phones first | Make pages that fit any screen. | Why most people use phones; Testing in the browser; Widths that can stretch; Pictures that never overflow | Open your old page in phone view and list what breaks.
Media queries | Change the layout for bigger screens. | What a media query says; Start small, then add; One column to three; Choosing the width where it changes | Make cards that show 1, 2 or 3 in a row.
A menu for phones | Build the menu people expect. | Hiding links on small screens; A menu button; Big enough to tap; Keyboard users | Add a phone menu to your site.
Project: shop page for all screens | Build a page that works everywhere. | Planning phone and laptop views; Products in a grid; Testing three widths; Fixing overflow | Test it on a real phone.

# Movement and polish
Hover, focus and buttons | Show that something can be clicked. | hover, focus and active; Never remove the focus line without giving another; Button styles; Disabled look | Design one button in four states.
Smooth changes | Make changes feel soft. | transition; How long is right; Moving, growing and turning; What is smooth to animate | Make a card lift gently when pointed at.
Simple animations | Make things move by themselves. | keyframes; Repeat and delay; A loading circle; Respecting people who prefer less movement | Make three dots that bounce one after another.
Styling forms | Make forms easy and good looking. | Boxes and labels; Focus and error looks; Checkbox and drop-down; Space between questions | Style your admission form.
Variables and dark mode | Change the whole look in one place. | Making a CSS variable; Colours in one list; Dark colours; Following the phone's setting | Add dark mode to your page.
Keeping CSS tidy | Read your own code next month. | Order of rules; Good class names; Removing repeats; A quick look at ready-made tools such as Tailwind | Clean up one old project.
Final project: plan and build | Turn a design into a page. | Choosing a design; Listing the parts; Building from top to bottom; Checking phone view as you go | Finish the top half.
Final project: finish and show | Put your work online. | Finishing the bottom half; Testing on friends' phones; Fixing; Publishing it | Share your link in the Community.
`;
export const JAVASCRIPT = `
# Getting started
What JavaScript does | Explain what JavaScript adds to a page. | HTML is the skeleton, CSS the clothes, JavaScript the movement; Examples: menus, likes, games; Opening the browser console; Your first alert and console.log() | Print your name in the console of any website.
Adding JavaScript to a page | Run your own file. | The script tag and where it goes; A separate .js file; Reading errors in the console; Comments | Print three messages from your own file.
Variables | Store a value and use it again. | A variable is a labelled box; let and const; Why we leave var alone; Rules for names | Store your name and age and print one sentence.
Types of data | Tell numbers, words and yes/no values apart. | Numbers and text; true and false; undefined and null in plain words; Checking with typeof | Make one of each type and print its type.
Joining text neatly | Put values inside a sentence. | Joining with +; Backticks and \${ }; Asking with prompt(); Changing text to a number | Ask for a name and greet the person.
Maths | Do every basic calculation. | + - * / and %; Power with **; Rounding with Math; Short forms such as += | Ask for a bill and print it with 18% tax added.

# Making decisions
Comparing values | Ask yes or no questions. | === and !==; Why we avoid ==; Bigger and smaller; Comparing text | Check if two words typed in match.
if and else | Choose between paths. | Writing if; Adding else; Many choices with else if; Testing values at the edge | Print a grade from marks.
Joining conditions | Check many things at once. | && needs both; || needs at least one; ! to turn it around; What counts as false | Check a username and a password together.
Short choices and switch | Pick the clearest way to choose. | One-line choice with ? and :; switch and break; Default; When if is clearer | Turn a day number into its name.
Project: ticket price | Use input, maths and choices. | Planning the rules; Child, adult and senior prices; Weekend price; Checking wrong input | Add a discount for groups of five.

# Repeating work
for loop | Repeat a known number of times. | Why loops exist; The three parts; Counting up and down; Multiplication table | Print the table of any number.
while loop, break and continue | Repeat until something changes. | while; Stopping an endless loop; break; continue | Keep asking until the password is right.
Practice with loops | Get answers out of loops. | Totals; Counting; Star patterns; Tracing on paper | Add all even numbers from 1 to 100.
Project: guess the number | Build your first game. | Random numbers; Hints; Counting tries; Playing again | Give only seven tries.
Revision and practice test 1 | Know what is clear and what is not. | Recap so far; Solving 5 problems together; Short test; Going through the answers | Redo every question you got wrong.

# Functions
Making functions | Name a piece of work and reuse it. | Why we avoid repeating; Writing and calling; Values you pass in; Getting an answer back with return | Write a function that returns the bigger number.
Arrow functions and default values | Write shorter functions. | The arrow way; When return can be left out; Default values; Both ways side by side | Rewrite three old functions as arrows.
Where variables live | Know why a variable is not found. | Inside and outside { }; Inside a function; A function that remembers; Why this is useful | Make a counter function that remembers its number.

# Keeping many values together
Arrays | Store many values in order. | Making an array; Positions start at 0; push, pop, shift and unshift; length and includes | Make a shopping list and add two items.
Going through arrays | Use every item. | for...of; forEach; Getting the position; Building a new list | Print only the marks above 60.
map, filter and find | Change, keep and find items. | map changes every item; filter keeps some; find gets the first; Joining them together | From a price list, show items under 500 rupees with tax added.
reduce, sort and slice | Get one answer, or a new order. | reduce step by step; Sorting numbers the right way; Cutting a part; Which ones change the old array | Find the total and the top three marks.
Objects | Describe one thing with many details. | Pairs of name and value; Reading and changing; Functions inside objects; this, in plain words | Describe your phone as an object.
Lists of objects | Work with real data. | Why most data looks like this; Finding one person; Changing one detail; Counting by group | Make a list of students and find the topper.
Taking values out and copying | Write cleaner code with data. | Taking values out into variables; Three dots to copy and join; Why a = b is not a copy; Leaving values safe | Add a student to a list without changing the old list.
Project: marks register | Use arrays and objects together. | Planning the data; Add and search; Average and topper; Neat output | Add a pass and fail count.
Revision and practice test 2 | Choose the right tool for data. | Recap; Solving 5 problems together; Short test; Going through the answers | Redo the questions you got wrong.

# Changing the page
Finding things on a page | Pick any part of a page in code. | How the browser keeps the page as a tree; querySelector; querySelectorAll; Changing text | Change the heading of your page from code.
Changing looks | Change style from code. | Adding and removing classes; toggle; Changing a picture; When to use style directly | Make a dark mode button.
Reacting to clicks | Run code when people do something. | addEventListener; Click and typing; What the event tells you; Counting clicks | Make a like button that counts.
Making new things on the page | Add and remove items. | createElement and append; Removing; Building a list from an array; Why text from people must go in as text | Show your student list on the page.
Working with forms | Read and check what people type. | Stopping the page from reloading; Reading values; Showing a clear message; Clearing the form | Check that an email and a password are filled in properly.
One listener for many items | Handle lists the simple way. | How a click travels up; Listening on the parent; Finding the item that was clicked; Keyboard events | Delete any item in a list with one listener.
Saving in the browser | Keep data after a refresh. | localStorage; Text only, so JSON; Loading when the page opens; What never to save there | Remember the visitor's name.
Project: to-do list, part 1 | Build an app people use. | Drawing the screen; Adding a task; Showing the list; Marking as done | Finish adding and marking.
Project: to-do list, part 2 | Finish and polish it. | Deleting; Filters: all, done, left; Saving; Making it look good | Add a count of tasks left.

# Time and the internet
Timers | Run code later or again and again. | setTimeout; setInterval; Stopping it; A clock on the page | Make a countdown from 10.
Waiting for things | Understand why some code finishes later. | The restaurant example: order, wait, get food; What a promise is; then and catch; Why order can surprise you | Guess the order of five messages, then run the code.
async and await | Write waiting code that reads easily. | async before a function; await; Handling problems with try and catch; Showing a loading message | Rewrite yesterday's code with await.
Getting data from the internet | Show real data on your page. | What an API is: a menu a website offers to programs; fetch; Reading JSON; When the internet fails | Show a random joke or a quote.
Project: weather page | Build with real data. | Choosing the API; Search box; Showing the answer nicely; Wrong city and no internet | Add a picture for sun, cloud and rain.

# Bigger programs
Splitting code into files | Keep big projects tidy. | import and export; One job per file; Names; Opening with Live Server | Split your to-do list into three files.
Classes | Make many objects from one plan. | A plan and the real thing; constructor; Functions inside; Building on another class | Make a BankAccount class.
Finding bugs | Fix your own code calmly. | Reading the error and its line number; console.log and the debugger; Common errors; Making the bug happen again first | Fix five broken programs.
Tools developers use | Know the words you will hear. | Node.js: JavaScript outside the browser; npm and packages; Git: save points for code; Putting a project on GitHub | Put your to-do list on GitHub.
Final project: plan | Know exactly what you will build. | Choosing: quiz, notes, or expense tracker; Screens on paper; The data you need; What to build first | Finish the plan and show a friend.
Final project: build | Have a working first version. | The main screen; The main action; Saving; Testing as you go | Complete the main feature.
Final project: finish and show | Put your work online. | Wrong input; Phone screens; Publishing; Everyone shows their project | Share your link in the Community and pick what to learn next.
`;
