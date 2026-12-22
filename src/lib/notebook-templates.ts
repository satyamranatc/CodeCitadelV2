export type NotebookTheme = "classic" | "cream" | "grid" | "sky";

export interface NotebookConfig {
  topics: string[];
  criteria: string[];
  templateId?: string;
  theme?: NotebookTheme;
}

export interface NotebookAiReview {
  marks: number;
  maxMarks: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  criteriaScores: { name: string; score: number; max: number; note: string }[];
  at: Date | string;
}

export interface NotebookTemplate {
  id: string;
  category: string;
  title: string;
  badge: string;
  theme: NotebookTheme;
  points: number;
  instructions: string;
  topics: string[];
  criteria: string[];
}

export const DEFAULT_CRITERIA = [
  "Relevance to the assigned topics",
  "Conceptual understanding",
  "Technical accuracy",
  "Depth of explanation",
  "Completeness of answers",
  "Presentation and structure",
];

export const NOTEBOOK_TEMPLATES: NotebookTemplate[] = [
  {
    id: "genai-web-dev",
    category: "Web Development · AI",
    title: "Use Cases of Generative AI in Web Development",
    badge: "Trending",
    theme: "cream",
    points: 50,
    instructions:
      "Hey Web Developers! Prepare clear, well-structured study notes on how Generative AI is transforming modern Web Development. Cover every topic below in your own words with real examples, headings, and bullet points before the deadline.",
    topics: [
      "How GenAI is used in frontend development",
      "AI-powered chatbots in web applications",
      "Code generation and debugging with AI",
      "Personalization and recommendation systems",
      "Real-world use cases of GenAI in web development",
    ],
    criteria: [...DEFAULT_CRITERIA],
  },
  {
    id: "dbms-roadmap-web-dev",
    category: "Web Development · DBMS",
    title: "DBMS Roadmap for Web Developers",
    badge: "Roadmap",
    theme: "grid",
    points: 100,
    instructions:
      "<p>A web developer should learn DBMS beyond just writing SQL queries. Whether you build apps with Django, React, Next.js, Node.js, or any backend framework, you should understand how databases work internally and how to design them properly before writing APIs.</p><p><strong>Your task:</strong> Prepare a complete, practical study notebook covering all 10 stages below in your own words. Include schema examples, SQL snippets, and practical designs (such as an LMS, Student Management system, or E-Commerce database).</p><p><strong>4-Stage Learning Sequence:</strong></p><ul><li><strong>Foundation:</strong> Database concepts, SQL, keys, constraints, and relationships.</li><li><strong>Database Design:</strong> ER diagrams, normalization (1NF–BCNF), and relational modelling.</li><li><strong>Backend Engineering:</strong> Joins, transactions &amp; ACID, indexing, ORM, and migrations.</li><li><strong>Production Engineering:</strong> Security (SQL injection, RBAC, encryption), query optimization, backups, replication, and scalability.</li></ul><p><strong>Recommended Technologies to Compare:</strong> PostgreSQL (primary relational choice), MySQL (classic SQL apps), and MongoDB (document databases, embedding vs referencing).</p>",
    topics: [
      "1. Database Fundamentals — DBMS vs RDBMS, SQL vs NoSQL, data types, constraints, keys (PK, FK, Candidate, Super, Composite) & Student Management DB design",
      "2. SQL Fundamentals — DDL/DML/DQL/DCL/TCL, filtering, aggregates, GROUP BY/HAVING, CASE WHEN, subqueries & fee/enrollment/attendance queries",
      "3. Database Relationships — 1:1, 1:M, M:M, referential integrity, junction tables, ER diagrams & Students → Courses → Enrollments → Payments design",
      "4. Database Normalization — Redundancy, anomalies, 1NF, 2NF, 3NF, BCNF, functional dependencies, denormalization & splitting a monolithic student table",
      "5. SQL Joins — INNER, LEFT, RIGHT, FULL OUTER, CROSS, SELF JOIN & multi-table joins across students, courses, and payments",
      "6. Database Transactions & ACID — COMMIT, ROLLBACK, SAVEPOINT, ACID properties, isolation levels, Dirty/Non-repeatable/Phantom Reads, deadlocks & fee payment consistency",
      "7. Indexing & Query Optimization — B-Tree basics, clustered vs non-clustered, unique & composite indexes, EXPLAIN ANALYZE & solving the N+1 query problem",
      "8. Advanced SQL — Views, Materialized Views, Stored Procedures, Functions, Triggers, CTEs, Recursive CTEs & Window Functions (ROW_NUMBER, RANK, DENSE_RANK, PARTITION BY)",
      "9. Database Architecture & Backend Integration — Client-server architecture, connection pooling, ORMs (Django ORM/Prisma/SQLAlchemy), migrations, lazy vs eager loading & backups",
      "10. Database Security & Scalability — SQL injection & parameterized queries, RBAC, encryption, replication, read replicas, partitioning, sharding & horizontal vs vertical scaling",
    ],
    criteria: [
      "Coverage of all 10 DBMS stages & practical examples",
      "Database design & schema thinking (keys, ER, normalization)",
      "Technical accuracy in SQL, ACID, and indexing",
      "Backend integration & security awareness (ORM, SQL injection, scaling)",
      "Depth of explanation in your own words",
      "Notebook presentation, clarity, and structure",
    ],
  },
  {
    id: "ai-terminology-web-dev-2026",
    category: "Web Development · AI (2026)",
    title: "Essential AI Terminology for Modern Web Developers (2026)",
    badge: "2026 Guide",
    theme: "sky",
    points: 100,
    instructions:
      "<p>Modern web developers need a clear, practical vocabulary for building AI-powered applications in 2026. Prepare a structured study notebook explaining each of the 13 AI terminology areas below in your own words, with real web-app examples (chatbots, RAG search, tool-calling APIs, MCP integrations, and AI agents).</p><p><strong>Recommended Learning Order:</strong></p><ol><li>AI, ML, DL &amp; GenAI Fundamentals → LLMs, Transformers &amp; Tokens</li><li>Prompt Engineering &amp; Context Engineering → AI APIs, SDKs, Streaming &amp; Structured Outputs</li><li>Embeddings, RAG, Vector Databases &amp; AI Memory</li><li>Function Calling, Tool Integration, MCP &amp; AI Agents / Agentic Workflows</li><li>Guardrails, Security &amp; Hallucinations → Fine-Tuning &amp; Model Customization</li><li>Local Models (Ollama, vLLM), Inference, Deployment, Evaluation &amp; Monitoring</li></ol>",
    topics: [
      "1. AI Foundations — AI, Machine Learning (ML), Deep Learning (DL), Neural Networks & Generative AI (GenAI)",
      "2. AI Models & LLMs — Foundation Models, LLMs, Small Language Models (SLMs), Multimodal & Open-Source vs Closed-Source",
      "3. LLM Fundamentals — Transformer Architecture, Attention & Self-Attention, Encoder/Decoder, Tokens, Context Window, Embeddings, Temperature, Top-K & Top-P",
      "4. Prompt Engineering — Prompts & System Prompts, Zero-Shot & Few-Shot, Structured Outputs (JSON), Chain of Thought (CoT) & Context Engineering",
      "5. AI APIs & Integration — API Keys & Auth, Function Calling, Tool Calling, Streaming Responses, Structured Responses & Multimodal APIs (Text, Image, Audio)",
      "6. AI Memory & Knowledge — Short/Long-Term & Session/Persistent Memory, RAG, Embeddings, Vector Databases, Semantic Search, Chunking & Reranking",
      "7. AI Agents & Automation — AI Agents, Agentic AI, Autonomous Agents, AI Workflows, Tool Use, Planning & Reasoning, Multi-Agent Systems & Orchestration",
      "8. MCP (Model Context Protocol) — MCP Architecture, Client & Server, MCP Tools, Resources, Prompts & External Integrations",
      "9. AI Frameworks & SDKs — OpenAI SDK, Google GenAI SDK, Anthropic SDK, Hugging Face, LangChain, LangGraph, LlamaIndex & CrewAI",
      "10. AI Safety & Reliability — Hallucinations, Grounding & Fact Checking, Guardrails, Prompt Injection, Jailbreaks, Output Validation, Moderation & Human-in-the-Loop",
      "11. Fine-Tuning & Customization — Fine-Tuning, Instruction Tuning, LoRA & QLoRA, PEFT, RLHF & DPO",
      "12. AI Infrastructure & Deployment — Model Inference, GPUs & TPUs, Quantization, Distillation, Ollama, vLLM, ONNX, Docker/Kubernetes, Cloud & Edge AI",
      "13. AI Evaluation & Monitoring — Evals, Accuracy, Precision, Recall, Latency, Token Usage & Cost, Perplexity, Logging & Response Quality",
    ],
    criteria: [
      "Coverage of all 13 AI terminology domains",
      "Clarity and accuracy of definitions in your own words",
      "Practical web-development examples (APIs, RAG, MCP, Agents)",
      "Understanding of AI safety, guardrails, and evaluation metrics",
      "Depth of comparison between related concepts (e.g. RAG vs Fine-Tuning, LLM vs SLM)",
      "Notebook organization, formatting, and readability",
    ],
  },
  {
    id: "python-oop-notes",
    category: "Python",
    title: "Python Core & Object-Oriented Programming Notes",
    badge: "Core",
    theme: "classic",
    points: 40,
    instructions:
      "Write structured notebook notes explaining Python's OOP pillars and memory behavior. Include short hand-typed examples and clearly compare related concepts.",
    topics: [
      "Classes, objects, and the __init__ constructor",
      "Encapsulation (_protected vs __private) and Abstraction",
      "Inheritance, Method Overriding, and MRO",
      "Instance methods vs @classmethod vs @staticmethod",
      "Dunder (magic) methods like __str__ and __repr__",
    ],
    criteria: [...DEFAULT_CRITERIA],
  },
  {
    id: "sql-joins-indexing",
    category: "SQL & Databases",
    title: "SQL Joins, Window Functions & Query Tuning",
    badge: "Data",
    theme: "grid",
    points: 40,
    instructions:
      "Prepare a clean reference notebook on SQL querying and optimization. Explain each concept simply and write short example queries for real business tables like Orders and Customers.",
    topics: [
      "INNER JOIN vs LEFT JOIN vs Self-Join with examples",
      "WHERE vs HAVING and SQL logical execution order",
      "ROW_NUMBER(), RANK(), and DENSE_RANK() differences",
      "CTEs vs Subqueries and when to use each",
      "How B-Tree indexes speed up queries and when they fail",
    ],
    criteria: [...DEFAULT_CRITERIA],
  },
  {
    id: "powerbi-dax-modeling",
    category: "Power BI & Analytics",
    title: "Power BI Data Modeling & DAX Fundamentals",
    badge: "Analytics",
    theme: "sky",
    points: 40,
    instructions:
      "Create a structured analyst notebook explaining how Power BI models data and evaluates DAX measures. Highlight common pitfalls and best practices.",
    topics: [
      "Star Schema vs Flat Table and why Star Schema wins",
      "Import Mode vs DirectQuery vs Composite Mode",
      "Calculated Columns vs Measures (memory & evaluation)",
      "Row Context vs Filter Context and CALCULATE()",
      "Time Intelligence basics (YTD, YoY, Date table rules)",
    ],
    criteria: [...DEFAULT_CRITERIA],
  },
  {
    id: "react-modern-js",
    category: "React & JavaScript",
    title: "Modern JavaScript & React Hooks Deep Dive",
    badge: "Frontend",
    theme: "cream",
    points: 50,
    instructions:
      "Write your own study notebook covering core JavaScript internals and React hooks. Explain *why* each concept matters when building real apps.",
    topics: [
      "Closures, lexical scope, and the Event Loop",
      "Promises, async/await, and error handling",
      "Virtual DOM, Reconciliation, and why key props matter",
      "useState vs useRef and useEffect cleanup patterns",
      "Performance tuning with React.memo, useMemo, and useCallback",
    ],
    criteria: [...DEFAULT_CRITERIA],
  },
  {
    id: "java-collections-concurrency",
    category: "Java",
    title: "Java Collections, Streams & Concurrency Notes",
    badge: "Backend",
    theme: "classic",
    points: 50,
    instructions:
      "Prepare crisp, interview-ready notes on Java's Collections Framework and modern concurrency. Focus on internal workings and when to pick each structure.",
    topics: [
      "String immutability, String Pool, and StringBuilder",
      "Internal working of HashMap and equals/hashCode contract",
      "ArrayList vs LinkedList and HashSet vs TreeSet",
      "Java 8 Streams (map, filter, collect) and Optional",
      "Thread safety: synchronized, volatile, and ExecutorService",
    ],
    criteria: [...DEFAULT_CRITERIA],
  },
  {
    id: "system-design-case-study",
    category: "Architecture",
    title: "REST API & Web System Design Case Study",
    badge: "Case Study",
    theme: "grid",
    points: 50,
    instructions:
      "Pick a real-world app (like a Food Delivery, Classroom LMS, or E-Commerce store) and write a structured design notebook covering its API, database, and scaling decisions.",
    topics: [
      "Problem statement and core user flows",
      "Database entities and relationships",
      "Key REST API endpoints and status codes",
      "Authentication, roles, and security checks",
      "Caching, pagination, and performance bottlenecks",
    ],
    criteria: [...DEFAULT_CRITERIA],
  },
];

const ALLOWED_TAGS = new Set([
  "p", "br", "b", "strong", "i", "em", "u", "s", "strike", "h1", "h2", "h3", "h4",
  "ul", "ol", "li", "blockquote", "code", "pre", "hr", "mark", "div", "span",
]);

/** Strips scripts, event handlers, and unsafe tags from rich-text notebook HTML so it is safe to store and render. */
export function sanitizeNotebookHtml(raw: string): string {
  if (!raw) return "";
  let clean = raw
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*\/?>/gi, "");

  clean = clean.replace(/<\/?([a-z0-9]+)(\s[^>]*)?>/gi, (match, tagName: string) => {
    const tag = tagName.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (match.startsWith("</")) return `</${tag}>`;
    if (tag === "br" || tag === "hr") return `<${tag} />`;
    return `<${tag}>`;
  });
  return clean.trim();
}

/** Converts notebook HTML into clean structured plain text for AI evaluation and word counting. */
export function notebookHtmlToText(html: string): string {
  return html
    .replace(/<\/(p|div|h[1-4]|li|blockquote|pre|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).filter((w) => w !== "•").length : 0;
}
