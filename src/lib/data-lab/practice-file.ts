import made from "./practice-file.json";

/**
 * The practice file for a student's own MySQL: five tables that have nothing to do with each other, for everything one table can teach,
 * from SELECT to LIMIT and OFFSET. This file says what the tables and questions are. `npm run practice:sql` makes the rows,
 * writes the .sql file and counts what each answer gives (`practice-file.json`).
 */
export const PRACTICE_FILE = "/practice/codecitadel-sql-practice.sql", PRACTICE_DB = "citadel_practice";
export type Topic = "SELECT" | "DISTINCT" | "WHERE" | "AND, OR" | "IN" | "BETWEEN" | "LIKE" | "IS NULL" | "ORDER BY" | "LIMIT" | "OFFSET";
export interface PracticeQuestion { topic: Topic; ask: string; sql: string; /** One line about the trap in it. */ tip?: string }
export interface PracticeSet { table: string; title: string; about: string; columns: [name: string, type: string, note: string][]; questions: PracticeQuestion[] }

export const PRACTICE_SETS: PracticeSet[] = [
  {
    table: "employees", title: "A software company", about: "Everybody who works there, with their job, city, salary and boss.",
    columns: [
      ["emp_id", "INT PRIMARY KEY", "A number for each person"], ["first_name", "VARCHAR(30) NOT NULL", ""], ["last_name", "VARCHAR(30) NOT NULL", ""], ["email", "VARCHAR(80) NOT NULL", ""], ["gender", "VARCHAR(10) NOT NULL", ""],
      ["department", "VARCHAR(30) NOT NULL", ""], ["job_title", "VARCHAR(40) NOT NULL", ""], ["city", "VARCHAR(30) NOT NULL", ""], ["salary", "INT NOT NULL", "Rupees a month"], ["bonus", "INT NULL", "Empty when there was none"],
      ["hired_on", "DATE NOT NULL", ""], ["manager_id", "INT NULL", "The emp_id of the boss. Empty for the director"], ["works_from", "VARCHAR(10) NOT NULL", "Office, Home or Both"],
    ],
    questions: [
      { topic: "SELECT", ask: "Show the first name, last name and city of everybody.", sql: "SELECT first_name, last_name, city\nFROM employees;" },
      { topic: "DISTINCT", ask: "Which departments are there? Each one only once.", sql: "SELECT DISTINCT department\nFROM employees;" },
      { topic: "WHERE", ask: "Show everybody in the Sales department.", sql: "SELECT *\nFROM employees\nWHERE department = 'Sales';" },
      { topic: "AND, OR", ask: "Who works in Engineering and earns more than 90000?", sql: "SELECT first_name, last_name, salary\nFROM employees\nWHERE department = 'Engineering' AND salary > 90000;" },
      { topic: "IN", ask: "Show everybody who lives in Indore, Bhopal or Ujjain.", sql: "SELECT first_name, last_name, city\nFROM employees\nWHERE city IN ('Indore', 'Bhopal', 'Ujjain');" },
      { topic: "BETWEEN", ask: "Who was hired in 2024?", sql: "SELECT first_name, last_name, hired_on\nFROM employees\nWHERE hired_on BETWEEN '2024-01-01' AND '2024-12-31';", tip: "BETWEEN counts both ends." },
      { topic: "LIKE", ask: "Whose first name begins with A?", sql: "SELECT first_name, last_name\nFROM employees\nWHERE first_name LIKE 'A%';", tip: "% stands for any number of letters, also none." },
      { topic: "LIKE", ask: "Whose first name has exactly four letters?", sql: "SELECT first_name, last_name\nFROM employees\nWHERE first_name LIKE '____';", tip: "Each _ is exactly one letter." },
      { topic: "IS NULL", ask: "Who didn't get a bonus?", sql: "SELECT first_name, last_name, bonus\nFROM employees\nWHERE bonus IS NULL;", tip: "= NULL never finds anything. Always write IS NULL." },
      { topic: "OFFSET", ask: "A page shows 10 people, sorted by emp_id. Show page 3.", sql: "SELECT *\nFROM employees\nORDER BY emp_id\nLIMIT 10 OFFSET 20;", tip: "Skip the pages before it: (3 - 1) x 10 = 20." },
    ],
  },
  {
    table: "products", title: "An online shop", about: "What the shop sells, with prices, discounts, stock, stars and offer codes.",
    columns: [
      ["product_id", "INT PRIMARY KEY", ""], ["sku", "VARCHAR(20) NOT NULL", "The code on the box, such as ELE_1004-BLK"], ["product_name", "VARCHAR(80) NOT NULL", ""], ["brand", "VARCHAR(30) NOT NULL", ""], ["category", "VARCHAR(30) NOT NULL", ""], ["colour", "VARCHAR(20) NOT NULL", ""],
      ["price", "DECIMAL(10,2) NOT NULL", "Rupees"], ["discount_percent", "INT NOT NULL", "0 when there is none"], ["stock", "INT NOT NULL", "How many are left"], ["rating", "DECIMAL(2,1) NULL", "1 to 5 stars. Empty when nobody rated it"], ["reviews", "INT NOT NULL", ""], ["offer_code", "VARCHAR(20) NULL", "Such as SAVE_10 or FEST20%"], ["added_on", "DATE NOT NULL", ""],
    ],
    questions: [
      { topic: "SELECT", ask: "Show each product's name, its price, and the price after the discount as sale_price.", sql: "SELECT product_name, price, price - price * discount_percent / 100 AS sale_price\nFROM products;", tip: "AS gives a column a new name in the answer." },
      { topic: "DISTINCT", ask: "Which brands are there in Electronics? Each one only once.", sql: "SELECT DISTINCT brand\nFROM products\nWHERE category = 'Electronics';" },
      { topic: "WHERE", ask: "Which products are sold out?", sql: "SELECT product_name, stock\nFROM products\nWHERE stock = 0;" },
      { topic: "AND, OR", ask: "Show everything in Kitchen or Home that costs less than 1000.", sql: "SELECT product_name, category, price\nFROM products\nWHERE (category = 'Kitchen' OR category = 'Home') AND price < 1000;", tip: "Without the brackets, AND goes first and expensive Kitchen things slip in." },
      { topic: "BETWEEN", ask: "Which products cost from 500 to 1000 rupees?", sql: "SELECT product_name, price\nFROM products\nWHERE price BETWEEN 500 AND 1000;" },
      { topic: "LIKE", ask: "Which product names have the word Steel in them?", sql: "SELECT product_name\nFROM products\nWHERE product_name LIKE '%Steel%';" },
      { topic: "LIKE", ask: "Which offer codes have a real percent sign in them, like FEST20%?", sql: "SELECT product_name, offer_code\nFROM products\nWHERE offer_code LIKE '%\\%%';", tip: "\\% means a real percent sign, not the wildcard." },
      { topic: "IS NULL", ask: "Which products has nobody rated yet?", sql: "SELECT product_name, reviews\nFROM products\nWHERE rating IS NULL;" },
      { topic: "ORDER BY", ask: "Sort all products by category from A to Z, and inside each category the most expensive first.", sql: "SELECT category, product_name, price\nFROM products\nORDER BY category, price DESC, product_id;", tip: "DESC belongs only to the column right before it." },
      { topic: "LIMIT", ask: "Which 5 products are the cheapest?", sql: "SELECT product_name, price\nFROM products\nORDER BY price, product_id\nLIMIT 5;" },
    ],
  },
  {
    table: "movies", title: "A movie app", about: "Made-up films in six languages, with stars, votes, cost and income.",
    columns: [
      ["movie_id", "INT PRIMARY KEY", ""], ["title", "VARCHAR(80) NOT NULL", ""], ["director", "VARCHAR(60) NOT NULL", ""], ["language", "VARCHAR(20) NOT NULL", ""], ["genre", "VARCHAR(20) NOT NULL", ""], ["release_year", "INT NOT NULL", ""], ["minutes", "INT NOT NULL", "How long it is"],
      ["rating", "DECIMAL(3,1) NULL", "1 to 10. Empty when there are too few votes"], ["votes", "INT NOT NULL", ""], ["budget_crore", "DECIMAL(6,1) NOT NULL", "What it cost"], ["earned_crore", "DECIMAL(6,1) NULL", "Empty when it never ran in cinemas"], ["age_group", "VARCHAR(10) NOT NULL", "U, UA 7+, UA 13+, UA 16+ or A"], ["added_on", "DATE NOT NULL", "When the app got it"],
    ],
    questions: [
      { topic: "DISTINCT", ask: "Which pairs of language and genre are there? Each pair only once.", sql: "SELECT DISTINCT language, genre\nFROM movies;", tip: "DISTINCT looks at the whole row, not only at the first column." },
      { topic: "WHERE", ask: "Which films earned more than they cost?", sql: "SELECT title, budget_crore, earned_crore\nFROM movies\nWHERE earned_crore > budget_crore;", tip: "You can compare two columns. Films without an income are left out by themselves." },
      { topic: "AND, OR", ask: "Show the comedies in Hindi or Tamil.", sql: "SELECT title, language, genre\nFROM movies\nWHERE genre = 'Comedy' AND (language = 'Hindi' OR language = 'Tamil');" },
      { topic: "IN", ask: "Show all films that are not Action, Thriller or Horror.", sql: "SELECT title, genre\nFROM movies\nWHERE genre NOT IN ('Action', 'Thriller', 'Horror');" },
      { topic: "LIKE", ask: "Which titles begin with the word The?", sql: "SELECT title\nFROM movies\nWHERE title LIKE 'The %';", tip: "The space matters. Without it, a title like Theatre would come along too." },
      { topic: "LIKE", ask: "In which titles is the second letter an a?", sql: "SELECT title\nFROM movies\nWHERE title LIKE '_a%';" },
      { topic: "LIKE", ask: "Which titles are only one word?", sql: "SELECT title\nFROM movies\nWHERE title NOT LIKE '% %';" },
      { topic: "ORDER BY", ask: "Show title and profit (earned minus cost) of the films that ran in cinemas, the largest profit first.", sql: "SELECT title, earned_crore - budget_crore AS profit\nFROM movies\nWHERE earned_crore IS NOT NULL\nORDER BY profit DESC, movie_id;", tip: "ORDER BY may use the new name. WHERE may not." },
      { topic: "LIMIT", ask: "Which 10 films have the best rating? If two are equal, the one with more votes comes first.", sql: "SELECT title, rating, votes\nFROM movies\nORDER BY rating DESC, votes DESC\nLIMIT 10;" },
      { topic: "OFFSET", ask: "Which film is the third longest? Only that one.", sql: "SELECT title, minutes\nFROM movies\nORDER BY minutes DESC, movie_id\nLIMIT 1 OFFSET 2;", tip: "Skip two, take one. Interviewers love this question." },
    ],
  },
  {
    table: "hospital_visits", title: "A hospital", about: "Who came, why, which doctor saw them, and whether the bill is paid.",
    columns: [
      ["visit_id", "INT PRIMARY KEY", ""], ["patient_name", "VARCHAR(60) NOT NULL", ""], ["age", "INT NOT NULL", "Years"], ["gender", "VARCHAR(10) NOT NULL", ""], ["blood_group", "VARCHAR(3) NOT NULL", ""], ["city", "VARCHAR(30) NOT NULL", ""], ["doctor", "VARCHAR(60) NOT NULL", ""], ["department", "VARCHAR(30) NOT NULL", ""], ["complaint", "VARCHAR(80) NOT NULL", ""],
      ["room", "VARCHAR(10) NOT NULL", "G for general, P for private, ICU"], ["admitted_on", "DATE NOT NULL", ""], ["discharged_on", "DATE NULL", "Empty while they are still there"], ["bill", "DECIMAL(10,2) NOT NULL", "Rupees"], ["paid_by", "VARCHAR(20) NULL", "Empty when it isn't paid yet"],
    ],
    questions: [
      { topic: "WHERE", ask: "Which patients didn't come from Indore?", sql: "SELECT patient_name, city\nFROM hospital_visits\nWHERE city <> 'Indore';", tip: "<> and != mean the same." },
      { topic: "AND, OR", ask: "Show all children under 12 and everybody over 65.", sql: "SELECT patient_name, age\nFROM hospital_visits\nWHERE age < 12 OR age > 65;", tip: "We say \"and\", but SQL needs OR. Nobody is under 12 and over 65." },
      { topic: "IN", ask: "Who has blood group O+ or O-?", sql: "SELECT patient_name, blood_group\nFROM hospital_visits\nWHERE blood_group IN ('O+', 'O-');" },
      { topic: "BETWEEN", ask: "Whose bill was not between 5000 and 50000?", sql: "SELECT patient_name, bill\nFROM hospital_visits\nWHERE bill NOT BETWEEN 5000 AND 50000;" },
      { topic: "LIKE", ask: "Which complaints have the word pain in them?", sql: "SELECT patient_name, complaint\nFROM hospital_visits\nWHERE complaint LIKE '%pain%';", tip: "MySQL doesn't mind capitals here: Pain is found too." },
      { topic: "LIKE", ask: "Which patients have a negative blood group, one that ends with a minus?", sql: "SELECT patient_name, blood_group\nFROM hospital_visits\nWHERE blood_group LIKE '%-';" },
      { topic: "IS NULL", ask: "Who is still in the hospital?", sql: "SELECT patient_name, room, admitted_on\nFROM hospital_visits\nWHERE discharged_on IS NULL;" },
      { topic: "IS NULL", ask: "Who has gone home, but hasn't paid?", sql: "SELECT patient_name, discharged_on, bill\nFROM hospital_visits\nWHERE discharged_on IS NOT NULL AND paid_by IS NULL;" },
      { topic: "ORDER BY", ask: "Show everybody in the ICU, the oldest patient first.", sql: "SELECT patient_name, age, room\nFROM hospital_visits\nWHERE room LIKE 'ICU%'\nORDER BY age DESC, visit_id;", tip: "WHERE always stands before ORDER BY." },
      { topic: "LIMIT", ask: "Which 3 bills in Cardiology are the highest?", sql: "SELECT patient_name, bill\nFROM hospital_visits\nWHERE department = 'Cardiology'\nORDER BY bill DESC\nLIMIT 3;" },
    ],
  },
  {
    table: "train_tickets", title: "A railway booking desk", about: "Tickets for twelve made-up trains, with date, time, seat, fare and status.",
    columns: [
      ["ticket_id", "INT PRIMARY KEY", ""], ["pnr", "CHAR(10) NOT NULL", "Ten digits, kept as text"], ["passenger", "VARCHAR(60) NOT NULL", ""], ["age", "INT NOT NULL", "Years"], ["train_no", "INT NOT NULL", ""], ["train_name", "VARCHAR(50) NOT NULL", ""], ["from_city", "VARCHAR(30) NOT NULL", ""], ["to_city", "VARCHAR(30) NOT NULL", ""],
      ["travel_date", "DATE NOT NULL", ""], ["departs_at", "TIME NOT NULL", ""], ["travel_class", "VARCHAR(5) NOT NULL", "SL, 3A, 2A, 1A or CC"], ["seat", "VARCHAR(10) NULL", "Coach and seat. Empty without a seat"], ["fare", "INT NOT NULL", "Rupees"], ["status", "VARCHAR(12) NOT NULL", "Confirmed, RAC, Waiting or Cancelled"], ["meal", "VARCHAR(10) NULL", "Empty when none was ordered"], ["booked_at", "DATETIME NOT NULL", "Day and time"],
    ],
    questions: [
      { topic: "DISTINCT", ask: "Show all train names with their number. Each train only once.", sql: "SELECT DISTINCT train_no, train_name\nFROM train_tickets;" },
      { topic: "WHERE", ask: "Which trains leave at 9 in the evening or later? Show the tickets.", sql: "SELECT passenger, train_name, departs_at\nFROM train_tickets\nWHERE departs_at >= '21:00:00';", tip: "Times are written in quotes too: hours, minutes, seconds." },
      { topic: "AND, OR", ask: "Show the confirmed tickets from Indore to Mumbai.", sql: "SELECT passenger, travel_date, seat\nFROM train_tickets\nWHERE from_city = 'Indore' AND to_city = 'Mumbai' AND status = 'Confirmed';" },
      { topic: "IN", ask: "Show all tickets that are RAC or Waiting.", sql: "SELECT passenger, train_name, status\nFROM train_tickets\nWHERE status IN ('RAC', 'Waiting');" },
      { topic: "BETWEEN", ask: "Which tickets were booked in the first week of December 2026, from the 1st to the 7th?", sql: "SELECT passenger, booked_at\nFROM train_tickets\nWHERE booked_at >= '2026-12-01' AND booked_at < '2026-12-08';", tip: "With BETWEEN '2026-12-01' AND '2026-12-07' you lose the whole 7th, because that means midnight." },
      { topic: "LIKE", ask: "Which passengers have a name that ends with Sharma?", sql: "SELECT passenger\nFROM train_tickets\nWHERE passenger LIKE '%Sharma';" },
      { topic: "LIKE", ask: "In which PNR numbers is the third digit a 7?", sql: "SELECT pnr, passenger\nFROM train_tickets\nWHERE pnr LIKE '__7%';" },
      { topic: "IS NULL", ask: "Who ordered a meal?", sql: "SELECT passenger, meal\nFROM train_tickets\nWHERE meal IS NOT NULL;" },
      { topic: "ORDER BY", ask: "Sort all tickets by travel date, and on the same day by departure time.", sql: "SELECT travel_date, departs_at, train_name, passenger\nFROM train_tickets\nORDER BY travel_date, departs_at, ticket_id;" },
      { topic: "OFFSET", ask: "A page shows 25 tickets, the most expensive first. Show page 2.", sql: "SELECT ticket_id, passenger, fare\nFROM train_tickets\nORDER BY fare DESC, ticket_id\nLIMIT 25 OFFSET 25;", tip: "Always sort by something unique last, or the same ticket can turn up on two pages." },
    ],
  },
];

/** What came out when the rows were made: how many there are, the first ones, and what each answer gives. */
export interface MadeTable { count: number; sample: string[][]; /** `first` is the first row, only where the question asks for an order. */ answers: { rows: number; first: string | null }[] }
export const PRACTICE_MADE = made as unknown as { bytes: number; tables: Record<string, MadeTable> };
