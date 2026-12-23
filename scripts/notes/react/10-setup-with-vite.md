# Setting Up
part: Stage 2: First steps in React
> Node, npm and Vite: what each one does, and what all these files in the folder are for.
---
## The workshop before the cupboard
You want to build a cupboard. First you need a table, light, and a place where the tools hang. That's boring. But whoever starts on the floor in the dark builds a crooked cupboard.

This chapter is the table. Twenty minutes, once, and then never again.

## Three names that confuse everybody
| Name | What it is | In everyday life |
|---|---|---|
| **Node.js** | Runs JavaScript outside the browser | The electricity in the workshop |
| **npm** | Fetches packages that others have written | The delivery boy from the hardware shop |
| **Vite** | Shows your app while you build, and packs it at the end | The workbench |

Vite is French for "quick", and is pronounced *veet*.

## Let's go
Install Node from nodejs.org, the version marked **LTS**. Then in the terminal:

```bash
node -v
npm create vite@latest my-app -- --template react
cd my-app
npm install
npm run dev
```

1. Is Node there? A number should come.
2. Make a folder with a finished frame.
3. Go in. *Everybody forgets this one once.*
4. Fetch all the packages that are on the list.
5. Switch on the light. Open the address that appears, usually `http://localhost:5173`.

Now change a text in `src/App.jsx`, and save. The page changes *without reloading*. This is called **hot reload**, and after a week you'll never want to be without it.

You may also know `create-react-app`. It has been retired. If a tutorial begins with it, look for a newer one.

## What is all this?
```text
my-app/
  index.html          the only HTML page. In it, an empty <div id="root">
  package.json        the shopping list: which packages, which commands
  package-lock.json   the exact bill. Leave it alone, but put it into Git
  node_modules/       what the delivery boy brought. Never touch, never into Git
  vite.config.js      settings of the workbench
  public/             files that stay as they are
  src/
    main.jsx          here React is switched on
    App.jsx           here you begin
```

`node_modules` is enormous, and that's fine. If something seems bewitched: delete the folder, `npm install`, and it's as good as new.

## Where does it start?
```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

"Look for the empty box in the HTML, and draw `App` into it." You only see this file once.

**StrictMode** is a strict trainer. While you're developing, it runs your components *twice* to see if they're clean. So if something appears twice in the console: nothing's broken, it's the trainer. In the finished app he's gone.

## The three commands
```bash
npm run dev
npm run build
npm run preview
```

Work, pack for the world, look at what was packed. The result of `build` lies in the folder `dist`, and that's what you put on the internet.

::: class
You don't have to know how an electric meter works to switch on the light. But you should know *where the fuse is*. For you that's: `node_modules` away, `npm install`, `npm run dev` again.
:::

::: mistake
Uploading `node_modules` to GitHub, 40,000 files. It belongs in `.gitignore`. Vite writes that for you, so don't delete that file. Whoever fetches your project runs `npm install` and has everything.
:::

### A "stupid" question: why so much effort? In the videos people write JSX directly in the page!
That works for trying something out. But the browser doesn't understand JSX, somebody has to translate it. Here Vite does it in advance. There, each visitor's phone has to do it, every time.

## Check yourself
::: ask What's in package.json?
Name, commands, and the list of packages the project needs.
:::
::: ask Why does your console.log appear twice in development?
StrictMode deliberately runs components twice to find unclean ones.
:::
::: ask Somebody has downloaded your project from GitHub. What do they type?
`npm install`, then `npm run dev`.
:::
::: ask Interview: what does Vite do?
In development it serves the files directly and swaps what's changed without reloading. For release it bundles and shrinks everything into a few static files.
:::
::: try Set up a project, clear App.jsx, and leave only one sentence with your name in it.
Then break something on purpose, delete a bracket, and read the error calmly. Which line does it name? Making friends with error messages is half of the job.
:::

::: remember
Node is the electricity, npm the delivery boy, Vite the workbench. And if nothing works: throw out `node_modules`, fetch it again.
:::
