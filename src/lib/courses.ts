import { SUBJECTS } from "./notes";
import { CLASS_MINUTES, PLANS } from "./plans";

/** One public page for each course. Titles and descriptions are written by hand, because each page answers a different search. */
export interface Course {
  slug: string; name: string; updated: string; title: string; description: string; h1: string; intro: string[]; after: string[]; faq: [string, string][];
  next: string[]; practice?: string; notes?: string;
  /** Either a day-by-day plan or the subject's roadmap. */
  plan?: string; subject?: string;
}
const UPDATED = "2026-12-13";
const count = (key: string) => PLANS.find((p) => p.key === key)!.days.length;

export const COURSES: Course[] = [
  { slug: "python", name: "Python", updated: UPDATED, plan: "python", practice: "python", notes: "python",
    title: `Python Course Syllabus: ${count("python")} Classes, Day by Day`,
    description: `The full day-wise Python syllabus taught at The Prime Step, Indore: ${count("python")} classes of ${CLASS_MINUTES} minutes, from your first print() to a project of your own. No experience needed.`,
    h1: "Python course syllabus, day by day",
    intro: ["This is the syllabus behind our Python classes, one class at a time. It starts with what a program is and ends with a project you built yourself.", "It's written for someone who has never coded. If you already know variables and loops, start from functions."],
    after: ["Write a program from a blank file, without copying", "Read an error message and find the line that caused it", "Work with lists, dictionaries, files and classes", "Choose a next step: web, data or automation"],
    faq: [["How long does it take to learn Python?", `This syllabus has ${count("python")} classes. At five classes a week that is about ${Math.ceil(count("python") / 5)} weeks, with a little practice after each one.`], ["Do I need maths to learn Python?", "Only school arithmetic. Data science needs more maths later, but programming itself doesn't."], ["Is Python a good first language?", "Yes. It reads close to English, so you spend your effort on thinking and not on punctuation."]], next: ["ai", "web-development", "java"] },
  { slug: "java", name: "Java", updated: UPDATED, plan: "java", practice: "java", notes: "java",
    title: `Core Java Syllabus for Beginners: ${count("java")} Classes`,
    description: `A complete core Java syllabus in ${count("java")} classes: basics, arrays, strings, OOP, exceptions, collections, files and databases. See what each class covers before you join.`,
    h1: "Core Java syllabus for beginners",
    intro: ["Java asks for more typing than Python, and gives you something back: it makes you say exactly what you mean. That habit helps in every language you learn later.", "Objects and classes come only after you're comfortable with loops, arrays and methods. Many courses rush this step, and it is where most students get lost."],
    after: ["Write and run Java programs in a proper editor", "Explain objects, inheritance and interfaces in your own words", "Pick the right collection for a job", "Connect a Java program to a database"],
    faq: [["What is the difference between Core Java and Advanced Java?", "Core Java is the language: syntax, objects, collections, files. Advanced Java usually means building web applications on top of it. This syllabus is Core Java."], ["Should I learn C before Java?", "You don't have to. C teaches you how memory works, which is useful, but Java can be your first language."], ["What comes after Core Java?", "Spring Boot for websites and APIs, or Android. Practise DSA beside either one if you're preparing for placements."]], next: ["spring-boot", "cpp", "python"] },
  { slug: "web-development", name: "Web development", updated: UPDATED, plan: "web", practice: "javascript",
    title: `Web Development Syllabus: HTML, CSS, JavaScript`,
    description: `One path from an empty file to a live website: ${count("html")} classes of HTML, ${count("css")} of CSS and ${count("javascript")} of JavaScript, in the right order, with a project at the end of each stage.`,
    h1: "Web development syllabus: HTML, CSS and JavaScript",
    intro: [`This is three courses in one line: structure, then looks, then behaviour. Together they make ${count("web")} classes.`, "Take this one if your goal is to build websites. If you only need one of the three, each also has its own page."],
    after: ["Build a website with several pages and put it online", "Make it work on a phone, a tablet and a laptop", "Add menus, forms and live data with JavaScript", "Start React without feeling lost"],
    faq: [["How long does it take to become a web developer?", `These ${count("web")} classes take about ${Math.ceil(count("web") / 5 / 4.3)} months at five a week. For a job you'll also need React or a similar tool, a database and a few projects of your own.`], ["Do I need a powerful laptop?", "No. Any laptop that runs a modern browser and VS Code is enough."], ["Is this a full stack course?", "This part is the frontend. A backend, such as Node.js or Spring Boot, is the other half."]], next: ["react", "javascript", "spring-boot"] },
  { slug: "html", name: "HTML", updated: UPDATED, plan: "html", notes: "html",
    title: `HTML Syllabus: Learn HTML in ${count("html")} Classes`,
    description: `Learn HTML from zero in ${count("html")} short classes: tags, links, images, tables, forms and semantic pages. Finish with a three-page website that is really online.`,
    h1: `Learn HTML in ${count("html")} classes`,
    intro: ["HTML is the skeleton of every page on the internet. You can make something real with it in your first hour.", "It isn't a programming language, and that's good news. Nothing here needs logic, only care."],
    after: ["Build a page with headings, pictures, links and tables", "Make a form that people can fill in on a phone", "Use semantic tags that Google and screen readers understand", "Publish a three-page website"],
    faq: [["Can I learn HTML in a week?", "You can learn the common tags in a week. Writing clean, accessible pages without looking things up takes a few more."], ["Should I learn HTML before CSS?", "Yes, but only just before. Spend a few weeks on HTML, then start CSS while it's fresh."]], next: ["css", "web-development"] },
  { slug: "css", name: "CSS", updated: UPDATED, plan: "css", notes: "css",
    title: `CSS Syllabus: Flexbox, Grid, Responsive Design`,
    description: `${count("css")} classes that take you from changing a colour to building a responsive page: box model, flexbox, grid, media queries and animation. Each has something to try.`,
    h1: "CSS syllabus, from colours to responsive layouts",
    intro: ["Most people say CSS is confusing because nobody taught them the box model properly. So this course spends six classes on boxes and space before any layout.", "After that, flexbox and grid are just two ways to arrange boxes."],
    after: ["Predict how big a box will be before you open the browser", "Choose between flexbox and grid with a reason", "Make one page that fits every screen size", "Add movement that helps and doesn't distract"],
    faq: [["Should I learn CSS or go straight to Tailwind?", "CSS first. Tailwind is a shorter way to write CSS, so without the basics you'd be guessing class names."], ["Flexbox or grid: which one first?", "Flexbox. It handles one row or one column, which covers most of what you build at the start."]], next: ["javascript", "web-development", "html"] },
  { slug: "javascript", name: "JavaScript", updated: UPDATED, plan: "javascript", practice: "javascript", notes: "javascript",
    title: `JavaScript Course Syllabus: ${count("javascript")} Classes to React`,
    description: `A ${count("javascript")}-class JavaScript syllabus for beginners: variables, functions, arrays, the DOM, events, fetch and modules. It ends where React begins.`,
    h1: "JavaScript course syllabus for beginners",
    intro: ["HTML and CSS make a page you can look at. JavaScript makes a page that answers back.", "We change real pages from the middle of the course onwards, so you see your code do something and don't just read it in a console."],
    after: ["Change a page when someone clicks, types or scrolls", "Use map, filter and find without looking them up", "Get live data from the internet and show it", "Split a bigger program into tidy files"],
    faq: [["Can I learn JavaScript without HTML and CSS?", "You can learn the language alone, but the interesting half is changing web pages. Learn basic HTML and CSS first."], ["When should I start React?", "When array methods, objects and fetch feel ordinary. That is the end of this syllabus."]], next: ["react", "web-development"] },
  { slug: "react", name: "React", updated: UPDATED, subject: "react", practice: "javascript", notes: "react",
    title: "React Roadmap: 20 Modules, Basics to Interview",
    description: "Learn React in the right order: 20 modules covering JSX, components, props, state, hooks, routing, data fetching, global state, performance and TypeScript.",
    h1: "React roadmap, from JSX to interview questions",
    intro: ["React has many tools around it, and beginners often meet all of them in the same week. This roadmap puts them in order, so each module only needs the ones before it.", "The first eight modules are the heart of React. If they are solid, everything after them is easier than it looks."],
    after: ["Break a design into components", "Know which state belongs where", "Fetch, show and update data from an API", "Explain what React does when state changes"],
    faq: [["How much JavaScript do I need for React?", "Functions, arrays, objects, spread, modules and async code. Our JavaScript practice page is a fair test."], ["Are class components still worth learning?", "Learn to read them, because older projects have them. Write function components."], ["Do I need Redux?", "Not at first. Local state and context cover small apps. Learn a global store once you've felt the problem it solves."]], next: ["javascript", "spring-boot"] },
  { slug: "spring-boot", name: "Spring Boot", updated: UPDATED, subject: "spring-boot", practice: "java", notes: "spring-boot",
    title: "Spring Boot Roadmap: REST APIs to Microservices",
    description: "Spring Boot in 15 modules: dependency injection, REST APIs, JPA, validation, Spring Security, JWT, testing, Docker and microservices. For Core Java learners.",
    h1: "Spring Boot roadmap for Java developers",
    intro: ["Spring Boot does a great deal for you behind annotations. This roadmap opens that box first, so you know what @Autowired is really doing.", "You need Core Java before you begin: objects, interfaces, collections and exceptions."],
    after: ["Build a REST API with a real database behind it", "Protect it with Spring Security and JWT", "Write tests that catch mistakes before your users do", "Package it with Docker and deploy it"],
    faq: [["Is Spring Boot different from Spring?", "Spring Boot sits on top of Spring. It picks sensible settings and starts a server for you, so you write less setup."], ["Do I need to learn microservices as a beginner?", "Not first. Build one good application. Splitting it is a later decision, and often not needed."]], next: ["java", "react"] },
  { slug: "ai", name: "AI and machine learning", updated: UPDATED, subject: "ai", practice: "python", notes: "ai",
    title: "AI and Machine Learning Roadmap for Beginners",
    description: "A 16-module AI roadmap in the right order: Python, data cleaning, machine learning, deep learning, transformers, RAG and putting a model online.",
    h1: "AI and machine learning roadmap",
    intro: ["It's tempting to start with chatbots. This roadmap starts with data, because a model can only be as good as what you feed it.", "The early modules are ordinary Python and statistics. Generative AI arrives at module 11, and by then you can see how it works."],
    after: ["Clean and explore a real set of data", "Train a model and judge it honestly", "Explain transformers and embeddings simply", "Build a question-answering app over your own documents with RAG"],
    faq: [["Can I learn AI without knowing Python?", "You'd get stuck quickly. Learn Python up to functions, lists and dictionaries, then begin."], ["How much maths does machine learning need?", "Averages, probability, and the idea of slope are enough to begin. Learn more when a topic asks for it."], ["What is RAG?", "Retrieval-augmented generation. The app first finds the right passages in your documents, then gives them to the language model to answer from."]], next: ["python"] },
  { slug: "c", name: "C programming", updated: UPDATED, subject: "c", practice: "dsa", notes: "c",
    title: "C Programming Syllabus: Pointers, Memory, Files",
    description: "A C programming syllabus in 14 modules for college students: control flow, arrays, pointers, dynamic memory, structures, files and data structures.",
    h1: "C programming syllabus for college students",
    intro: ["C shows you the machine. You ask for memory, use it, and give it back yourself. Nothing is hidden, including your mistakes.", "Pointers have a module of their own here, because that is the week when most students decide they are bad at programming. They aren't. It was rushed."],
    after: ["Draw what memory looks like while your program runs", "Use pointers and arrays together with confidence", "Ask for memory with malloc and give it back with free", "Build a linked list, a stack and a queue by hand"],
    faq: [["Is C still worth learning?", "Yes, if you want to know how computers work, or you're heading to embedded systems or operating systems. It's also in most college syllabuses."], ["Why are pointers hard?", "Because a pointer is a value about another value. Drawing boxes and arrows helps more than any definition."]], next: ["cpp", "java"] },
  { slug: "cpp", name: "C++", updated: UPDATED, subject: "cpp", practice: "dsa", notes: "cpp",
    title: "C++ Syllabus: OOP, STL and Modern C++",
    description: "13 modules of C++ after C: references, classes, inheritance, templates, the STL, smart pointers and C++11 to C++20. A good base for DSA and competitive programming.",
    h1: "C++ syllabus, from classes to the STL",
    intro: ["C++ keeps the speed of C and adds tools for larger programs. This syllabus assumes you've seen basic C, and begins with what changes.", "If contests or DSA are your reason for being here, the STL modules are the ones to know by heart."],
    after: ["Design classes that look after their own memory", "Use vectors, maps, sets and algorithms from the STL", "Replace raw new and delete with smart pointers", "Read modern C++ without being surprised"],
    faq: [["Should I learn C before C++?", "It helps and it isn't required. If you know functions, arrays and pointers from any course, you can begin here."], ["Is C++ better than Java for DSA?", "Both are fine. C++ code is shorter and runs faster. Java gives clearer errors. Use the one you know."]], next: ["c", "java"] },
];
export const courseFor = (slug: string) => COURSES.find((c) => c.slug === slug);

export interface Part { title: string; lessons: { title: string; about: string; points: string[] }[] }
/** A course's contents in one shape, whichever way it is kept. */
export function partsOf(c: Course): Part[] {
  if (c.subject) return [{ title: "", lessons: SUBJECTS.find((s) => s.slug === c.subject)!.chapters.map((m) => ({ title: m.title, about: m.about, points: m.covers })) }];
  const parts: Part[] = [];
  for (const d of PLANS.find((p) => p.key === c.plan)!.days) {
    if (parts.at(-1)?.title !== d.part) parts.push({ title: d.part, lessons: [] });
    parts.at(-1)!.lessons.push({ title: d.title, about: d.goal, points: d.points });
  }
  return parts;
}
export const sizeOf = (c: Course) => { const n = partsOf(c).reduce((t, p) => t + p.lessons.length, 0); return c.plan ? `${n} classes` : `${n} modules`; };
