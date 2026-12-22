/** Each line is one 45-minute class: title | what you can do after it | points to cover | what to try. */
export const REACT_NATIVE = `
# Getting started
How mobile apps are made | Explain what React Native does. | Native and cross-platform; How your code becomes a real screen; Expo; Android and iOS | List five apps and guess what each one needs from the phone.
JavaScript you will need | Read modern JavaScript easily. | Arrow functions; Destructuring and spread; map and filter; async and await | Rewrite a small program in modern style.
TypeScript basics | Catch mistakes before running the app. | Types; Interfaces; Optional values; Typing a function | Add types to a small shopping list program.
First app | See your own app on your own phone. | Node and Expo; Making a project; Expo Go; Fast refresh | Show your name and photo on your phone.
Components and props | Build a screen from small pieces. | Component; Props; Reusing; Files and folders | Make a profile card and use it three times.
State | Make the screen react to a tap. | useState; Pressable; Updating the right way; A counter | Make a counter that can't go below zero.

# Building screens
Styling | Make a screen look neat. | StyleSheet; Colours and fonts; Padding and margin; No CSS files here | Copy the look of a simple card.
Flexbox on a phone | Place things where you want them. | Column by default; justifyContent and alignItems; flex; Gap | Build a calculator layout.
Images, icons and safe areas | Fit every phone, notch included. | Local and online images; Icon sets; Safe area; Different screen sizes | Make a header that fits three phone sizes.
Lists | Show hundreds of rows smoothly. | ScrollView or FlatList; Keys; Empty list; Pull to refresh | Show a contact list with a search box.
Text input and forms | Take input without annoying people. | TextInput; Keyboard types; Keyboard covering the box; Checking input | Build a sign-up form with clear errors.
Revision and project: to-do app | Finish a small app alone. | Add, tick and delete; State in one place; Empty state; Neat look | Finish the to-do app and show it.

# Many screens
Moving between screens | Go forward and back. | Expo Router; Files as screens; Link and router; Passing an ID | Open a detail screen from your list.
Tabs and modals | Give an app a familiar shape. | Tab bar; Nested screens; Modal; Titles and icons | Add three tabs and one modal.
Effects | Do something when a screen opens. | useEffect; Dependencies; Cleaning up; Common mistakes | Make a timer that stops when you leave.
Sharing data | Use the same data on many screens. | Lifting state up; Context; Custom hooks; When to use a library | Share the theme with the whole app.
Zustand or Redux Toolkit | Keep a cart for the whole app. | Store; Actions; Selecting only what you need; Choosing one | Build a cart that three screens use.

# Real data
Calling an API | Show data from the internet. | fetch; Loading, error and success; JSON; Cancelling | Show a list from a free API.
TanStack Query | Let a library look after server data. | Queries; Caching; Mutations; Refreshing after a change | Rebuild your list with it.
Keeping data on the phone | Remember things after closing the app. | AsyncStorage; SecureStore; SQLite in short; What to keep where | Save your to-do list.
Sign-in | Know who is using the app. | Sign-in flow; Tokens; Protected screens; Signing out | Add sign-in to a practice API.
Working without internet | Stay useful on a bad network. | Noticing the network; Showing saved data; Sending later; Clear messages | Test your app in flight mode.
Revision and project: shop app | Join API, cart and navigation. | Product list; Detail; Cart; Order summary | Finish the shop app.

# Phone features and polish
Permissions, camera and gallery | Ask politely, and handle a no. | Asking at the right time; Picking a photo; Taking a photo; When it is refused | Let someone change their profile photo.
Location and maps | Show where something is. | Permission; Current place; Map and marker; Battery | Show your institute on a map.
Notifications | Remind without troubling people. | Local and push; Asking first; Opening the right screen; Quiet hours | Add a daily reminder.
Animation and gestures | Make movement that helps. | Reanimated; Fade and slide; Swipe; Reduced motion | Swipe a row to delete it, with undo.
Making it fast | Find and fix a slow screen. | Needless re-renders; Large lists; Image size; Profiler | Speed up a slow list and compare.
Dark mode and access for all | Let everyone use the app. | Theme colours; Labels for screen readers; Text size; Touch size | Use your app with a screen reader for five minutes.

# Release
Testing | Catch mistakes before users do. | What to test; Component tests; Real devices; Crash reports | Write three tests for your to-do app.
Build and publish | Prepare an app for the Play Store. | Icon, splash and name; EAS Build; Signing; Testing tracks and privacy form | Make an installable build of your app.
Final project | Build an app that somebody needs. | Idea; Screens on paper; Build; Test with three people | Show the app and what you changed after testing.
Interview practice | Explain your choices clearly. | React questions; React Native questions; Performance; Your project | Do a mock interview with a partner.
`;

export const FLUTTER = `
# Getting started
What is Flutter? | Explain what Flutter and Dart do. | One codebase; Flutter draws its own screen; Dart; Flutter and React Native | Find three apps made with Flutter.
Setting up | Run your first app. | Flutter SDK and Android Studio; flutter doctor; Emulator or phone; Hot reload | Change the starter app's title and colour.

# Dart
Variables and types | Store and change values. | int, double, String and bool; var, final and const; Text with values inside; Input and output | Work out a bill with tax.
Decisions and loops | Make a program choose and repeat. | if and else; switch; for and while; break | Print a times table of any number.
Lists, sets and maps | Keep many values together. | Lists; Sets; Maps; map, where and fold | Find the topper from a map of marks.
Functions | Write code once and use it often. | Parameters and return; Named and optional; Arrow functions; Functions as values | Write a function that gives a grade.
Classes | Describe a thing in code. | Fields and methods; Constructors; Named constructors; Private members | Make a BankAccount class.
Inheritance and mixins | Share behaviour between classes. | extends; Abstract classes; implements; Mixins | Model three kinds of vehicles.
Null safety and errors | Avoid the most common crash. | Nullable types; ?, ! and ??; late; try and catch | Fix a program with four null mistakes.
Waiting: Future and Stream | Do slow work without freezing. | Future; async and await; Errors; Streams | Fake a slow download with messages.
Revision and project: console quiz | Use all of Dart in one program. | Classes; Lists; Functions; Handling bad input | Finish a five-question quiz.

# Widgets
Everything is a widget | Read a widget tree. | MaterialApp and Scaffold; Text and Icon; const widgets; Splitting widgets | Build a visiting card.
Rows, columns and boxes | Place things on the screen. | Row and Column; Container and Padding; Expanded; Overflow stripes | Build a profile page.
Stateful widgets | Change the screen after a tap. | setState; Buttons; What should be state; Life of a widget | Make a counter with a reset.
Stack, images and themes | Give the app one good look. | Stack; Images and fonts; ThemeData; Dark theme | Build a product card with a badge.
Lists and grids | Show many items smoothly. | ListView.builder; GridView; ListTile and Card; Empty list | Show 100 items in a list, then a grid.
Forms | Take input and check it. | TextField and controller; Form and validator; Focus; Disposing | Build a sign-up form.
Revision and project: notes app | Finish a small app alone. | Add and edit; List; Delete with undo; Neat look | Finish the notes app.

# Many screens and shared state
Navigation | Go to a screen and come back with an answer. | push and pop; Passing data; Getting a result; go_router | Open a detail screen from a list.
Tabs and drawer | Give an app a familiar shape. | NavigationBar; Drawer; Tabs; Keeping each tab's place | Add three tabs to your notes app.
Provider | Share data without passing it down by hand. | The trouble with setState; ChangeNotifier; watch and read; Many providers | Build a cart used by two screens.
Riverpod or Bloc | Know the bigger tools. | Why teams use them; Same cart, new way; Testing; Choosing one | Rebuild the cart with one of them.

# Real data
Calling an API | Show data from the internet. | http package; Status codes; FutureBuilder; Loading and error | Show users from a free API.
JSON to Dart classes | Work with data safely. | fromJson and toJson; Lists; Missing values; Generated code in short | Write a model for a product.
Saving on the phone | Remember after closing. | shared_preferences; SQLite; Secure storage; What to keep where | Save the notes.
Firebase set-up and sign-in | Add accounts to an app. | Firebase project; Email sign-in; Google sign-in; Staying signed in | Add sign-in to the notes app.
Firestore | Keep data online and live. | Collections and documents; Reading live; Writing; Security rules | Sync your notes between two phones.
Revision and project: weather app | Join API, state and design. | Search a city; Loading and error; Icons; Last search saved | Finish the weather app.

# Phone features and polish
Permissions, camera and location | Use the phone's own features. | Asking at the right time; Picking a photo; Location and maps; When it is refused | Add a photo to a note.
Notifications | Remind people at the right time. | Local notifications; Firebase messaging; Asking first; Opening the right screen | Add a reminder to a note.
Animation | Move things with a purpose. | AnimatedContainer; Hero; AnimationController; Reduced motion | Animate a card opening into a page.
Every screen size | Look right on phones and tablets. | LayoutBuilder; MediaQuery; Text size; Landscape | Show two columns on a tablet.

# Release
Clean structure and testing | Keep a growing app in order. | Folders; Logic apart from screens; Unit and widget tests; DevTools | Write three tests for the notes app.
Publishing | Prepare an app for the Play Store. | Icon and name; Signing key and keeping it safe; App bundle; Testing track and privacy form | Make a release build of one app.
Final project | Build an app that somebody needs. | Idea; Screens on paper; Build; Test with three people | Show your app and what you learnt.
Interview practice | Explain Flutter clearly. | Dart questions; Widget questions; State management; Your project | Do a mock interview with a partner.
`;

export const NODE_EXPRESS = `
# Getting started
What does a backend do? | Follow a request from the button to the database. | Client and server; Request and response; API; A restaurant kitchen as an example | Draw what happens when you sign in to an app.
HTTP in simple words | Read any request. | Methods; Status codes; Headers and body; JSON | Look at five requests in the browser's Network tab.
Installing Node.js | Run JavaScript outside the browser. | Node and npm; Running a file; No window or document here; Version and nvm | Write a program that greets a name from the terminal.
Modules and packages | Split code and use other people's. | import and export; package.json; Installing a package; node_modules and the lock file | Split a calculator into three files.
Files and settings | Read files and keep secrets out of code. | fs and path; Reading and writing JSON; .env; .gitignore | Keep a small list of notes in a JSON file.

# How Node waits
Callbacks and the event loop | Say why Node doesn't stop and wait. | One thread; Slow work outside; Callbacks; Order of output | Guess the output of five short programs.
Promises and async/await | Write waiting code that reads well. | Promise; async and await; try and catch; Promise.all | Read three files one by one, then together.
A server without Express | See what Express saves you from. | http module; Reading the address; Sending JSON; 404 | Make a server with three addresses.

# Express
First Express server | Answer requests in a few lines. | Install; app.get; Sending JSON; Restarting by itself | Make routes for home, about and time.
Parameters, query and body | Take input from a request. | Route parameters; Query string; express.json; Testing with Postman | Make a route that adds two numbers in three ways.
CRUD in memory | Build a full set of routes. | Create, read, update and delete; Right status codes; IDs; Not found | Build a to-do API that uses an array.
Middleware | Run code before every route. | What next does; Order matters; A logger; Built-in ones | Write a middleware that logs time taken.
Routers and controllers | Keep a growing project tidy. | Router; Controller; Folders; One job per file | Split your to-do API into folders.
Errors in one place | Fail clearly and safely. | Errors in async routes; Error middleware; Useful messages; Hiding details from strangers | Give every route the same error shape.
Revision and project: contacts API | Build an API from a written brief. | Planning routes; CRUD; Errors; Postman collection | Finish the contacts API.

# MongoDB
Data as documents | Explain how MongoDB keeps data. | SQL and NoSQL; Database, collection and document; Atlas and Compass; _id | Make a database and add ten students.
Finding and changing | Ask MongoDB for exactly what you want. | insert and find; Comparison operators; update with $set; delete with care | Answer ten questions about your students.
Mongoose | Give your data a shape. | Connecting; Schema and model; Types and defaults; Closing properly | Connect your contacts API to MongoDB.
Validation | Refuse bad data. | required, min and enum; Own messages; Unique isn't validation; Checking input with Zod | Test your API with ten bad inputs.
Related data | Join students with their courses. | Embed or reference; ObjectId; populate; Many-to-many | Model a blog with authors and comments.
Search, sort and pages | Return long lists in small parts. | Filters from the query; Sort; skip and limit; Total count | Add search and pages to your API.
Indexes | Make a slow search fast. | What an index does; explain; Unique and compound; The cost | Compare a search before and after an index.
Aggregation | Get a report from thousands of documents. | $match; $group; $sort; $lookup | Find total sales by month.
Revision and project: blog API | Join routes, models and relations. | Posts; Comments; Search; Pages | Finish the blog API.

# Accounts and safety
Sign-up and passwords | Never store a password as it is. | Hashing; bcrypt; Same message for wrong email or password; Strong passwords | Add sign-up to the blog.
Sign-in with JWT | Remember who someone is. | What a token holds; Signing and checking; Cookie or header; Expiry | Add sign-in and a "me" route.
Protected routes and roles | Let each person do only their part. | Auth middleware; Owner checks; Roles; 401 and 403 | Let only the author edit a post.
Security basics | Close the common doors. | Injection; Helmet and CORS; Rate limits; Secrets | Try to break a partner's API, with permission.

# Real applications
File uploads | Take a photo from a user. | Multer; Size and type checks; Cloud storage; Deleting old files | Add a cover image to posts.
Email and scheduled jobs | Do work outside a request. | Sending email; Password reset link; Cron jobs; When one fails | Send a welcome email on sign-up.
Real time with Socket.IO | Send news without a refresh. | WebSocket idea; Events; Rooms; Who may join | Build a small group chat.
Joining it with React | Use your API from a real page. | fetch from React; CORS; Cookies; Loading and errors | Show your blog posts in React.
Testing an API | Change code without fear. | What to test; Vitest or Jest; Supertest; A test database | Write five tests for sign-in.
Going live | Put the API on the internet. | Production settings; Atlas access; Deploying; Logs | Deploy your blog API.
Final project | Build a full backend of your own. | Brief; Models; Routes; Security check | Present the API and its hardest part.
Interview practice | Explain your backend with ease. | Node questions; Express and MongoDB questions; Design a small API; Your project | Do a mock interview with a partner.
`;
