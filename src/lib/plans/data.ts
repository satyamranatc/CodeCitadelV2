/** Each line is one 45-minute class: title | what you can do after it | points to cover | what to try. */
export const DATA_ANALYTICS = `
# Getting started
What does an analyst do? | Explain how data turns into a decision. | Question, data, answer and action; What happened and why; Tools of the job; Analyst, scientist and engineer | Write three questions a tea shop's data could answer.
Kinds of data | Look at a table and know what each column is. | Numbers, categories and dates; Rows and columns; Good and bad tables; Where data comes from | Fix a badly made table on paper.
Asking a better question | Turn a vague request into a clear one. | What decision will it change?; Which number answers it?; Compared with what?; Limits of the data | Rewrite five vague questions.

# Excel for analysis
Clean tables in Excel | Prepare a sheet for real work. | Excel tables; Sorting and filtering; Data types; Removing duplicates | Clean a list of 200 customers.
Formulas analysts use | Answer questions with IF and lookups. | IF and IFS; SUMIFS and COUNTIFS; XLOOKUP; Text and date functions | Find sales by city and month with formulas.
Pivot tables | Summarise thousands of rows in a minute. | Rows, columns and values; Grouping dates; Percent of total; Slicers | Answer six questions from one sales file.
Power Query in Excel | Clean once and refresh for ever. | Getting data; Cleaning steps; Combining files; Refresh | Join three monthly files into one.
Revision and project: Excel dashboard | Build a one-page dashboard. | Choosing four numbers; Pivot charts; Layout; Checking the totals | Make a sales dashboard with two slicers.

# Statistics without fear
Average isn't everything | Choose the right middle value. | Mean, median and mode; Range and standard deviation; Outliers; A salary example | Compare two teams with the same average.
Shapes and samples | Say how far a sample can be trusted. | Distributions; Percentiles; Sample and population; Bias | Find the bias in three surveys.
Is it related? | Avoid the most common wrong conclusion. | Correlation; Correlation is not cause; Hidden reasons; Scatter plots | Explain two funny false connections.
Is the difference real? | Read a simple test result. | Chance; Hypothesis in plain words; p-value; A/B tests | Decide which of two web pages did better.

# SQL
First queries | Ask a table for exactly what you want. | Tables and keys; SELECT and WHERE; AND, OR, IN and LIKE; ORDER BY and LIMIT | Write ten queries on a shop database.
Grouping | Count and add by group. | COUNT, SUM and AVG; GROUP BY; HAVING; NULL surprises | Find the five best products by sales.
Joining tables | Answer questions that need two tables. | INNER and LEFT JOIN; Join mistakes that double the total; Three tables; Checking row counts | Find customers who never ordered.
CASE, dates and subqueries | Make your own categories inside a query. | CASE; Grouping by month; Subqueries; WITH | Split customers into new, regular and lost.
Window functions | Rank and compare rows. | ROW_NUMBER and RANK; PARTITION BY; LAG; Running total | Show each month's growth over the last one.
Revision and project: SQL case study | Answer a manager's questions with SQL alone. | Reading the tables; Planning; Testing each step; Writing the finding | Answer eight questions and explain two of them.

# Python for analysis
Python in a notebook | Write the little Python an analyst needs. | Variables and lists; Conditions and loops; Functions; Jupyter or Colab | Write a function that gives a discount.
Pandas basics | Open a file and look inside it. | Series and DataFrame; read_csv; head, info and describe; Choosing rows and columns | Explore a public data file and note five facts.
Cleaning with Pandas | Fix messy data and keep a record. | Missing values; Types and dates; Duplicates; Text clean-up | Clean a file with six planted mistakes.
Grouping and merging | Do in Pandas what you did in SQL. | groupby; agg; merge; pivot_table | Repeat three SQL answers in Pandas.
Charts in Python | Draw a chart that tells the truth. | Bar, line, histogram and scatter; Matplotlib and Seaborn; Titles and labels; Axis tricks to avoid | Make four charts and write one line under each.
Exploring a new data set | Work through unknown data in order. | One column, then two; Odd values; Questions to follow; Notes | Explore a data set in 30 minutes and share three findings.

# Power BI
Loading and shaping data | Bring files into Power BI and clean them. | Desktop tour; Get data; Power Query steps; Merge and append | Load three tables and clean them.
The data model | Connect tables the right way. | Facts and dimensions; Star schema; Relationships; Date table | Build a star schema for the sales files.
DAX measures | Write calculations that follow the filters. | Column or measure; SUM and DIVIDE; CALCULATE; Last year and growth | Write sales, average order and growth.
A report people like using | Design a clear, clickable page. | Choosing visuals; Slicers and drill-down; Colour and space; Phone view | Build a one-page sales report.
Sharing safely | Publish and control who sees what. | Workspaces; Scheduled refresh; Row-level security; Never publishing private data to the web | Add a role and test it.

# From numbers to decisions
Business numbers | Speak the language of a manager. | Revenue, cost and margin; New and returning customers; Churn; Funnel | Work out five numbers for a small shop.
Telling the story | Present a finding in three minutes. | Start with the answer; One chart, one idea; What we should do; Hard questions | Present one finding to the class.
Final project | Take a data set from question to recommendation. | Question; Cleaning; Analysis; Report and advice | Finish the project and put it on GitHub.
Interview practice | Get ready for the usual rounds. | SQL test; Excel test; Case question; Explaining your project | Solve three SQL questions against the clock.
`;

export const DATA_SCIENCE = `
# Getting started
What is data science? | Tell data science, analytics and AI apart. | Real examples; Life of a project; Predict, group and recommend; When not to use it | Match ten problems with the kind of solution.
Tools and notebooks | Run Python in a notebook. | Colab and Jupyter; Cells and text; Installing packages; Keeping work on GitHub | Make a notebook with text, code and a chart.
Python refresher | Write the Python you will need every day. | Lists and dictionaries; Loops and conditions; Functions; List comprehensions | Count the words in a paragraph.

# Working with data
NumPy | Do arithmetic on thousands of numbers at once. | Arrays; Shape and slicing; Doing maths without loops; Broadcasting | Turn marks into percent and grades with arrays.
Pandas: first look | Load data and ask it simple questions. | DataFrame; Choosing rows and columns; Sorting; Describing | Answer eight questions about a film data set.
Pandas: group and merge | Combine and summarise tables. | groupby; merge; pivot_table; Working with dates | Find the best month for each product.
Getting data with SQL | Take exactly the rows you need from a database. | SELECT and WHERE; GROUP BY; JOIN; Reading into Pandas | Load a joined query into a DataFrame.
Cleaning data | Make data ready, honestly. | Missing values; Outliers; Wrong types; Writing down choices | Clean a file and explain three choices.
Seeing data | Find patterns with charts. | Histogram and box plot; Scatter plot; Heatmap; Choosing a chart | Find three patterns in one data set.
Revision and project: explore a data set | Tell the story of unknown data. | Questions first; Cleaning; Charts; Findings | Share a notebook with five findings.

# Maths with a purpose
Vectors and matrices | See a table as numbers a model can use. | A row as a vector; Dot product; Matrix multiplication; Distance | Find the two most similar students by marks.
Slopes and gradient descent | Explain how a model learns. | Slope; Error as a hill; Small steps down; Learning rate | Walk down a curve by hand for five steps.
Probability | Work with chance. | Simple and conditional probability; Bayes with a medical test; Distributions; Normal curve | Work out what a positive test really means.
Testing an idea | Decide if a difference is real. | Sample and population; Confidence interval; Hypothesis test; Common mistakes | Test whether two groups differ.

# Learning from examples
The first model | Train and test a model the right way. | Features and target; Train and test sets; Fit and predict; A baseline | Predict marks from study hours.
Linear regression | Predict a number and read the line. | Line of best fit; Meaning of the weights; MAE and RMSE; When it fails | Predict house prices and explain two weights.
Logistic regression | Predict yes or no. | Probability from a curve; Threshold; Confusion matrix; Precision and recall | Predict who passes, then change the threshold.
Preparing features | Give the model better inputs. | Encoding categories; Scaling; New features; Data leakage | Improve a model with two new features.
Pipelines and cross-validation | Get a score you can trust. | Pipeline; ColumnTransformer; K-fold; Same steps for new data | Rebuild your model as one pipeline.
Decision trees | Read a model like a set of questions. | Splits; Depth; Overfitting; Reading the tree | Draw a tree for a small table by hand.
Random forest and boosting | Use many trees together. | Why a crowd is better; Random forest; Gradient boosting; Important features | Beat your single tree and compare.
Choosing and tuning | Improve a model without fooling yourself. | Right metric for the problem; Grid and random search; Bias and variance; Final test only once | Tune one model and report honestly.
Revision and project: who will leave? | Finish a full prediction project. | Understanding churn; Pipeline; Two models; Advice for the company | Present the result in five minutes.

# Finding patterns and other data
Clustering | Group similar things without answers. | K-means; Choosing K; Scaling first; Naming the groups | Group customers and give each group a name.
Fewer columns and odd ones out | Simplify data and spot strange rows. | PCA in pictures; What is lost; Anomaly detection; Fraud example | Draw a many-column data set in two dimensions.
Time series | Make a simple forecast. | Trend and season; Moving average; Splitting by time; A simple baseline | Forecast next month's sales.
Working with text | Turn words into numbers. | Cleaning text; Bag of words; TF-IDF; Sentiment | Sort reviews into good and bad.

# Deep learning, gently
Neural networks | Explain what a layer does. | Neuron; Layers and activation; Loss and training; When not to use one | Train a tiny network on a small data set.
Images with CNNs | Teach a computer to see simple things. | Pixels; Filters; Training on digits; Using a trained model | Recognise handwritten digits.
Transformers and language models | Know what is inside a chatbot. | Tokens; Attention in simple words; Embeddings; Where it goes wrong | Compare sentences with embeddings.

# Making it useful
From notebook to app | Let someone else use your model. | Saving a model; Streamlit page; API with FastAPI; Checking input | Put a model behind a small web page.
Fairness, privacy and care | Notice harm before it happens. | Biased data; Private data; Explaining a decision; When a person must decide | Find the risk in three real cases.
Capstone project | Build one complete project of your own. | Question and data; Model; App; Read-me file | Publish it on GitHub.
Interview practice | Explain your work clearly. | Theory questions; Python and SQL; A case; Your project | Do a mock interview with a partner.
`;

export const DATA_ENGINEERING = `
# Getting started
What does a data engineer do? | Draw how data moves in a company. | Engineer, analyst and scientist; From app to report; Batch and streaming; Tools map | Draw the data path of a food delivery app.
Linux command line | Work with files without a mouse. | Moving around; Reading and searching; Pipes; Permissions | Find the ten most common words in a file.
Shell scripts and cron | Make a job run by itself. | Variables; Conditions and loops; Exit codes; Scheduling with cron | Back up a folder every night.
Git for teams | Keep and share code safely. | Commit and branch; Pull request; Conflicts; .gitignore and secrets | Fix a conflict with a partner.

# Python for pipelines
Python refresher | Write small, clear functions. | Types and collections; Functions; Modules; Virtual environments | Split one long script into three functions.
Files and formats | Read and write the common formats. | CSV and JSON; Encodings; Parquet in short; Large files bit by bit | Turn nested JSON into a CSV.
Reading from APIs | Collect data from the web politely. | GET and status codes; Pages; Keys kept outside the code; Waiting and trying again | Save weather data for five cities.
Errors, logs and tests | Know what happened at 3 a.m. | try and except; Logging; pytest; Settings outside the code | Add logs and two tests to your script.

# SQL in depth
Joins and grouping again | Answer business questions correctly. | Join types; Doubled rows; GROUP BY and HAVING; Checking totals | Solve eight questions on an orders database.
CTEs and window functions | Write long queries that can be read. | WITH; ROW_NUMBER; Removing duplicates; Running totals | Keep only the newest row for each customer.
Indexes and query plans | Make a slow query fast. | How an index helps; EXPLAIN; When an index hurts; Common slow patterns | Speed up one query and show before and after.
Transactions | Never leave half a change behind. | ACID; COMMIT and ROLLBACK; Locks; Insert or update | Move money between two accounts safely.

# Designing data
Normal forms | Store each fact once. | Repeated data; First to third normal form; Keys; Checks | Split one messy table into four.
Star schema | Design tables for reports. | Facts and dimensions; Grain; Surrogate keys; Date dimension | Design a star schema for a shop.
Data that changes | Remember what was true last year. | Slowly changing dimensions; Type 1 and type 2; Valid from and to; History queries | Keep the history of a customer's city.
NoSQL basics | Know when a table isn't the best shape. | Documents, key-value and graphs; MongoDB in short; Trade-offs; Using both | Model a product as a document and as tables.

# Pipelines
ETL and ELT | Plan a pipeline before coding it. | Extract, transform and load; Raw, clean and final layers; Full and incremental; Drawing the flow | Plan the pipeline for your weather data.
A first pipeline | Take data from an API to a database. | Raw copy; Clean step; Load step; Row counts | Load your weather data into PostgreSQL.
Safe to run again | Run twice without harm. | Idempotent loads; Upsert; Remembering the last load; Loading old days | Run your pipeline three times and prove nothing repeats.
Data quality | Stop bad data at the door. | Missing, repeated and strange values; Checks in code; Rejecting or stopping; Freshness | Add five checks to your pipeline.
Revision and project: daily pipeline | Finish a pipeline that runs every day. | Schedule; Logs; Checks; Read-me file | Show it running for two days.

# Warehouse and big data
Data warehouse and lake | Choose where data should live. | Warehouse, lake and lakehouse; Columnar storage; Partitions; Paying for what you scan | Compare the size and speed of CSV and Parquet.
dbt | Build tables with tested SQL. | Models; ref; Tests; Documentation | Make three models with two tests.
Spark basics | Work on data that is too big for one computer. | Driver and workers; DataFrames; Lazy work; Actions | Count and group a large file in PySpark.
Faster Spark | Find what slows a job. | Partitions; Shuffles; Broadcast join; Cache | Improve one slow join.
Streaming with Kafka | Handle data that never stops. | Topics and partitions; Producers and consumers; Groups; Late and repeated events | Send and read clicks with a local Kafka.

# Running it for real
Airflow basics | Run many steps in the right order. | DAG and tasks; Schedule; Operators; Reading the logs | Turn your pipeline into a DAG.
Airflow in practice | Recover when a step fails. | Retries and alerts; Backfill; Connections and secrets; Small tasks | Break a task on purpose and recover.
Docker | Run the same thing on every computer. | Image and container; Dockerfile; Compose; Volumes | Start PostgreSQL and your pipeline with one command.
Cloud basics | Know the main building blocks. | Object storage; Managed databases; Permissions; Watching the bill | Draw your pipeline with cloud services.
Tests and delivery | Ship a change without fear. | Tests on every push; GitHub Actions; Trying it on a copy first; Going back | Add an automatic test to your repository.
Privacy and governance | Look after people's data. | Personal data; Masking; Who can see what; Where a number came from | Mask names and phones in a data set.

# Getting ready
Capstone | Build one pipeline from source to dashboard. | Plan; Build; Schedule; Document | Present your design and one hard problem.
Interview practice | Talk through design and SQL questions. | SQL rounds; Python tasks; Design a pipeline; Your project | Design a pipeline for a taxi app on the board.
`;
