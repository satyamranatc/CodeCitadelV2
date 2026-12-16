/**
 * Plain-English learning journeys for students. No jargon, no buzzwords — just the right order
 * to learn each course, what you actually build along the way, and where to open it on CodeCitadel.
 */
export interface RoadmapStep {
  id: string;
  title: string;
  weeks: string;
  summary: string;
  topics: string[];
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
  accent: string;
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
    accent: "#0f766e",
    steps: [
      {
        id: "da-1",
        title: "Think in tables, rows & clean numbers",
        weeks: "2 weeks",
        summary: "Before touching fancy tools, learn how real business data is stored, cleaned, and summarized without errors.",
        topics: ["Rows, columns, and primary keys", "Fixing blank cells, duplicates, and mixed dates", "Averages, medians, percentages, and growth rates"],
        outcome: "Clean a raw sales sheet and verify every total matches.",
        links: [{ label: "SQL Notes", href: "/notes/sql" }, { label: "SQL Practice", href: "/data-lab/sql" }],
      },
      {
        id: "da-2",
        title: "SQL for asking questions from databases",
        weeks: "3–4 weeks",
        summary: "Most company data lives in SQL databases. Learn to filter, group, join tables, and write clear reports.",
        topics: ["SELECT, WHERE, ORDER BY, and LIMIT", "GROUP BY, COUNT, SUM, and AVG", "INNER & LEFT JOIN across multiple tables", "Window functions for rankings and running totals"],
        outcome: "Answer 20 real business questions directly from a database.",
        links: [{ label: "SQL Notes", href: "/notes/sql" }, { label: "SQL Practice", href: "/data-lab/sql" }],
      },
      {
        id: "da-3",
        title: "Python basics for cleaning bigger files",
        weeks: "3 weeks",
        summary: "When files grow too big for Excel, Python and Pandas clean and reshape thousands of rows in seconds.",
        topics: ["Python variables, lists, loops, and functions", "Reading CSVs with Pandas DataFrames", "Grouping, merging, and handling missing values"],
        outcome: "Write a Python script that cleans a monthly report automatically.",
        links: [{ label: "Python Notes", href: "/notes/python" }, { label: "Python Libraries Practice", href: "/data-lab/python" }],
      },
      {
        id: "da-4",
        title: "Power BI & telling a clear story with charts",
        weeks: "3 weeks",
        summary: "Pick the right chart for the right question and build interactive dashboards managers can filter in one click.",
        topics: ["Connecting tables & relationships", "DAX measures for totals and comparisons", "Clean layout, labels, and avoiding misleading charts"],
        outcome: "Build 2 interactive dashboards (Sales & Student Performance).",
        links: [{ label: "Power BI Notes", href: "/notes/power-bi" }, { label: "Project Ideas", href: "/projects" }],
      },
      {
        id: "da-5",
        title: "Portfolio & interview readiness",
        weeks: "2 weeks",
        summary: "Practice explaining your charts in simple English and solving timed SQL + case-study questions.",
        topics: ["Explaining one insight per chart clearly", "Common SQL join and aggregation traps", "Mock interviews & resume review"],
        outcome: "2 finished dashboards + strong SQL problem-solving speed.",
        links: [{ label: "Career Prep", href: "/career" }],
      },
    ],
  },
  {
    id: "ds",
    short: "DS",
    name: "Data Science",
    tagline: "Go beyond charts — use math and Python to predict what happens next.",
    forWho: "Best if you like both coding and numbers, and want to build models that forecast prices, scores, or customer churn.",
    totalTime: "16–20 weeks",
    accent: "#4f46e5",
    steps: [
      {
        id: "ds-1",
        title: "Solid Python & problem-solving habits",
        weeks: "3 weeks",
        summary: "Write clean Python comfortably so you spend your brainpower on data, not fighting syntax errors.",
        topics: ["Functions, lists, dictionaries, and comprehensions", "Reading CSV/JSON files cleanly", "Writing small, testable helper functions"],
        outcome: "Solve the first 3 stages of the Practice workbook.",
        links: [{ label: "Python Notes", href: "/notes/python" }, { label: "Practice Workbook", href: "/problems" }],
      },
      {
        id: "ds-2",
        title: "NumPy, Pandas & visual exploration",
        weeks: "3 weeks",
        summary: "Explore datasets fast, spot outliers before they ruin your model, and visualize how columns relate.",
        topics: ["NumPy arrays and fast vectorized math", "Pandas grouping, merging, and missing-data fixes", "Histograms, boxplots, scatter plots, and correlations"],
        outcome: "Complete a full exploratory report on a real public dataset.",
        links: [{ label: "Python for Data Science", href: "/notes/ai/python-for-data-science" }, { label: "Python Libraries Practice", href: "/data-lab/python" }],
      },
      {
        id: "ds-3",
        title: "Math & statistics intuition",
        weeks: "2 weeks",
        summary: "Understand what mean, spread, probability, and dot products actually mean — no dry textbook proofs needed.",
        topics: ["Mean, median, variance, and standard deviation", "Probability and conditional thinking", "Vectors, matrices, and simple slopes (gradients)"],
        outcome: "Explain why median beats mean on skewed salary data.",
        links: [{ label: "AI & ML Foundations", href: "/notes/ai/introduction-to-ai-ml-and-data-science" }],
      },
      {
        id: "ds-4",
        title: "Feature preparation & Supervised ML",
        weeks: "4–5 weeks",
        summary: "Prepare clean inputs and train models that predict numbers (regression) and categories (classification).",
        topics: ["Scaling numbers and encoding categories safely", "Linear & Logistic Regression, Decision Trees", "Random Forest & XGBoost on real tables"],
        outcome: "Train and compare 3 models on a real prediction problem.",
        links: [{ label: "Feature Engineering", href: "/notes/ai/feature-engineering-and-data-preprocessing" }, { label: "Supervised ML", href: "/notes/ai/supervised-machine-learning" }],
      },
      {
        id: "ds-5",
        title: "Honest evaluation, Unsupervised ML & deployment",
        weeks: "4 weeks",
        summary: "Make sure your model works on unseen data, group unlabeled data with clustering, and share it as a live API.",
        topics: ["Precision, Recall, F1, RMSE, and Cross-Validation", "K-Means clustering & anomaly detection", "Saving pipelines and serving predictions with FastAPI"],
        outcome: "Deploy 1 end-to-end prediction app with clear test metrics.",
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
    accent: "#7c3aed",
    steps: [
      {
        id: "ai-1",
        title: "Python, ML basics & how models learn",
        weeks: "3 weeks",
        summary: "Start with solid Python and supervised learning so neural networks make complete sense instead of feeling like magic.",
        topics: ["Clean Python & JSON handling", "Train/test splits and avoiding overfitting", "Dot products and gradient descent intuition"],
        outcome: "Build a simple classifier from scratch in Python.",
        links: [{ label: "AI Notes", href: "/notes/ai" }, { label: "Python Labs", href: "/labs" }],
      },
      {
        id: "ai-2",
        title: "Neural networks, PyTorch, Vision & NLP",
        weeks: "4 weeks",
        summary: "Learn how layers, activation functions, backpropagation, CNNs, and word embeddings work under the hood.",
        topics: ["Perceptrons, ReLU, Softmax, and Backpropagation", "PyTorch tensors, nn.Module, and training loops", "How images (CNNs) and text (tokens & embeddings) become numbers"],
        outcome: "Train a small PyTorch classifier and understand every line of the loop.",
        links: [{ label: "Deep Learning", href: "/notes/ai/deep-learning-and-neural-networks" }, { label: "PyTorch", href: "/notes/ai/deep-learning-frameworks-pytorch-and-tensorflow" }],
      },
      {
        id: "ai-3",
        title: "How Transformers & LLMs really work",
        weeks: "3 weeks",
        summary: "Follow one sentence through tokenization, embeddings, self-attention, KV cache, and temperature sampling.",
        topics: ["Why Transformers replaced RNNs and LSTMs", "Tokens, embeddings, and Q/K/V Self-Attention", "Prompting clearly with structured JSON outputs"],
        outcome: "Write reliable, testable prompts and compare open vs cloud models.",
        links: [{ label: "GenAI Story Notes", href: "/notes/genai/understanding-generative-ai" }, { label: "Inside LLMs", href: "/notes/genai/understanding-llms" }],
      },
      {
        id: "ai-4",
        title: "Python LLM APIs, Vector DBs & RAG",
        weeks: "4 weeks",
        summary: "Connect LLMs to real PDFs and databases so they answer from your own documents with citations instead of guessing.",
        topics: ["Streaming chat APIs, history, and rate-limit retries", "Chunking PDFs and storing embeddings in ChromaDB / FAISS", "Hybrid search, reranking, and checking faithfulness"],
        outcome: "Build a working PDF Q&A Assistant that cites exact page numbers.",
        links: [{ label: "Python LLM APIs", href: "/notes/genai/building-genai-applications-using-python" }, { label: "RAG Guide", href: "/notes/genai/rag-retrieval-augmented-generation" }],
      },
      {
        id: "ai-5",
        title: "AI Agents, MCP, Fine-tuning & shipping live",
        weeks: "4–5 weeks",
        summary: "Give models safe tools to take actions, learn when LoRA fine-tuning helps, and deploy behind a real backend.",
        topics: ["Tool calling, ReAct loops, LangGraph, and MCP", "LoRA / QLoRA fine-tuning and quantization basics", "FastAPI + React streaming, caching, cost limits, and safety"],
        outcome: "Ship a live tool-using AI app with evaluation tests.",
        links: [{ label: "AI Agents & MCP", href: "/notes/genai/ai-agents-and-agentic-ai" }, { label: "GenAI Projects", href: "/notes/genai/major-practical-projects-and-roadmap" }],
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
    accent: "#b45309",
    steps: [
      {
        id: "wp-1",
        title: "HTML structure & CSS layouts",
        weeks: "3 weeks",
        summary: "Learn how real websites are laid out cleanly for both laptops and phones before touching any framework.",
        topics: ["Semantic HTML tags, forms, and accessible links", "Box model, Flexbox, and CSS Grid", "Responsive design that works on phones"],
        outcome: "Copy 10 real layouts cleanly in Design Practice.",
        links: [{ label: "Design Practice", href: "/design" }, { label: "HTML Notes", href: "/notes/html" }, { label: "CSS Notes", href: "/notes/css" }],
      },
      {
        id: "wp-2",
        title: "JavaScript for interactive pages",
        weeks: "3 weeks",
        summary: "Make buttons, forms, live filters, and API calls work smoothly right inside the browser.",
        topics: ["Variables, functions, arrays, and DOM events", "Fetching JSON data from a backend API", "React basics for reusable UI components"],
        outcome: "Build an interactive quiz or task board in the browser.",
        links: [{ label: "JavaScript Notes", href: "/notes/javascript" }, { label: "React Notes", href: "/notes/react" }],
      },
      {
        id: "wp-3",
        title: "Python fundamentals & clean code",
        weeks: "3 weeks",
        summary: "Master Python's core building blocks, virtual environments, and how packages work.",
        topics: ["Data types, loops, functions, and classes", "Virtual environments (`venv`) and `requirements.txt`", "Handling files, errors, and JSON cleanly"],
        outcome: "Write modular Python scripts and solve logic problems cleanly.",
        links: [{ label: "Python Notes", href: "/notes/python" }, { label: "Practice Workbook", href: "/problems" }],
      },
      {
        id: "wp-4",
        title: "Python backend APIs + SQL database",
        weeks: "4 weeks",
        summary: "Build real REST APIs with FastAPI or Django, store user data in SQL, and protect routes with login.",
        topics: ["Routes, request validation, and status codes (FastAPI / Django)", "Designing SQL tables and queries safely", "User accounts, password hashing, and auth tokens"],
        outcome: "Build a full backend API with login, database storage, and docs.",
        links: [{ label: "SQL Notes", href: "/notes/sql" }, { label: "API Testing Notes", href: "/notes/api-testing" }],
      },
      {
        id: "wp-5",
        title: "Git, Docker & putting your site live",
        weeks: "2–3 weeks",
        summary: "Version your code properly, connect frontend + backend, and deploy a real public URL anyone can visit.",
        topics: ["Daily Git workflow (commits, branches, pull requests)", "Environment variables and keeping secrets safe", "Deploying with Docker / cloud hosting"],
        outcome: "Deploy 1 full-stack Python web app with a live link on your resume.",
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
    accent: "#0369a1",
    steps: [
      {
        id: "jv-1",
        title: "Core Java syntax & control flow",
        weeks: "3 weeks",
        summary: "Get comfortable with strong types, loops, methods, arrays, and strings in Java.",
        topics: ["Primitive types, loops, methods, and arrays", "Strings, StringBuilder, and clean input/output", "Debugging compile vs runtime errors calmly"],
        outcome: "Solve beginner and intermediate coding problems in Java.",
        links: [{ label: "Java Notes", href: "/notes/java" }, { label: "Java Lab", href: "/labs/new?lang=java" }],
      },
      {
        id: "jv-2",
        title: "OOP, Collections & problem solving (DSA)",
        weeks: "4–5 weeks",
        summary: "Structure real programs with classes and interfaces, and practice everyday data structures for coding rounds.",
        topics: ["Classes, inheritance, interfaces, and exceptions", "ArrayList, HashMap, HashSet, and sorting", "Two pointers, sliding window, recursion, and trees"],
        outcome: "Complete the Practice workbook in Java with clean time complexity.",
        links: [{ label: "Practice Workbook", href: "/problems" }],
      },
      {
        id: "jv-3",
        title: "SQL databases & data modeling",
        weeks: "3 weeks",
        summary: "Design clean tables with foreign keys, write joins, and understand how indexes speed up queries.",
        topics: ["Table design, primary & foreign keys", "Joins, subqueries, and transactions", "Indexes and avoiding slow full-table scans"],
        outcome: "Design and query a complete multi-table database.",
        links: [{ label: "SQL Notes", href: "/notes/sql" }],
      },
      {
        id: "jv-4",
        title: "Spring Boot REST APIs & security",
        weeks: "4 weeks",
        summary: "Build clean backend services with controllers, services, repositories, validation, and authentication.",
        topics: ["REST controllers, DTOs, and validation", "Connecting Spring Data JPA to SQL", "Auth, error handling, and unit testing"],
        outcome: "Build and test a complete Spring Boot backend project.",
        links: [{ label: "Spring Boot Notes", href: "/notes/spring-boot" }, { label: "API Testing", href: "/notes/api-testing" }],
      },
      {
        id: "jv-5",
        title: "Git, deployment & placement prep",
        weeks: "2–3 weeks",
        summary: "Ship your backend cleanly, polish your project README, and practice mock interviews.",
        topics: ["Git collaboration & clean commit history", "Docker basics & cloud deployment", "Resume review & technical mock interviews"],
        outcome: "A deployed Java backend project + interview-ready portfolio.",
        links: [{ label: "Git Notes", href: "/notes/git" }, { label: "Career Prep", href: "/career" }],
      },
    ],
  },
];
