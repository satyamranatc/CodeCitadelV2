import type { Draw, Os, Pic } from "./pics";
import { ask, scene, type Path, type Stage } from "./types";

/** The same steps on both computers, with the small differences asked for by name. */
const pics = (make: (pick: <T>(win: T, mac: T) => T) => [say: string, d: Draw][]): Stage => {
  const on = (os: Os): Pic[] => make((win, mac) => (os === "win" ? win : mac)).map(([say, d]) => ({ say, d }));
  return { v: "pics", win: on("win"), mac: on("mac") };
};
type Code = Extract<Draw, { w: "code" }>;
const code = (d: Omit<Code, "w">): Draw => ({ w: "code", ...d });
const PAGE = ["<h1>My first page</h1>", "<p>Hello, world!</p>"], HELLO = ['name = "Asha"', 'print("Hello", name)'];

export const VSCODE: Path = {
  id: "vscode", name: "VS Code", art: "editor", guide: "Cody", line: "From a new laptop to your first program",
  about: "You have a laptop and have never written code? Start here. Every step has a picture, for Windows and for Mac. You install the editor, write a page, run Python and fix your own mistakes.",
  levels: [
    { name: "Set up your laptop", goal: "Files, folders, and VS Code on your computer.", art: "browser", chapters: [
      { slug: "files", title: "Files and folders", hook: "Before the first line of code, let's make a tidy place for it.", steps: [
        scene("Your laptop is a big cupboard", `A *file* is one thing you keep: a photo, a song, a page of code. A *folder* is a box that holds files, and other boxes too.

Code is nothing special. It's plain text in a file.`, { v: "cards", items: [["notes.txt", "A file with plain text"], ["photo.jpg", "A file with a picture"], ["index.html", "A file with a web page"], ["hello.py", "A file with a Python program"]] }, "A file is a thing. A folder is a box."),
        scene("The last letters tell you what it is", `Look at the end of a name: \`.jpg\`, \`.html\`, \`.py\`. This is the *extension*. It tells the computer what is inside.

Windows often hides it. Turn it on once, and you'll never save \`hello.py.txt\` by mistake.`, pics((p) => [
          [p("Open File Explorer. Press View at the top, then Show.", "Open Finder. In the menu at the top, press Finder, then Settings."), { w: "folder", title: p("Documents", "Documents"), items: [["file", "hello"], ["file", "index"], ["folder", "Photos"]], ring: "title" }],
          [p("Tick “File name extensions”. Now you see the full names.", "Press Advanced and tick “Show all filename extensions”."), { w: "box", title: p("View, Show", "Finder Settings, Advanced"), text: "", ticks: p([["Item check boxes", false], ["File name extensions", true], ["Hidden items", false]], [["Show all filename extensions", true], ["Show warning before emptying the Bin", true]]), buttons: [], ring: p("File name extensions", "Show all filename extensions") }],
        ]), "Always look at the last letters of a file."),
        scene("Make a home for your code", "One folder for everything you will ever build. Then you always know where to look.", pics((p) => [
          [p("Open File Explorer, the yellow folder at the bottom of the screen. Go to Documents.", "Open Finder, the blue face at the bottom of the screen. Go to Documents."), { w: "dock", item: p("File Explorer", "Finder"), ring: "item" }],
          [p("Press Ctrl + Shift + N. A new folder appears.", "Press Shift + Cmd + N. A new folder appears."), { w: "folder", title: "Documents", items: [["folder", "Photos"], ["folder", p("New folder", "untitled folder")]], ring: p("New folder", "untitled folder") }],
          ["Type the name code and press Enter. Small letters, no spaces.", { w: "folder", title: "Documents", items: [["folder", "Photos"], ["folder", "code"]], ring: "code" }],
        ]), "Use small letters and no spaces in names. Write my-page, not My Page."),
        ask("Which of these is a good name for a code file?", ["my-page.html", "My Page Final New.html", "page", "my page"], "Small letters, no spaces, and the right letters at the end."),
      ], test: [
        ask("What is a folder?", ["A box that holds files and other folders", "A kind of program", "A picture", "A web page"], "Files are the things, and folders keep them in order."),
        ask("What does .py at the end of a name tell you?", ["A Python program is inside", "The file is a photo", "The file is broken", "The file is very large"], "The last letters say what is inside: .py is Python, .html is a web page."),
        ask("You see hello.py.txt. What went wrong?", ["It was saved as a text file, not as Python", "Nothing, this is correct", "The laptop has a virus", "Python is too old"], "Only the last letters count, and here they are .txt."),
        ask("Why do we avoid spaces in the names of code files?", ["Many tools read a space as the end of the name", "Spaces use too much memory", "Spaces are not free", "The screen can't show them"], "In the terminal, my page.py looks like two names: my and page.py."),
        ask("What is code, really?", ["Plain text in a file", "A secret language of numbers only", "A picture", "Something only a server can read"], "That's why a simple text editor is enough to begin."),
      ] },
      { slug: "install", title: "Install VS Code", hook: "It's free, and it takes about five minutes.", steps: [
        scene("Why not just use Notepad?", `You can write code in Notepad, just as you can write a book on loose paper. But a *code editor* helps you while you write.

It colours the words, finishes them for you and marks mistakes in red. *VS Code* is made by Microsoft. It's free, and it's the same on Windows and on a Mac.`, { v: "cards", items: [["Colours", "Each kind of word gets its own colour, so you see a mistake sooner"], ["Suggestions", "Type three letters, and it offers the rest"], ["Red lines", "Something is wrong here, before you even run it"], ["Terminal", "Run your program without leaving the window"]] }),
        scene("Download it from the right place", "Only use the real page. Many other sites put adverts or worse inside the same download.", pics((p) => [
          ["Open your browser and type code.visualstudio.com at the top. Press Enter.", { w: "web", url: "code.visualstudio.com", title: "Your code editor", ring: "url" }],
          [p("Press the big Download button. The page knows that you have Windows.", "Press the big Download button. The page knows that you have a Mac."), { w: "web", url: "code.visualstudio.com", title: "Your code editor", text: "Free. Windows, macOS, Linux", buttons: [p("Download for Windows", "Download for macOS")], ring: "button" }],
          ["Wait until the download is finished. Then click it.", { w: "web", url: "code.visualstudio.com", title: "Thanks for downloading", saved: p("VSCodeUserSetup.exe", "VSCode.dmg"), ring: "saved" }],
        ]), "The address is code.visualstudio.com. Check it before you download."),
        scene("Install it", "Choose your computer, then go from picture to picture.", pics((p) => p<[string, Draw][]>([
          ["Read the agreement. To go on, you have to accept it. Then press Next.", { w: "box", title: "Setup", text: "License agreement", ticks: [["I accept the agreement", true]], buttons: ["Cancel", "Next"], ring: "Next" }],
          ["Tick “Create a desktop icon” if you like. Leave “Add to PATH” on. It lets you open VS Code from the terminal.", { w: "box", title: "Setup", text: "Additional tasks", ticks: [["Create a desktop icon", true], ["Add to PATH", true]], buttons: ["Back", "Next"], ring: "Add to PATH" }],
          ["You may see a page about Copilot, an AI helper. You don't need it now. Choose “Don't add”, then press Next.", { w: "box", title: "Setup", text: "GitHub Copilot CLI", ticks: [["Install now", false], ["Don't add the copilot command", true]], buttons: ["Back", "Next"], ring: "Don't add the copilot command" }],
          ["Press Install and wait a minute. Then press Finish. VS Code opens.", { w: "box", title: "Setup", text: "Ready to install", buttons: ["Back", "Install"], ring: "Install" }],
        ], [
          ["Open the file you downloaded. A small window appears.", { w: "folder", title: "Downloads", items: [["box", "VSCode.dmg"]], ring: "VSCode.dmg" }],
          ["Drag the blue icon onto the Applications folder. This puts VS Code on your Mac.", { w: "folder", title: "Visual Studio Code", items: [["app", "Visual Studio Code"], ["folder", "Applications"]], drag: true, ring: "Applications" }],
          ["Open Applications and double-click Visual Studio Code.", { w: "folder", title: "Applications", items: [["app", "Safari"], ["app", "Visual Studio Code"]], ring: "Visual Studio Code" }],
          ["Your Mac asks if you are sure, because it came from the internet. Press Open.", { w: "box", title: "Visual Studio Code", text: "This app was downloaded from the internet. Do you want to open it?", buttons: ["Cancel", "Open"], ring: "Open" }],
        ]))),
        scene("Keep it close", "You'll open it every day, so give it a fixed place at the bottom of your screen.", pics((p) => [
          [p("Press the Windows key and type code. Visual Studio Code is the first result. Press Enter.", "Press Cmd + Space and type code. Visual Studio Code is the first result. Press Return."), { w: "find", typed: "code", found: "Visual Studio Code", ring: "found" }],
          [p("Right-click its icon at the bottom and choose “Pin to taskbar”.", "Control-click its icon in the Dock. Choose Options, then “Keep in Dock”."), { w: "dock", item: p("Pin to taskbar", "Keep in Dock"), ring: "menu" }],
        ])),
        ask("Where should you download VS Code from?", ["code.visualstudio.com", "Any site that offers it", "A link in a chat group", "A pen drive from a friend"], "Only the real page gives you the real program."),
      ], test: [
        ask("How much does VS Code cost?", ["Nothing, it is free", "A small fee each month", "It is free for one month", "Only schools can use it"], "It is free for everybody, also for work."),
        ask("What can a code editor do that Notepad can't?", ["Colour the code and mark mistakes", "Save a file", "Write text", "Close a window"], "Both can save text. The editor understands what you write."),
        ask("On a Mac, where does the app belong?", ["In the Applications folder", "In the Bin", "On a pen drive", "In Photos"], "Drag it there from the small window."),
        ask("On Windows, why do we leave “Add to PATH” on?", ["So the terminal can find VS Code", "To make the screen brighter", "To save battery", "To get more storage"], "Then typing code . in the terminal opens a folder."),
        ask("Which file do you get on a Mac?", ["One that ends in .dmg", "One that ends in .exe", "One that ends in .mp3", "One that ends in .py"], "An .exe is for Windows, and a .dmg is for a Mac."),
      ] },
      { slug: "look-around", title: "Look around", hook: "So many buttons! You need only five of them today.", steps: [
        scene("The first time it opens", "VS Code shows a Welcome page. It may ask you to sign in or to choose a colour theme. You don't need an account. You can skip the sign in.", pics(() => [
          ["This is the Welcome page. Nothing here is important today. Close it with the small x on its tab.", code({ side: "none", tab: "Welcome", code: ["# Welcome", "", "Open Folder...", "New File..."], ring: "tab" })],
          ["Choose the colours you like: dark or light. You can change them at any time.", code({ side: "none", tab: "Welcome", code: ["# Choose a theme"], palette: ["", ["Dark", "Light", "Dark High Contrast"]], ring: "palette" })],
        ])),
        scene("The five parts of the window", "Go through the pictures. Each one shows one part.", pics((p) => {
          const d = { side: "files" as const, folder: "code", files: ["index.html", "style.css"], tab: "index.html", code: PAGE, status: "Ln 1, Col 1" };
          return [
            ["The Activity Bar. Each picture opens a different tool: files, search, Git, run and extensions.", code({ ...d, ring: "bar" })],
            ["The Side Bar. Here you see the files of your folder.", code({ ...d, ring: "side" })],
            ["The Editor. You write here. Each open file has a tab.", code({ ...d, ring: "editor" })],
            [`The Panel. The terminal lives here. Press Ctrl + \` to open and close it.`, code({ ...d, term: [p("PS C:\\code>", "code %")], ring: "term" })],
            ["The Status Bar. It shows your line number, and how many mistakes there are.", code({ ...d, ring: "status" })],
          ];
        }), "Left: your files. Middle: your code. Bottom: the terminal."),
        scene("Lost something?", "Every beginner closes something by mistake. Nothing is broken! These keys bring it back.", { v: "keys", ids: ["sidebar", "explorer", "terminal", "palette"] }, "If you remember only one, take the Command Palette. It can find all the others."),
        ask("Your list of files has disappeared. What do you do?", ["Press Ctrl + B, or Cmd + B on a Mac", "Install VS Code again", "Restart the laptop", "Buy a bigger screen"], "The Side Bar was only hidden. The same keys hide it and show it."),
      ], test: [
        ask("Where do you see the files of your folder?", ["In the Side Bar", "In the Status Bar", "In the terminal only", "On the tab"], "The first button of the Activity Bar, Explorer, shows them there."),
        ask("What does the Status Bar tell you?", ["Your line number and the number of mistakes", "The weather", "Your marks", "Your password"], "It's the thin line at the very bottom."),
        ask("Do you need an account to use VS Code?", ["No", "Yes, a paid one", "Yes, from your school", "Only on a Mac"], "You can skip the sign in and write code at once."),
        ask("What lives in the Panel at the bottom?", ["The terminal", "Your photos", "The browser", "The list of themes"], "You run your programs there."),
        ask("You can't find a button. What helps most?", ["The Command Palette", "Closing VS Code", "A new keyboard", "Deleting the folder"], "Type what you want in simple words, and it finds the command."),
      ] },
    ] },
    { name: "Your first page", goal: "Open a folder, write a web page and see it in the browser.", art: "rocket", chapters: [
      { slug: "open-folder", title: "Open a folder", hook: "The habit that saves beginners the most trouble.", steps: [
        scene("Open the folder, not the file", `Most problems of beginners start here. They open *one file*, and then VS Code doesn't know the files around it.

Open the *whole folder*. Then everything is in one place: your files, the search and the terminal.`, undefined, "Always begin with File, Open Folder."),
        scene("Do it now", "We use the folder `code` that you made in the first chapter.", pics((p) => [
          ["Press File at the top. Choose Open Folder.", code({ side: "none", menu: ["File", ["New File...", "New Window", "Open Folder...", "Save"], 2], ring: "menu" })],
          [p("Click your folder “code” once. Then press Select Folder.", "Click your folder “code” once. Then press Open."), { w: "folder", title: "Documents", items: [["folder", "Photos"], ["folder", "code"]], ring: "code" }],
          ["VS Code asks if you trust the authors. It's your own folder, so press Yes.", code({ side: "files", folder: "code", files: [], ask: ["Do you trust the authors of the files in this folder?", "Code in this folder may run by itself.", ["No", "Yes, I trust"]], ring: "ask" })],
          ["Now you see CODE on the left. The folder is open, and still empty.", code({ side: "files", folder: "code", files: [], ring: "folder" })],
        ])),
        scene("Is “Yes, I trust” always right?", "For your own folder, yes. But if you got a folder from a stranger, press No. Code can do things on your computer, and No keeps it from running by itself. You can still read every file.", undefined, "Your own folder: yes. A folder from a stranger: no."),
        ask("A stranger sends you a folder with code. What do you press?", ["No, and read the files first", "Yes, at once", "Yes, if the name is nice", "Delete VS Code"], "You can read everything without trusting it."),
      ], test: [
        ask("What should you open in VS Code?", ["The whole folder of your project", "Only one file", "The Downloads folder, always", "A photo"], "Then VS Code knows all the files that belong together."),
        ask("Where is Open Folder?", ["In the File menu", "In the Status Bar", "In the browser", "In the Bin"], "File, then Open Folder."),
        ask("Why does VS Code ask if you trust a folder?", ["Because code in it could run by itself", "To sell you something", "To check your spelling", "Because the folder is too big"], "It protects you from code written by strangers."),
        ask("What is shown at the top of the file list?", ["The name of the open folder", "The time", "Your battery", "The price"], "Look there if you aren't sure where you are."),
        ask("You opened only one file, and the terminal doesn't find it. Why?", ["The terminal is in a different folder", "The file is too short", "The terminal is broken", "The file needs a password"], "When you open the folder, the terminal starts in the right place."),
      ] },
      { slug: "first-page", title: "Write a web page", hook: "Two lines, and you have made a page.", steps: [
        scene("Make the file", "We start with a web page, because you don't have to install anything else. Every laptop has a browser.", pics(() => [
          ["Move the mouse over CODE on the left. Press the small page with a plus: New File.", code({ side: "files", folder: "code", files: [], ring: "newfile" })],
          ["Type index.html and press Enter. The file opens in the middle.", code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", code: [""], ring: "index.html" })],
        ]), "The first page of every website is called index.html."),
        scene("Write two lines", `Type them yourself, don't copy. Your fingers learn too.

\`h1\` is a big heading. \`p\` is a normal line. Notice how VS Code writes the closing part for you.`, pics((p) => [
          ["Type the heading. After <h1> the end </h1> appears by itself.", code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", unsaved: true, code: ["<h1>My first page</h1>"], ring: "editor" })],
          ["Add the second line. See the round dot on the tab? It means: not saved yet.", code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", unsaved: true, code: PAGE, ring: "tab" })],
          [p("Press Ctrl + S. The dot becomes an x. Now it is saved.", "Press Cmd + S. The dot becomes an x. Now it is saved."), code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", code: PAGE, ring: "tab" })],
        ]), "A dot on the tab means: not saved."),
        scene("See it in the browser", "Your file is already a real web page. Let's open it.", pics((p) => [
          [p("Right-click index.html on the left. Choose “Reveal in File Explorer”.", "Right-click index.html on the left. Choose “Reveal in Finder”."), code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", code: PAGE, menu: ["", ["Open to the Side", p("Reveal in File Explorer", "Reveal in Finder"), "Rename..."], 1], ring: "menu" })],
          ["Double-click the file. It opens in your browser.", { w: "folder", title: "code", items: [["file", "index.html"]], ring: "index.html" }],
          ["You made this! Change the text, save, and load the page again.", { w: "web", url: "code/index.html", title: "My first page", text: "Hello, world!", ring: "title" }],
        ]), "Change, save, reload. You'll do this a thousand times."),
        ask("You changed the text, but the browser shows the old one. What did you forget?", ["To save, or to reload the page", "To pay for the page", "To restart the laptop", "To install Python"], "Look for the dot on the tab. Then reload the page."),
      ], test: [
        ask("What does a round dot on a tab mean?", ["The file isn't saved yet", "The file is perfect", "The file is deleted", "You have a message"], "Save it, and the dot becomes an x."),
        ask("What is the usual name of the first page of a website?", ["index.html", "first.jpg", "page.py", "website.exe"], "Servers look for this name first."),
        ask("Which keys save a file?", ["Ctrl + S, or Cmd + S", "Ctrl + Z, or Cmd + Z", "Ctrl + W, or Cmd + W", "Ctrl + P, or Cmd + P"], "S stands for save."),
        ask("What does <h1> make?", ["A big heading", "A link", "A picture", "A sound"], "h for heading, and 1 is the largest."),
        ask("What do you need to see your own web page?", ["Only a browser", "A server in another country", "Python", "An account"], "A double click on the file is enough."),
      ] },
      { slug: "look-nice", title: "Your own look", hook: "You'll look at this window for hours. Make it comfortable.", steps: [
        scene("Change the colours", "The colours of the editor are called a *theme*. Try a few. Your code stays the same.", pics(() => [
          ["Press the gear at the bottom left. Choose Themes, then Color Theme.", code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", code: PAGE, menu: ["", ["Settings", "Extensions", "Themes"], 2], ring: "gear" })],
          ["Move with the arrow keys. The window changes at once. Press Enter when you like one.", code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", code: PAGE, light: true, palette: ["", ["Light", "Dark", "Dark High Contrast"]], ring: "palette" })],
        ])),
        scene("Make the text bigger", "If you have to bend forward to read, the text is too small. Your eyes matter more than a few extra lines on the screen.", { v: "keys", ids: ["bigger", "settings", "wrap"] }, "In Settings, search for “font size” to change only the code."),
        scene("Let it save for you", "Auto Save is a gift for beginners. It saves a moment after you stop typing.", pics(() => [
          ["Press File at the top.", code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", code: PAGE, menu: ["File", ["Save", "Save All", "Auto Save"], 2], ring: "menu" })],
          ["Click Auto Save. A tick appears next to it. From now on, the dot goes away by itself.", code({ side: "files", folder: "code", files: ["index.html"], tab: "index.html", code: PAGE, ring: "tab" })],
        ])),
        ask("What does a theme change?", ["Only the colours of the editor", "Your code", "The speed of the laptop", "The language of Python"], "Nothing in your files changes."),
      ], test: [
        ask("How do you change the colours of VS Code?", ["With the gear, then Themes", "By writing new code", "In the browser", "By buying a theme"], "The gear is at the bottom left."),
        ask("What does Auto Save do?", ["It saves a moment after you stop typing", "It sends your file to a teacher", "It deletes old files", "It writes code for you"], "You find it in the File menu."),
        ask("How do you find the setting for the size of the code?", ["Open Settings and search for font size", "Change the screen", "Move closer", "Write it in index.html"], "Settings has a search box at the top."),
        ask("Which keys make everything bigger?", ["Ctrl and =, or Cmd and =", "Ctrl and S, or Cmd and S", "Alt and F4", "Shift and A"], "The same with - makes it smaller."),
        ask("You chose a theme you don't like. What now?", ["Choose another one, nothing is lost", "Install VS Code again", "Write all files again", "Call for help"], "You can change it as often as you want."),
      ] },
    ] },
    { name: "Python in VS Code", goal: "Install Python, run a program and talk to it.", art: "snake", chapters: [
      { slug: "extensions", title: "Extensions", hook: "VS Code is like a phone: the real fun starts with the apps.", steps: [
        scene("What is an extension?", `VS Code knows a little about every language. An *extension* teaches it one of them really well, or adds a new tool.

It's like adding an app to your phone.`, { v: "cards", items: [["Python", "Runs your Python files with one button. Made by Microsoft."], ["Prettier", "Puts the spaces of HTML, CSS and JavaScript in order"], ["Live Server", "Reloads your web page by itself when you save"], ["Code Spell Checker", "Finds spelling mistakes in names and comments"]] }),
        scene("Add the Python extension", "Look at who made it before you press Install. Some have nearly the same name.", pics(() => [
          ["Press the four small squares on the left. This is Extensions.", code({ side: "ext", list: [], ring: "ext" })],
          ["Type python in the search box. Take the one from Microsoft.", code({ side: "ext", list: [["Python", "Microsoft", "Install"], ["Python Tools", "Somebody else", "Install"]], ring: "row" })],
          ["Press Install and wait a few seconds. The button goes away. Done!", code({ side: "ext", list: [["Python", "Microsoft"]], tab: "Python", code: ["# Python", "by Microsoft"], ring: "row" })],
        ]), "Check the name of the maker, and how many people use it."),
        scene("Less is more", "It's tempting to add fifty. But each one makes VS Code a little slower, and each one can read your files. Start with the one you need today.", undefined, "Add an extension when you miss something, not before."),
        ask("Two extensions are called Python. Which one do you take?", ["The one made by Microsoft", "The one with the nicest picture", "Both of them", "The newest one"], "Look at the maker, not at the picture."),
      ], test: [
        ask("What is an extension?", ["Something that adds a new power to VS Code", "A longer cable", "A second laptop", "A kind of file"], "Like an app on a phone."),
        ask("Where do you find new extensions?", ["Behind the four squares in the Activity Bar", "In the Bin", "In index.html", "In the Status Bar"], "Or press Ctrl + Shift + X, on a Mac Cmd + Shift + X."),
        ask("What should you check before you install one?", ["Who made it", "The colour of its picture", "How long its name is", "The day of the week"], "An extension can read your files, so trust matters."),
        ask("Why not install a hundred?", ["VS Code gets slower", "It costs money", "It's against the law", "They delete each other"], "Keep the ones you really use."),
        ask("What does Live Server do?", ["It reloads your page when you save", "It writes Python", "It makes backups", "It cleans the screen"], "Very useful while you learn HTML and CSS."),
      ] },
      { slug: "install-python", title: "Install Python", hook: "The extension is not Python itself. Most beginners miss this.", steps: [
        scene("Three things work together", "VS Code is the desk. The extension is the helper at the desk. But *Python itself* is the machine that runs your program, and you install it separately.", { v: "cards", items: [["VS Code", "Where you write"], ["The Python extension", "Connects VS Code to Python"], ["Python", "Runs what you wrote"]] }, "No Python on the laptop, no program."),
        scene("Get Python", "Again, only from the real page.", pics((p) => [
          ["Open python.org/downloads in your browser.", { w: "web", url: "python.org/downloads", title: "Download Python", ring: "url" }],
          ["Press the first Download button.", { w: "web", url: "python.org/downloads", title: "Download Python", text: "The latest version", buttons: ["Download Python"], ring: "button" }],
          [p("Open the file and press Install. An older installer has a box “Add python.exe to PATH”. If you see it, tick it.", "Open the file. Press Continue, read and agree to the licence, then press Install. Your Mac asks for your password."), { w: "box", title: "Install Python", text: p("Ready to install", "Standard install"), ...p<{ ticks?: [string, boolean][] }>({ ticks: [["Add python.exe to PATH", true]] }, {}), buttons: ["Cancel", "Install"], ring: "Install" }],
        ])),
        scene("Is it really there?", "Ask in the terminal. If VS Code was open, close it and open it again first. Otherwise it doesn't know about Python yet.", pics((p) => [
          ["Open the terminal with Ctrl + `.", code({ side: "files", folder: "code", files: ["index.html"], term: [p("PS C:\\code>", "code %")], ring: "term" })],
          [p("Type python --version and press Enter. If it asks to install Python now, say yes.", "Type python3 --version and press Return. On a Mac there is a 3 in the name."), code({ side: "files", folder: "code", files: ["index.html"], term: [p("PS C:\\code> python --version", "code % python3 --version"), "Python 3.x.x"], ring: "term" })],
        ]), "Any number that starts with 3 is fine."),
        ask("The terminal says that python is not found. What do you try first?", ["Close VS Code, open it again and ask once more", "Buy a new laptop", "Delete your folder", "Change the theme"], "A terminal that was open before doesn't know about new programs."),
      ], test: [
        ask("Which of the three really runs your program?", ["Python itself", "The theme", "The Python extension", "The Side Bar"], "The extension only connects VS Code to it."),
        ask("Where do you get Python?", ["python.org", "A random video description", "index.html", "The Bin"], "Only the real page."),
        ask("What do you type on a Mac to see the version?", ["python3 --version", "version python", "open python", "print version"], "On a Mac the command has a 3 in it."),
        ask("Why should you open VS Code again after installing Python?", ["An old terminal doesn't know about it yet", "To save power", "To change the colours", "It isn't needed, ever"], "The terminal reads the list of programs only when it starts."),
        ask("The answer is “Python 3.13.1”. Is that good?", ["Yes, everything that starts with 3 is fine", "No, it has to be 2", "No, the number is too long", "Only on Windows"], "Python 2 is the old one, and nobody learns it any more."),
      ] },
      { slug: "run-python", title: "Run your first program", hook: "Two lines of Python, and your laptop says hello.", steps: [
        scene("Write it and run it", "The button with the triangle runs the open file. It's at the top right.", pics((p) => [
          ["Make a new file with the name hello.py.", code({ side: "files", folder: "code", files: ["hello.py", "index.html"], tab: "hello.py", code: [""], ring: "hello.py" })],
          ["Type these two lines and save.", code({ side: "files", folder: "code", files: ["hello.py", "index.html"], tab: "hello.py", code: HELLO, ring: "editor" })],
          ["Press the triangle at the top right.", code({ side: "files", folder: "code", files: ["hello.py", "index.html"], tab: "hello.py", code: HELLO, ring: "play" })],
          ["The terminal opens, and there is your answer.", code({ side: "files", folder: "code", files: ["hello.py"], tab: "hello.py", code: HELLO, term: [p("PS C:\\code> python hello.py", "code % python3 hello.py"), "Hello Asha"], ring: "term" })],
        ]), "Write, save, press the triangle."),
        scene("The terminal is a chat", `You type a command, and the computer answers. That's all.

The line before your command shows the folder you are in. Go through the four commands that you need most.`, { v: "lines", title: "Terminal", rows: [["python hello.py", "Run this file. On a Mac: python3 hello.py"], ["ls", "Show the files in this folder"], ["cd my-folder", "Go into a folder"], ["cd ..", "Go back one folder"]] }, "Ctrl + C stops a program that never ends, on a Mac too."),
        scene("Your program asks you", `Add \`input\`, and the program waits for you. Where do you type the answer? In the *terminal*, not in the file.`, pics(() => [
          ["Change the first line like this, and run it again.", code({ side: "files", folder: "code", files: ["hello.py"], tab: "hello.py", code: ['name = input("Name? ")', 'print("Hello", name)'], ring: "play" })],
          ["Click in the terminal. Type your name and press Enter.", code({ side: "files", folder: "code", files: ["hello.py"], tab: "hello.py", code: ['name = input("Name? ")', 'print("Hello", name)'], term: ["Name? Ravi", "Hello Ravi"], ring: "term" })],
        ])),
        ask("Your program shows “Name?” and nothing more happens. Why?", ["It waits for you to type in the terminal", "It has crashed", "Python is too slow", "The file is empty"], "Click in the terminal, type and press Enter."),
      ], test: [
        ask("Which button runs the open Python file?", ["The triangle at the top right", "The gear", "The x on the tab", "The magnifying glass"], "It saves you from typing the command."),
        ask("Where do you see the result of print?", ["In the terminal", "On the tab", "In the Side Bar", "In the browser"], "The Panel at the bottom opens by itself."),
        ask("What does cd .. do?", ["It goes back one folder", "It deletes a folder", "It closes VS Code", "It copies a disc"], "cd means change directory, and a directory is a folder."),
        ask("Your program never stops. Which keys stop it?", ["Ctrl + C in the terminal", "Ctrl + S", "Enter", "Space"], "Click in the terminal first."),
        ask("Where do you type the answer to input()?", ["In the terminal", "In the file", "In Settings", "In the search box"], "The file is for code, and the terminal is for talking to the program."),
      ] },
    ] },
    { name: "Work like a developer", goal: "Read mistakes, find anything and keep your work safe.", art: "trophy", chapters: [
      { slug: "mistakes", title: "Red lines are friends", hook: "Good developers see errors all day. They just read them.", steps: [
        scene("VS Code shows you the place", "A red line means: something is wrong here, or in the line above. Move the mouse over it and read.", pics((p) => [
          ["Here the last bracket is missing. VS Code draws a red line.", code({ side: "files", folder: "code", files: ["hello.py"], tab: "hello.py", code: ['name = "Asha"', 'print("Hello", name'], bad: 1, status: "1 error", ring: "bad" })],
          [p("Press Ctrl + Shift + M. The Problems list shows every mistake with its line.", "Press Cmd + Shift + M. The Problems list shows every mistake with its line."), code({ side: "files", folder: "code", files: ["hello.py"], tab: "hello.py", code: ['name = "Asha"', 'print("Hello", name'], bad: 1, status: "1 error", term: ['hello.py  Ln 2', '"(" was not closed'], ring: "term" })],
          ["Add the bracket. The red line goes away.", code({ side: "files", folder: "code", files: ["hello.py"], tab: "hello.py", code: HELLO, status: "0 errors", ring: "status" })],
        ]), "Read the message before you change anything."),
        scene("Read an error from the bottom", "Python writes a lot when something fails. Don't panic. The *last line* says what went wrong, and the line above it says where.", { v: "lines", title: "Terminal", rows: [["Traceback (most recent call last):", "This only means: here is how I got there"], ['  File "hello.py", line 2', "Where: in hello.py, line 2"], ["    print(nam)", "The line itself"], ["NameError: name 'nam' is not defined", "What: Python doesn't know the word nam. It should be name."]] }, "Last line: what. Line above: where."),
        scene("Four you will meet this week", "Guess what each one means. Then turn the card.", { v: "cards", items: [["SyntaxError", "Something is written wrong: a bracket, a colon or a quote is missing"], ["IndentationError", "The spaces at the start of a line are wrong"], ["NameError", "A name is spelled wrong, or was never made"], ["ModuleNotFoundError", "You use a package that isn't installed"]] }),
        ask("Where do you start reading a Python error?", ["At the last line", "At the first line", "In the middle", "You close it quickly"], "The last line says what went wrong."),
      ], test: [
        ask("What does a red line under your code mean?", ["Something is wrong here or just above", "This line is important", "The line is saved", "The line is too long"], "Move the mouse over it to read why."),
        ask("NameError: name 'totl' is not defined. What is likely?", ["A spelling mistake", "No internet", "Python is too old", "The file is too long"], "It was probably called total."),
        ask("Which list shows all mistakes at once?", ["Problems", "Extensions", "Themes", "Welcome"], "Ctrl + Shift + M, on a Mac Cmd + Shift + M."),
        ask("An error says line 42. How do you get there fast?", ["Ctrl + G, then 42", "Scroll for a while", "Start from the beginning", "Ctrl + S"], "Go to Line, the same keys on both computers."),
        ask("What does IndentationError talk about?", ["The spaces at the start of a line", "The size of the screen", "The name of the file", "The speed of the program"], "In Python these spaces are part of the language."),
      ] },
      { slug: "faster", title: "Find anything, change everything", hook: "Leave the mouse alone for five minutes.", steps: [
        scene("The box that does everything", "The Command Palette is a search box for VS Code itself. Don't remember where a button is? Type what you want.", pics((p) => [
          [p("Press Ctrl + Shift + P.", "Press Cmd + Shift + P."), code({ side: "files", folder: "code", files: ["hello.py", "index.html"], tab: "hello.py", code: HELLO, palette: [">", ["Python: Select Interpreter", "Preferences: Color Theme", "Format Document"]], ring: "palette" })],
          ["Type a part of the name, such as theme. Press Enter on the right one.", code({ side: "files", folder: "code", files: ["hello.py", "index.html"], tab: "hello.py", code: HELLO, palette: ["> theme", ["Preferences: Color Theme", "Preferences: File Icon Theme"]], ring: "palette" })],
          [p("With Ctrl + P, the same box finds your files.", "With Cmd + P, the same box finds your files."), code({ side: "files", folder: "code", files: ["hello.py", "index.html"], tab: "hello.py", code: HELLO, palette: ["ind", ["index.html"]], ring: "palette" })],
        ]), "With > it finds commands. Without it, files."),
        scene("Six keys that save an hour", "Try them on the keyboard. Then use one of them all day, and tomorrow the next one.", { v: "keys", ids: ["comment", "moveup", "copyline", "next", "format", "findall"] }),
        scene("Change one word in many places", "You wrote name five times, and now it should be student. Don't change it by hand.", pics((p) => [
          [p("Click on the word and press Ctrl + D. It is selected.", "Click on the word and press Cmd + D. It is selected."), code({ side: "none", tab: "hello.py", code: ["«name» = input()", "print(name)", "print(len(name))"], ring: "editor" })],
          ["Press the same keys again and again. Each time, the next one is selected too.", code({ side: "none", tab: "hello.py", code: ["«name» = input()", "print(«name»)", "print(len(«name»))"], ring: "editor" })],
          ["Type the new word once. It changes everywhere.", code({ side: "none", tab: "hello.py", unsaved: true, code: ["student = input()", "print(student)", "print(len(student))"], ring: "editor" })],
        ])),
        ask("You want to open style.css, and there are 80 files. What is fastest?", ["Ctrl + P or Cmd + P, then type sty", "Scroll through the list", "Close some files", "Search on the internet"], "A few letters are enough."),
      ], test: [
        ask("Which keys open the Command Palette?", ["Ctrl + Shift + P, or Cmd + Shift + P", "Ctrl + C, or Cmd + C", "Alt + Tab, or Cmd + Tab", "Ctrl + S, or Cmd + S"], "The key F1 works too."),
        ask("What does > at the start of the box mean?", ["You search for commands", "You search for files", "Something is wrong", "The box is full"], "Delete the > and the box finds files."),
        ask("How do you turn a line into a comment fast?", ["Ctrl + /, or Cmd + /", "Type it again", "Delete it", "Ctrl + P, or Cmd + P"], "The same keys turn it back into code."),
        ask("What does Ctrl + D, or Cmd + D, do?", ["It selects the same word once more", "It deletes the file", "It downloads something", "It makes the window dark"], "Then you change all of them at once."),
        ask("What does Format Document do?", ["It puts the spaces in order", "It deletes the file", "It finds wrong answers", "It prints the page"], "The program does the same as before. It is only easier to read."),
      ] },
      { slug: "keep-safe", title: "Keep your work safe", hook: "One day a laptop falls into a cup of tea. Be ready.", steps: [
        scene("Go back in time", "VS Code quietly keeps older versions of your files. You deleted something yesterday? Look at the *Timeline*.", pics(() => [
          ["Click your file. Then open Timeline, at the bottom of the file list.", code({ side: "files", folder: "code", files: ["hello.py", "index.html", "› Timeline"], tab: "hello.py", code: HELLO, ring: "› Timeline" })],
          ["Every time you saved is listed. Click one to see what has changed.", code({ side: "files", folder: "code", files: ["hello.py", "⌄ Timeline", "Saved, 2 hours ago", "Saved, yesterday"], tab: "hello.py", code: HELLO, ring: "Saved, yesterday" })],
        ]), "The Timeline is only on this laptop. It's no backup."),
        scene("Meet Git", `Real teams use *Git*. It takes a photo of your whole project whenever you ask. GitHub keeps these photos on the internet, so they survive a broken laptop.

VS Code has it built in: the third button on the left. There's a whole course about it here, with the name Git.`, pics(() => [
          ["This is Source Control. Write what you did, then press Commit.", code({ side: "git", files: ["hello.py", "index.html"], tab: "hello.py", code: HELLO, ring: "git" })],
        ])),
        scene("Your checklist", "Can you do all of this without looking it up? Then you're ready for any language.", { v: "order", items: ["Open the folder of the project", "Make a file with the right ending", "Write a few lines", "Save it", "Run it", "Read the result, or the error"] }, "Small steps: write a little, run it, read. Then go on."),
        ask("Your laptop breaks. Where is your code safe?", ["On GitHub, if you have pushed it", "In the Timeline", "On the tab", "In the theme"], "The Timeline is gone together with the laptop."),
      ], test: [
        ask("What does the Timeline show?", ["Older versions of this file", "Your calendar", "The battery", "All extensions"], "A new one is kept when you save."),
        ask("Why is the Timeline no real backup?", ["It's only on this laptop", "It costs money", "It only works at night", "It only keeps photos"], "A backup has to be in another place."),
        ask("What does Git do?", ["It keeps versions of your whole project", "It makes the editor faster", "It translates code", "It plays music"], "You decide when a version is kept."),
        ask("What should you do after writing a few lines?", ["Run them and read the result", "Write a hundred more", "Close the laptop", "Change the theme"], "A mistake in five lines is easy to find."),
        ask("What is the first step for every project?", ["Open its folder", "Open only one file", "Install ten extensions", "Close the terminal"], "Then everything that belongs together is in one place."),
      ] },
    ] },
  ],
};
