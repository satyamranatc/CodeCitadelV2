import { ask, scene, type Path, type Stage } from "./types";
const keys = (ids: string): Stage => ({ v: "keys", ids: ids.split(" ") });

export const SHORTCUTS: Path = {
  id: "shortcuts", name: "Master Shortcuts", art: "keyboard", guide: "Tabby", line: "Windows and Mac, without the mouse",
  about: "See every shortcut light up on a real keyboard. First the ones you need every day, then the ones for VS Code. Switch between Windows and Mac whenever you like.",
  levels: [
    { name: "Daily life", goal: "Copy, switch, search and take pictures in any app.", art: "bolt", chapters: [
      { slug: "daily-text", title: "Text and files", hook: "Eight keys that work in nearly every program on earth.", steps: [
        scene("Why bother?", `Your hand goes to the mouse, finds the pointer, opens a menu and comes back. That's about two seconds, and you do it hundreds of times a day.

A *shortcut* is two keys together. You hold the first one, press the second, and let go of both.`, keys("copy"), "Hold the first key. Then press the other."),
        scene("Windows and Mac are twins", `Most shortcuts are the same on both. Only the main key has a different name: *Ctrl* on Windows, *Cmd* on a Mac.

Switch above the keyboard and watch which key moves.`, keys("copy cut paste all"), "Ctrl on Windows is nearly always Cmd on a Mac."),
        scene("The safety net", "You did something wrong? Undo it. You went back too far? Redo it. With these two, you can try anything without fear.", keys("undo redo save")),
        scene("Move through words", "On a Mac, Option works with whole words. On Windows, it is Ctrl. Add Shift, and you also select them.", keys("wordleft delword search print")),
        ask("You deleted a paragraph by mistake. What do you press?", ["Ctrl + Z, or Cmd + Z", "Ctrl + X, or Cmd + X", "Ctrl + P, or Cmd + P", "Alt + F4, or Cmd + Q"], "Undo brings it back."),
      ], test: [
        ask("Which key on a Mac does the work of Ctrl?", ["Cmd", "Fn", "Caps", "Tab"], "Nearly always. Ctrl + C becomes Cmd + C."),
        ask("What's the difference between cut and copy?", ["Cut takes it away from its place", "Copy is only for pictures", "Cut is slower", "There is none"], "Both can be pasted somewhere else."),
        ask("How do you find one word on a long page?", ["Ctrl + F, or Cmd + F", "Ctrl + A, or Cmd + A", "Ctrl + Z, or Cmd + Z", "Ctrl + V, or Cmd + V"], "F stands for find."),
        ask("How do you save a web page as a PDF?", ["Print it, and choose PDF", "Cut it", "Undo it", "Select all"], "Ctrl + P, or Cmd + P. Then choose PDF in place of a printer."),
        ask("What does Ctrl + A, or Cmd + A, do?", ["It selects everything", "It adds a page", "It opens an app", "It makes text bold"], "A stands for all."),
      ] },
      { slug: "daily-windows", title: "Apps, windows and tabs", hook: "Ten windows are open. You need the third one, now.", steps: [
        scene("Jump between apps", "Hold the first key and press Tab again and again. Let go when you are at the app you want.\n\nThese keys would really move your windows. So try them by tapping the picture.", keys("switch desktop open half"), "Two windows side by side beat one window in front of the other."),
        scene("When something is stuck", "An app doesn't answer? Wait ten seconds. Then end it, and only it. No need to switch off the laptop.", keys("stuck quit lock"), "Lock your computer whenever you leave your seat."),
        scene("The browser", "You have 20 tabs, and you closed the wrong one. One shortcut brings it back, and the one before it too.", keys("newtab closetab reopen address reload")),
        ask("You closed a tab by mistake. What brings it back?", ["Ctrl + Shift + T, or Cmd + Shift + T", "Ctrl + T, or Cmd + T", "Ctrl + R, or Cmd + R", "Ctrl + W, or Cmd + W"], "Without Shift, you only get a new, empty tab."),
      ], test: [
        ask("How do you go from one app to another?", ["Alt + Tab, or Cmd + Tab", "Ctrl + C, or Cmd + C", "Shift + Enter", "Ctrl + P, or Cmd + P"], "Keep the first key down while you choose."),
        ask("An app doesn't answer any more. What's the best way?", ["End only this app", "Pull out the battery", "Press all keys", "Buy a new laptop"], "Ctrl + Shift + Esc on Windows, Cmd + Option + Esc on a Mac."),
        ask("You leave your seat in a computer lab. What do you do?", ["Lock the computer", "Close the curtains", "Turn down the sound", "Nothing"], "Win + L on Windows, Cmd + Ctrl + Q on a Mac."),
        ask("What does Ctrl + L, or Cmd + L, do in a browser?", ["It goes to the address bar", "It locks the laptop", "It logs you out", "It makes a list"], "Then type at once. No click is needed."),
        ask("A web page looks broken. What do you try first?", ["Load it again", "Install the browser again", "Change the wallpaper", "Print it"], "Ctrl + R, or Cmd + R."),
      ] },
      { slug: "daily-pictures", title: "Screenshots and small helpers", hook: "Please don't photograph your screen with a phone.", steps: [
        scene("Take a picture of the screen", "A teacher asks: what does the error say? Send a clean picture of only that part.", keys("shot shotall"), "One part of the screen is nearly always better than all of it."),
        scene("Emojis and old copies", "Windows can remember more than your last copy. It asks you once to turn this on. Don't use it for passwords.", keys("emoji clip")),
        scene("Files, without clicking around", "Careful with Enter on a Mac: it doesn't open the file, it renames it. To open it, press Cmd and the down arrow.", keys("rename newfolder bigger")),
        ask("You want to send only the error message. Which keys on Windows?", ["Win + Shift + S", "Win + L", "Alt + F4", "Ctrl + S"], "Then draw a box around it and paste it in the chat."),
      ], test: [
        ask("Which keys take a picture of one part on a Mac?", ["Cmd + Shift + 4", "Cmd + Shift + 3", "Cmd + 4", "Cmd + P"], "With 3 you get the whole screen."),
        ask("What does Win + V show?", ["The things you have copied", "A video", "The volume", "All windows"], "Windows asks you to turn it on the first time."),
        ask("You press Enter on a file in Finder. What happens?", ["You can rename it", "It opens", "It is deleted", "It is copied"], "Cmd + down arrow opens it."),
        ask("Which key renames a file on Windows?", ["F2", "F12", "Esc", "Tab"], "Click the file once, then press it."),
        ask("How do you make a new folder on Windows?", ["Ctrl + Shift + N", "Ctrl + F", "Win + D", "Alt + Tab"], "On a Mac it is Cmd + Shift + N."),
      ] },
    ] },
    { name: "VS Code", goal: "Move through a project and change code with your hands on the keys.", art: "editor", chapters: [
      { slug: "code-move", title: "Find your way", hook: "The code is written. Now get to the right place in it.", steps: [
        scene("Two boxes to rule them all", "One finds *commands*, the other finds *files*. They are nearly the same keys. Only Shift is different.", keys("palette quick"), "With Shift: commands. Without Shift: files."),
        scene("Open and close the parts", "The keys light up together. Notice that the terminal uses Ctrl on a Mac as well.", keys("explorer sidebar terminal extensions settings")),
        scene("Search and jump", "The first one looks in the whole folder. The second one goes to a line, and an error message always tells you the line.", keys("findall goline search")),
        ask("You know the name of a file, but not where it is. What do you press?", ["Ctrl + P, or Cmd + P", "Ctrl + B, or Cmd + B", "Ctrl + /, or Cmd + /", "Ctrl + Z, or Cmd + Z"], "Type a few letters and press Enter."),
      ], test: [
        ask("Which keys open the Command Palette?", ["Ctrl + Shift + P, or Cmd + Shift + P", "Ctrl + P, or Cmd + P", "Ctrl + B, or Cmd + B", "Ctrl + G on both"], "Without Shift you get the list of files."),
        ask("Which keys open the terminal on a Mac?", ["Ctrl + `", "Cmd + T", "Cmd + Q", "Option + Z"], "Here a Mac also uses Ctrl."),
        ask("How do you search in all files of the folder?", ["Ctrl + Shift + F, or Cmd + Shift + F", "Ctrl + F, or Cmd + F", "Ctrl + D, or Cmd + D", "F2"], "Without Shift, it only looks in this file."),
        ask("You need more room for your code. What helps?", ["Hide the side bar with Ctrl + B, or Cmd + B", "Delete some lines", "Close VS Code", "Press F12"], "The same keys bring it back."),
        ask("An error is in line 120. How do you get there?", ["Ctrl + G, then type 120", "Press the down arrow 120 times", "Ctrl + A, or Cmd + A", "Ctrl + Enter"], "The keys are the same on Windows and on a Mac."),
      ] },
      { slug: "code-write", title: "Write faster", hook: "Work with whole lines, not with single letters.", steps: [
        scene("A line is one thing", "Move it, copy it or delete it. You never have to select it first. Your cursor only has to be somewhere in the line.", keys("moveup copyline delline below"), "Alt on Windows is Option on a Mac."),
        scene("Comments and spaces", "Want to switch off a line for a moment? Make it a comment. Press the same keys again, and it's back.", keys("comment indent")),
        scene("Let VS Code tidy up", "It fixes the spaces of the whole file in one go. For Python, you need an extension such as Black Formatter or Ruff.", keys("format wrap suggest")),
        ask("You want the line above the one before it. What do you press?", ["Alt + up, or Option + up", "Ctrl + C, or Cmd + C", "F5", "Ctrl + F, or Cmd + F"], "The line moves with each press."),
      ], test: [
        ask("How do you switch off a line for a moment?", ["Make it a comment with Ctrl + /, or Cmd + /", "Delete it and remember it", "Save the file", "Close the tab"], "Python ignores a comment, and you lose nothing."),
        ask("Which keys delete a whole line?", ["Ctrl + Shift + K, or Cmd + Shift + K", "Ctrl + D, or Cmd + D", "Alt + Z, or Option + Z", "Ctrl + G on both"], "No need to select anything."),
        ask("What does Shift + Alt + F, or Shift + Option + F, do?", ["It makes the code tidy", "It finds a file", "It closes the folder", "It goes to the first line"], "F stands for format."),
        ask("Do you have to select a line to move it?", ["No, the cursor only has to be in it", "Yes, the whole line", "Yes, with the mouse", "Only in Python"], "That's what makes it so fast."),
        ask("A line is too long for the screen. What helps?", ["Alt + Z, or Option + Z", "A smaller keyboard", "Ctrl + S, or Cmd + S", "Esc"], "It only looks folded. The file doesn't change."),
      ] },
      { slug: "code-many", title: "Change many things at once", hook: "The moment when friends ask: how did you do that?", steps: [
        scene("The same word, again and again", "Put the cursor on a word. Each press selects the next place where it stands. Then type once, and all of them change.", keys("next every cursor"), "One at a time with D. All at once with L."),
        scene("Let VS Code understand", "Rename knows your code. It changes the variable, but not the same word in a sentence.", keys("renameall define replace"), "For names in code: rename. For normal text: replace."),
        scene("Fix and run", "A red line? Put the cursor on it and ask for a fix. Then run the program.", keys("fix problems run")),
        ask("You want to rename a variable everywhere. What is safest?", ["F2, rename", "Change each one by hand", "Delete the variable", "Find it in the browser"], "VS Code knows which places really belong to it."),
      ], test: [
        ask("What does Ctrl + D, or Cmd + D, do in VS Code?", ["It selects the next same word", "It deletes a line", "It downloads the file", "It shows the desktop"], "Press it again for the next one."),
        ask("Which key jumps to the place where a function was made?", ["F12", "Tab", "Esc", "Space"], "On most Macs you hold Fn as well."),
        ask("How do you see all errors in one list?", ["Ctrl + Shift + M, or Cmd + Shift + M", "Ctrl + M, or Cmd + M", "F2", "Alt + Tab, or Cmd + Tab"], "The list is called Problems."),
        ask("There's a red line under a word. Which keys offer help?", ["Ctrl + . or Cmd + .", "Ctrl + W, or Cmd + W", "Alt + F4, or Cmd + Q", "Ctrl + B, or Cmd + B"], "It is called a quick fix."),
        ask("Why is rename better than find and replace for a variable?", ["It only changes this variable", "It is louder", "It works without a file", "It changes the theme too"], "Replace also changes the word where it means something else."),
      ] },
    ] },
  ],
};
