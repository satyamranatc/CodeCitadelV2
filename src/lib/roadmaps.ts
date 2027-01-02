/**
 * Plain-English learning journeys for students. Every idea is told with something from everyday life first, in words a
 * 15 year old knows. The real name of each topic stays, so students can look it up and say it in an interview.
 */
export type ArtName = "table" | "database" | "snake" | "panda" | "chart" | "trophy" | "dice" | "tree" | "target" | "plant" | "network" | "bubble" | "books" | "robot" | "browser" | "bolt" | "server" | "rocket" | "cup" | "blocks" | "palette" | "chip" | "gear" | "keyboard" | "editor" | "lifter" | "atom" | "horn" | "letterbox";
export interface RoadmapStep {
  id: string;
  title: string;
  weeks: string;
  /** The picture that stands at this stop, drawn in roadmap-art.tsx. */
  art: ArtName;
  /** What this stop is about, told so that a 15 year old gets it. */
  plain: string;
  topics: { name: string; plain: string }[];
  /** Finishes the sentence "By the end you can". */
  outcome: string;
  links: { label: string; href: string }[];
}

export interface RoadmapTrack {
  id: string;
  short: string;
  name: string;
  tagline: string;
  forWho: string;
  totalTime: string;
  steps: RoadmapStep[];
}

export const ROADMAPS: RoadmapTrack[] = [
  {
    id: "da",
    short: "DA",
    name: "Data Analytics",
    tagline: "Turn messy spreadsheets and tables into clear answers and dashboards.",
    forWho: "Great if you enjoy spotting patterns in numbers, asking why sales went up or down, and presenting clean charts.",
    totalTime: "12–16 weeks",
    steps: [
      {
        id: "da-1",
        art: "table",
        title: "Make friends with tables",
        weeks: "2 weeks",
        plain: "Think of your class attendance register. Every row is one student, every column is one fact about them. Companies keep everything this way, and your first job is to make sure the register has no mistakes.",
        topics: [
          { name: "Rows, columns, and primary keys", plain: "A row is one thing, like one order. A column is one fact about it, like the price. A primary key is its roll number: no two rows share one." },
          { name: "Fixing blank cells, duplicates, and mixed dates", plain: "The same city typed as Indore, indore and INDOR looks like three cities to a computer. You learn to find such mess and tidy it." },
          { name: "Averages, medians, percentages, and growth rates", plain: "Two quick numbers can describe a thousand rows. You learn which number to use, and when an average can fool you." },
        ],
        outcome: "clean up a messy sales sheet and show that every total is right.",
        links: [{ label: "SQL Notes", href: "/notes/sql" }, { label: "SQL Practice", href: "/data-lab/sql" }],
      },
      {
        id: "da-2",
        art: "database",
        title: "Ask a database questions with SQL",
        weeks: "3–4 weeks",
        plain: "A database is a huge library and SQL is how you ask the librarian. You don't search the shelves yourself. You say exactly what you want, and it comes back in a second.",
        topics: [
          { name: "SELECT, WHERE, ORDER BY, and LIMIT", plain: "Pick the columns you want, keep only the rows that matter, put them in order, and show the first few." },
          { name: "GROUP BY, COUNT, SUM, and AVG", plain: "Put similar things in piles, then count or add up each pile. This is how you find sales for every city." },
          { name: "INNER & LEFT JOIN across multiple tables", plain: "Names are in one table and orders in another. A join matches them by an id, like matching a roll number to a name." },
          { name: "Window functions for rankings and running totals", plain: "Give every row a rank, or keep a total that grows row by row, like the run count on a cricket scoreboard." },
        ],
        outcome: "answer 20 real business questions straight from a database.",
        links: [{ label: "SQL Notes", href: "/notes/sql" }, { label: "SQL Practice", href: "/data-lab/sql" }],
      },
      {
        id: "da-3",
        art: "panda",
        title: "Let Python do the boring cleaning",
        weeks: "3 weeks",
        plain: "Imagine cleaning 50,000 rows by hand. Now imagine writing the steps once and letting the computer do it every month. That is what Python does for you here.",
        topics: [
          { name: "Python variables, lists, loops, and functions", plain: "A variable is a labelled box, a list is a row of boxes, a loop repeats a job, and a function is a recipe you can use again." },
          { name: "Reading CSVs with Pandas DataFrames", plain: "A CSV is a plain file with a table inside. Pandas opens it as a table you can give orders to." },
          { name: "Grouping, merging, and handling missing values", plain: "Make groups, put two tables together, and decide what to do about empty cells." },
        ],
        outcome: "write a Python program that cleans a monthly report by itself.",
        links: [{ label: "NumPy, Pandas and Matplotlib Notes", href: "/notes/pandas" }, { label: "Python Libraries Practice", href: "/data-lab/python" }],
      },
      {
        id: "da-4",
        art: "chart",
        title: "Tell a story with charts",
        weeks: "3 weeks",
        plain: "Nobody reads a thousand numbers, but everyone understands a good picture. You learn to turn a table into a picture that answers one question.",
        topics: [
          { name: "Connecting tables & relationships", plain: "Tell Power BI how your tables are linked, so choosing a city in one changes the numbers in all of them." },
          { name: "DAX measures for totals and comparisons", plain: "DAX is like the formulas of a spreadsheet. You write one for this month's sales, or for this year against last year." },
          { name: "Clean layout, labels, and avoiding misleading charts", plain: "A chart can tell the truth and still mislead, for example when its scale doesn't start at zero. You learn to be clear and fair." },
        ],
        outcome: "build two dashboards people can click around: one for sales, one for student marks.",
        links: [{ label: "Power BI DAX Notes", href: "/notes/power-bi-dax" }, { label: "Power BI Notes", href: "/notes/power-bi" }, { label: "Project Ideas", href: "/projects" }],
      },
      {
        id: "da-5",
        art: "trophy",
        title: "Show the world what you can do",
        weeks: "2 weeks",
        plain: "You have the skills. Now you learn to show them, the way a player who practises alone still has to play in front of people.",
        topics: [
          { name: "Explaining one insight per chart clearly", plain: "Say what the chart shows, why it happened and what to do next, in three short sentences." },
          { name: "Common SQL join and aggregation traps", plain: "Some questions are set to trick you, like a join that counts the same order twice. You learn to spot them." },
          { name: "Mock interviews & resume review", plain: "Practise the interview before the real one, and make a resume a stranger understands in ten seconds." },
        ],
        outcome: "explain both your dashboards calmly and solve SQL questions against the clock.",
        links: [{ label: "Career Prep", href: "/career" }],
      },
    ],
  },
  {
    id: "ds",
    short: "DS",
    name: "Data Science",
    tagline: "Go beyond charts — use math and Python to predict what happens next.",
    forWho: "Best if you like both coding and numbers, and want to build models that guess tomorrow's prices, a student's score, or who might stop buying.",
    totalTime: "16–20 weeks",
    steps: [
      {
        id: "ds-1",
        art: "snake",
        title: "Get comfortable in Python",
        weeks: "3 weeks",
        plain: "Before you can write a story, you need to be comfortable with the language. Here you practise Python until you stop thinking about commas and brackets, and start thinking about the problem.",
        topics: [
          { name: "Functions, lists, dictionaries, and comprehensions", plain: "Lists keep things in order. Dictionaries find things by name, like the contacts on your phone. Functions save you from writing a thing twice." },
          { name: "Reading CSV/JSON files cleanly", plain: "Most data arrives as a file. You learn to open it, read it and not panic when something inside is broken." },
          { name: "Writing small, testable helper functions", plain: "Build small pieces that each do one job. When something breaks, you know exactly which piece to look at." },
        ],
        outcome: "solve the first three stages of the Practice workbook.",
        links: [{ label: "Python Notes", href: "/notes/python" }, { label: "Practice Workbook", href: "/problems" }],
      },
      {
        id: "ds-2",
        art: "panda",
        title: "Play detective with data",
        weeks: "3 weeks",
        plain: "Before a doctor treats you, they look at you and ask questions. You do the same with data: look first, find what is strange, and only then decide anything.",
        topics: [
          { name: "NumPy arrays and fast vectorized math", plain: "NumPy does the same sum on a million numbers at once, instead of one at a time." },
          { name: "Pandas grouping, merging, and missing-data fixes", plain: "Group, combine and repair tables with a few words of code." },
          { name: "Histograms, boxplots, scatter plots, and correlations", plain: "Different pictures show different things: how numbers are spread, which one is strange, and whether two things rise together." },
        ],
        outcome: "take a real public dataset and write a report on what you found in it.",
        links: [{ label: "NumPy, Pandas and Matplotlib Notes", href: "/notes/pandas" }, { label: "Python Libraries Practice", href: "/data-lab/python" }],
      },
      {
        id: "ds-3",
        art: "dice",
        title: "The maths behind a good guess",
        weeks: "2 weeks",
        plain: "Will it rain? Will we win? Maths can't see the future, but it can say how likely something is. You learn the few ideas that everything after this stands on.",
        topics: [
          { name: "Mean, median, variance, and standard deviation", plain: "The middle of your numbers, and how far they are spread out. Two classes can have the same average and be very different." },
          { name: "Probability and conditional thinking", plain: "How likely is it? And how does the answer change when you learn something new, like seeing dark clouds?" },
          { name: "Vectors, matrices, and simple slopes (gradients)", plain: "A vector is a list of numbers and a matrix is a table of them. A slope tells you which way is downhill, and that is how a computer learns." },
        ],
        outcome: "explain why the middle salary tells you more than the average when one person earns crores.",
        links: [{ label: "The Little Maths You Need", href: "/notes/ai/the-maths-you-need" }],
      },
      {
        id: "ds-4",
        art: "tree",
        title: "Teach a computer with examples",
        weeks: "4–5 weeks",
        plain: "You learnt to tell a cat from a dog by seeing many of both. Nobody gave you rules. Here you teach a computer the same way, with examples.",
        topics: [
          { name: "Scaling numbers and encoding categories safely", plain: "Computers only know numbers, so you turn words like red and blue into numbers, and bring big and small numbers to a similar size." },
          { name: "Linear & Logistic Regression, Decision Trees", plain: "One draws a line through the dots, one gives a yes or no, and one asks question after question like a guessing game." },
          { name: "Random Forest & XGBoost on real tables", plain: "Ask one tree and it may be wrong. Ask hundreds of trees and combine their answers, and you are wrong far less often." },
        ],
        outcome: "train three models on the same problem and say which one is best, and why.",
        links: [{ label: "Feature Engineering", href: "/notes/ai/feature-engineering-and-data-preprocessing" }, { label: "Linear Regression", href: "/notes/ai/linear-regression" }, { label: "Decision Trees", href: "/notes/ai/decision-trees" }, { label: "Boosting", href: "/notes/ai/gradient-boosting" }],
      },
      {
        id: "ds-5",
        art: "target",
        title: "Test it honestly, then share it",
        weeks: "4 weeks",
        plain: "If you see the exam paper the night before, your marks prove nothing. A model is the same, so you always test it on questions it has never seen.",
        topics: [
          { name: "Precision, Recall, F1, RMSE, and Cross-Validation", plain: "Different ways to give a model marks. Sometimes missing a sick person is far worse than a false alarm, and the marks should show that." },
          { name: "K-Means clustering & anomaly detection", plain: "Let the computer make groups by itself, and point out the odd one that fits nowhere." },
          { name: "Saving pipelines and serving predictions with FastAPI", plain: "Save the trained model and give it an address on the internet, so an app can ask it questions." },
        ],
        outcome: "put one prediction app online and show how often it is right.",
        links: [{ label: "Model Evaluation", href: "/notes/ai/model-evaluation-and-hyperparameter-tuning" }, { label: "MLOps & Deployment", href: "/notes/ai/mlops-and-model-deployment" }],
      },
    ],
  },
  {
    id: "ai",
    short: "AI & GenAI",
    name: "AI & Generative AI",
    tagline: "Understand how neural networks and LLMs actually work, then build useful AI apps.",
    forWho: "Ideal after Python and basic ML — for students who want to build chatbots, PDF assistants, and tool-using AI agents.",
    totalTime: "16–20 weeks",
    steps: [
      {
        id: "ai-1",
        art: "plant",
        title: "How a machine learns anything",
        weeks: "3 weeks",
        plain: "A computer learns like you learnt to ride a cycle. It tries, sees how wrong it was, changes a little, and tries again. You will build a small one yourself.",
        topics: [
          { name: "Clean Python & JSON handling", plain: "Comfortable Python, and JSON, which is simply a neat way to pack information and send it." },
          { name: "Train/test splits and avoiding overfitting", plain: "Keep some questions hidden for the test. A student who only memorises does well at home and badly in the exam, and so does a model." },
          { name: "Dot products and gradient descent intuition", plain: "Picture walking down a hill in fog: feel which way goes down, take a small step, repeat. That is how a model gets better." },
        ],
        outcome: "build a small program that learns to sort things into groups, from scratch.",
        links: [{ label: "AI Notes", href: "/notes/ai" }, { label: "Python Labs", href: "/labs" }],
      },
      {
        id: "ai-2",
        art: "network",
        title: "Build a tiny brain",
        weeks: "4 weeks",
        plain: "Picture a team passing notes. The first person sees lines, the next sees shapes, and the last says it is a cat. A neural network is that team, in layers.",
        topics: [
          { name: "Perceptrons, ReLU, Softmax, and Backpropagation", plain: "Each tiny part adds up its inputs and decides how loudly to speak. When the answer is wrong, the blame travels back and everyone adjusts a little." },
          { name: "PyTorch tensors, nn.Module, and training loops", plain: "PyTorch is a toolbox for building these networks. The training loop is guess, check, fix, repeat." },
          { name: "How images (CNNs) and text (tokens & embeddings) become numbers", plain: "A photo is a grid of numbers. A word becomes a list of numbers too, and words with similar meanings get similar numbers." },
        ],
        outcome: "train a small neural network and explain every line of the code that trains it.",
        links: [{ label: "Deep Learning", href: "/notes/ai/deep-learning-and-neural-networks" }, { label: "PyTorch", href: "/notes/ai/deep-learning-frameworks-pytorch-and-tensorflow" }],
      },
      {
        id: "ai-3",
        art: "bubble",
        title: "What a chatbot does when it answers",
        weeks: "3 weeks",
        plain: "Your phone's keyboard guesses your next word. A chatbot does the same, only it has read an enormous amount. You follow one sentence through it and see every step.",
        topics: [
          { name: "Why Transformers replaced RNNs and LSTMs", plain: "The old ones read one word at a time and forgot the start of a long sentence. A Transformer can look at all the words together." },
          { name: "Tokens, embeddings, and Q/K/V Self-Attention", plain: "Text is cut into small pieces, each piece becomes numbers, and then the pieces ask each other: which of you matters to me?" },
          { name: "Prompting clearly with structured JSON outputs", plain: "Ask clearly and say what shape the answer should have, so your program can use it without guessing." },
        ],
        outcome: "write instructions an AI follows every time, and compare a few different models.",
        links: [{ label: "GenAI Story Notes", href: "/notes/genai/understanding-generative-ai" }, { label: "Inside LLMs", href: "/notes/genai/understanding-llms" }],
      },
      {
        id: "ai-4",
        art: "books",
        title: "Let AI answer from your own notes",
        weeks: "4 weeks",
        plain: "A chatbot answering from memory can make things up. So give it an open-book exam: first find the right page, then let it answer from that page.",
        topics: [
          { name: "Streaming chat APIs, history, and rate-limit retries", plain: "Talk to an AI from your own code, show the answer as it is being written, and wait politely when it is busy." },
          { name: "Chunking PDFs and storing embeddings in ChromaDB / FAISS", plain: "Cut a long PDF into small parts and store them by meaning, so you can find the part about refunds even if it never uses that word." },
          { name: "Hybrid search, reranking, and checking faithfulness", plain: "Search by words and by meaning, put the best results first, and check that the answer really came from the page." },
        ],
        outcome: "build an assistant that answers from a PDF and tells you the page.",
        links: [{ label: "Python LLM APIs", href: "/notes/genai/building-genai-applications-using-python" }, { label: "RAG Guide", href: "/notes/genai/rag-retrieval-augmented-generation" }],
      },
      {
        id: "ai-5",
        art: "robot",
        title: "Give your AI hands, and rules",
        weeks: "4–5 weeks",
        plain: "So far your AI can only talk. Now you give it hands: a calculator, a search box, a calendar. You also decide what it must never touch.",
        topics: [
          { name: "Tool calling, ReAct loops, LangGraph, and MCP", plain: "The AI thinks, picks a tool, looks at the result and thinks again. MCP is a common plug, so any tool can fit any AI." },
          { name: "LoRA / QLoRA fine-tuning and quantization basics", plain: "Give a ready model some extra lessons in your subject, and make it smaller so it runs on a normal computer." },
          { name: "FastAPI + React streaming, caching, cost limits, and safety", plain: "Put it online so that it is quick, doesn't surprise you with a bill, and refuses to do harmful things." },
        ],
        outcome: "put an AI app online that uses tools, with tests that show it behaves.",
        links: [{ label: "AI Agents & MCP", href: "/notes/genai/ai-agents-and-agentic-ai" }, { label: "GenAI Projects", href: "/notes/genai/major-practical-projects-and-roadmap" }],
      },
    ],
  },
  {
    id: "de",
    short: "DE",
    name: "Data Engineering",
    tagline: "Build the machines that bring clean data to everyone else.",
    forWho: "Great if you like building things that run by themselves, and enjoy both Python and SQL.",
    totalTime: "20–26 weeks",
    steps: [
      {
        id: "de-1",
        art: "database",
        title: "Speak SQL like a second language",
        weeks: "4–5 weeks",
        plain: "A data engineer spends half the day talking to databases. You start with the shelves themselves, tables and keys, and then learn to ask for anything that is on them.",
        topics: [
          { name: "Tables, types, and keys", plain: "Every table has a job, and an id joins it to the others, like one roll number used on every register in a school." },
          { name: "Joins, grouping, and subqueries", plain: "Bring two tables together, make piles, add them up, and use one answer inside the next question." },
          { name: "Window functions and indexes", plain: "Rank rows and keep running totals. An index is like the one at the back of a book: it finds the page without reading them all." },
        ],
        outcome: "design a small database and answer hard questions from it quickly.",
        links: [{ label: "SQL Practice", href: "/data-lab/sql" }, { label: "SQL Notes", href: "/notes/sql" }],
      },
      {
        id: "de-2",
        art: "snake",
        title: "Python that moves data",
        weeks: "4–5 weeks",
        plain: "Think of a kitchen where vegetables arrive muddy. Somebody washes, cuts and boxes them before the cook starts. That somebody is your Python program.",
        topics: [
          { name: "Files, errors, and functions", plain: "Read a file, cope when it is broken, and keep each job in its own small recipe." },
          { name: "NumPy and Pandas", plain: "Pick, clean and join thousands of rows with a few lines instead of a few days." },
          { name: "Reading data from an API", plain: "Ask another company's computer for data, politely and page by page, and save what comes back." },
        ],
        outcome: "turn three messy files into one clean table with a single command.",
        links: [{ label: "Python Libraries", href: "/data-lab/python" }, { label: "NumPy and Pandas Notes", href: "/notes/pandas" }],
      },
      {
        id: "de-3",
        art: "gear",
        title: "Work on a computer with no screen",
        weeks: "3 weeks",
        plain: "Real data lives on servers far away. You learn to walk around them with commands, keep your code safe in Git, and pack a program so it runs the same everywhere.",
        topics: [
          { name: "Linux commands and shell scripts", plain: "Typed instructions instead of clicks. Save them in a file and the computer can repeat them for you." },
          { name: "Git and pull requests", plain: "Every version of your work is kept, and a teammate looks at a change before it goes in." },
          { name: "Docker", plain: "A lunch box for a program: everything it needs is inside, so it works on any computer." },
        ],
        outcome: "run your cleaning program inside a container on a real server.",
        links: [{ label: "Git Course", href: "/course/git" }, { label: "DevOps Notes", href: "/notes/devops/linux-on-a-server" }],
      },
      {
        id: "de-4",
        art: "bolt",
        title: "When one computer is not enough: PySpark",
        weeks: "4–5 weeks",
        plain: "Counting one box of coins is easy alone. For a truck full, you call forty friends, give each a bag, and add up their answers. Spark does this with computers.",
        topics: [
          { name: "Spark DataFrames", plain: "They look like Pandas tables, but the rows are spread over many computers." },
          { name: "Transformations, actions, and lazy work", plain: "Spark writes down your plan first and starts only when you ask for the answer, so it can choose the shortest way." },
          { name: "Partitions and shuffles", plain: "How the bags are shared out. Moving coins between friends is the slow part, so you learn to do it less." },
        ],
        outcome: "summarise a file too big to open on your own laptop.",
        links: [{ label: "PySpark Notes", href: "/notes/pyspark" }, { label: "Advanced SQL", href: "/notes/sql/ctes-and-window-functions" }],
      },
      {
        id: "de-5",
        art: "rocket",
        title: "Pipelines that run while you sleep",
        weeks: "4–5 weeks",
        plain: "A good pipeline is like the morning milk. It arrives every day, nobody thinks about it, and someone is told at once when it doesn't.",
        topics: [
          { name: "Extract, transform, and load", plain: "Fetch the data, clean it, and put it where people can use it. Nearly every pipeline is these three steps." },
          { name: "Scheduling with Airflow", plain: "A timetable for programs: what runs first, what waits, and what to try again." },
          { name: "Data checks and alerts", plain: "Count the rows and look for blanks before anyone trusts a number, and send a message when something looks wrong." },
        ],
        outcome: "show a pipeline that updates a dashboard every morning by itself.",
        links: [{ label: "Automation Notes", href: "/notes/devops/ci-cd" }, { label: "Career", href: "/career" }],
      },
    ],
  },
  {
    id: "web-py",
    short: "Web + Python",
    name: "Web Dev with Python",
    tagline: "Design clean pages in HTML & CSS, then power them with Python backends and real databases.",
    forWho: "Perfect if you want to build complete websites, student portals, and APIs from scratch and put them live on the internet.",
    totalTime: "14–18 weeks",
    steps: [
      {
        id: "wp-1",
        art: "browser",
        title: "Build and paint your first pages",
        weeks: "3 weeks",
        plain: "Building a page is like building a house. HTML is the walls and the rooms. CSS is the paint, the space and where the furniture goes.",
        topics: [
          { name: "Semantic HTML tags, forms, and accessible links", plain: "Use the right tag for the right job: a heading for a heading, a button for a button. Then everyone can use your page, even someone who can't see it." },
          { name: "Box model, Flexbox, and CSS Grid", plain: "Everything on a page is a box. You learn to put boxes side by side, in the middle, or in a grid." },
          { name: "Responsive design that works on phones", plain: "One page, every screen. The boxes move around so that nothing is cut off on a phone." },
        ],
        outcome: "copy 10 real page designs in Design Practice so closely that they match.",
        links: [{ label: "Design Practice", href: "/design" }, { label: "HTML Notes", href: "/notes/html" }, { label: "CSS Notes", href: "/notes/css" }],
      },
      {
        id: "wp-2",
        art: "bolt",
        title: "Bring the page to life",
        weeks: "3 weeks",
        plain: "The house is ready, but nothing happens when you press a switch. JavaScript is the wiring. It makes the page listen and answer.",
        topics: [
          { name: "Variables, functions, arrays, and DOM events", plain: "Keep things in variables and lists, and say: when this button is pressed, do that." },
          { name: "Fetching JSON data from a backend API", plain: "Your page asks another computer for information and shows it when the answer arrives, like ordering food at a counter." },
          { name: "React basics for reusable UI components", plain: "Make a piece once, like a card or a button, and use it everywhere, like LEGO." },
        ],
        outcome: "build a quiz or a to-do board that works right in the browser.",
        links: [{ label: "JavaScript Practice", href: "/javascript" }, { label: "React Practice", href: "/react" }, { label: "JavaScript Notes", href: "/notes/javascript" }, { label: "React Notes", href: "/notes/react" }],
      },
      {
        id: "wp-3",
        art: "snake",
        title: "Think in Python",
        weeks: "3 weeks",
        plain: "Python reads almost like English, so it's a friendly language to think in. Soon it will run the part of your website that nobody sees.",
        topics: [
          { name: "Data types, loops, functions, and classes", plain: "Numbers and text, repeating a job, saving a recipe, and making your own kinds of things." },
          { name: "Virtual environments (`venv`) and `requirements.txt`", plain: "Give every project its own box of tools, so that fixing one project never breaks another." },
          { name: "Handling files, errors, and JSON cleanly", plain: "Read and save files, and plan for what could go wrong so your program doesn't just stop." },
        ],
        outcome: "write tidy Python programs and solve logic puzzles with them.",
        links: [{ label: "Python Notes", href: "/notes/python" }, { label: "Practice Workbook", href: "/problems" }],
      },
      {
        id: "wp-4",
        art: "server",
        title: "Build the part nobody sees",
        weeks: "4 weeks",
        plain: "In a restaurant you see the table, not the kitchen. The backend is the kitchen: it takes the order, checks it, cooks, and keeps the records.",
        topics: [
          { name: "Routes, request validation, and status codes (FastAPI / Django)", plain: "Each address on your server does one job. It checks what came in and replies with a number, like 200 for fine and 404 for not found." },
          { name: "Designing SQL tables and queries safely", plain: "Plan your tables well, and never let someone's typed text run as a command." },
          { name: "User accounts, password hashing, and auth tokens", plain: "Let people sign in. You never store their real password, only a scrambled form that can't be turned back." },
        ],
        outcome: "build a backend where people can sign in and their data is kept safely.",
        links: [{ label: "SQL Notes", href: "/notes/sql" }, { label: "API Testing Notes", href: "/notes/api-testing" }],
      },
      {
        id: "wp-5",
        art: "rocket",
        title: "Put it online for everyone",
        weeks: "2–3 weeks",
        plain: "A website on your laptop is a song nobody has heard. Here you put it on the internet and send the link to your friends.",
        topics: [
          { name: "Daily Git workflow (commits, branches, pull requests)", plain: "Git is like save points in a game. Try something new, and if it goes wrong, go back." },
          { name: "Environment variables and keeping secrets safe", plain: "Passwords and keys stay out of your code, the way you don't write your PIN on your card." },
          { name: "Deploying with Docker / cloud hosting", plain: "Docker packs your app with everything it needs, so it runs the same on your laptop and on the internet." },
        ],
        outcome: "send anyone a link to a full website that you made.",
        links: [{ label: "Git Notes", href: "/notes/git" }, { label: "DevOps Notes", href: "/notes/devops" }],
      },
    ],
  },
  {
    id: "java-swe",
    short: "Java & Backend",
    name: "Java & Core Software",
    tagline: "Build strong object-oriented programming skills, DSA logic, and Spring Boot backend services.",
    forWho: "Great for college placements, backend engineering roles, and students targeting product or enterprise companies.",
    totalTime: "16–20 weeks",
    steps: [
      {
        id: "jv-1",
        art: "cup",
        title: "Your first Java programs",
        weeks: "3 weeks",
        plain: "Java is a strict teacher. It makes you say exactly what you mean, and points out many mistakes before your program even runs. Strict now, thankful later.",
        topics: [
          { name: "Primitive types, loops, methods, and arrays", plain: "Say what kind of thing each box holds, repeat work with loops, and keep many values in one row." },
          { name: "Strings, StringBuilder, and clean input/output", plain: "Text in Java never changes once it is made, so you learn the quick way to build long text, and how to ask for input and print a result." },
          { name: "Debugging compile vs runtime errors calmly", plain: "Some mistakes are caught before the program starts, and some only while it runs. You learn to read the message calmly." },
        ],
        outcome: "solve beginner and middle-level problems in Java without help.",
        links: [{ label: "Java Notes", href: "/notes/java" }, { label: "Java Lab", href: "/labs/new?lang=java" }],
      },
      {
        id: "jv-2",
        art: "blocks",
        title: "Build big things from small pieces",
        weeks: "4–5 weeks",
        plain: "A class is a cookie cutter and objects are the cookies. Once you can make your own cutters, you can build big programs out of small, neat pieces.",
        topics: [
          { name: "Classes, inheritance, interfaces, and exceptions", plain: "Make your own types, let one build on another, and agree on what each piece promises to do." },
          { name: "ArrayList, HashMap, HashSet, and sorting", plain: "A list keeps order, a map finds things by name, and a set never keeps the same thing twice. Choosing well makes your program fast." },
          { name: "Two pointers, sliding window, recursion, and trees", plain: "Clever ways to solve puzzles without checking everything, like opening a dictionary near the right letter instead of at page one." },
        ],
        outcome: "finish the Practice workbook in Java, with answers that also run fast.",
        links: [{ label: "Java Advanced Notes", href: "/notes/java-advanced" }, { label: "Practice Workbook", href: "/problems" }],
      },
      {
        id: "jv-3",
        art: "database",
        title: "Teach your program to remember",
        weeks: "3 weeks",
        plain: "Programs forget everything when they close. A database remembers. You learn to store things neatly, so that nothing is lost and nothing is written twice.",
        topics: [
          { name: "Table design, primary & foreign keys", plain: "Give every row its own number, and use that number to point to it from another table." },
          { name: "Joins, subqueries, and transactions", plain: "Bring tables together, ask a question inside a question, and make several changes succeed together or not at all, like a bank transfer." },
          { name: "Indexes and avoiding slow full-table scans", plain: "An index is like the one at the back of a textbook: go straight to the page instead of reading them all." },
        ],
        outcome: "design a database with several linked tables and get any answer out of it.",
        links: [{ label: "SQL Notes", href: "/notes/sql" }],
      },
      {
        id: "jv-4",
        art: "server",
        title: "Build the engine behind an app",
        weeks: "4 weeks",
        plain: "When you tap Pay in an app, something far away checks it and replies. Here you build that something, with a tool that many big companies use.",
        topics: [
          { name: "REST controllers, DTOs, and validation", plain: "One part takes the request, checks it is sensible and sends it on. Each part has one job, like people at different counters in a bank." },
          { name: "Connecting Spring Data JPA to SQL", plain: "Work with your tables as ordinary Java objects, and let the tool write much of the SQL." },
          { name: "Auth, error handling, and unit testing", plain: "Check who is asking, fail politely, and write small tests that tell you when something breaks." },
        ],
        outcome: "build and test a complete backend with Spring Boot.",
        links: [{ label: "Spring Boot Notes", href: "/notes/spring-boot" }, { label: "API Testing", href: "/notes/api-testing" }],
      },
      {
        id: "jv-5",
        art: "trophy",
        title: "Go live and get hired",
        weeks: "2–3 weeks",
        plain: "You have built something real. Now put it where people can see it, and practise talking about it until you sound like yourself.",
        topics: [
          { name: "Git collaboration & clean commit history", plain: "Work on the same project with others without wiping out each other's work." },
          { name: "Docker basics & cloud deployment", plain: "Pack your app in a box that runs anywhere, and put that box on a computer that is always on." },
          { name: "Resume review & technical mock interviews", plain: "Make your resume clear, and answer practice questions aloud until the nerves settle." },
        ],
        outcome: "show a Java project that is online, and talk about it with confidence.",
        links: [{ label: "Git Notes", href: "/notes/git" }, { label: "Career Prep", href: "/career" }],
      },
    ],
  },
];
