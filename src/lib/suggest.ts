/** What the lab's editor offers while someone types: the right word, and a few plain words on what it does. */
export interface Suggestion { label: string; /** What is written. "(|)" leaves the cursor between the brackets. */ insert: string; about: string }
export interface Suggestions { /** Where the word being typed begins. */ from: number; items: Suggestion[] }
export interface SuggestData { /** Column names of the file. */ columns?: string[]; tables?: { name: string; columns: { name: string; type?: string }[] }[]; /** Other code that counts, such as the notebook's other cells. */ beside?: string; /** Names that already exist. */ names?: [string, string][] }

type Entry = [label: string, about: string];
/** One on each line: the word, a space, then what it does. SQL words may have spaces of their own, so they are in capitals. */
const entries = (text: string): Entry[] => text.trim().split("\n").map((l) => { const m = /^([A-Z_]+(?: [A-Z_]+)*(?:\(\))?|\S+) (.+)$/.exec(l)!; return [m[1]!, m[2]!]; });

const PANDAS = entries(`
read_csv() open a CSV file as a table
DataFrame() make a table from a dictionary or list
Series() make one column
to_datetime() turn text into dates
to_numeric() turn text into numbers
merge() join two tables on a shared column
concat() put tables one after another
pivot_table() a summary with rows and columns
crosstab() count how two columns meet
cut() put numbers into ranges
qcut() cut into equal-sized groups
isna() is a value missing
notna() is a value there
get_dummies() turn words into 0 and 1 columns
date_range() a run of dates
NA the missing value`);
const TABLE = entries(`
head() the first 5 rows
tail() the last 5 rows
shape how many rows and columns
columns the names of the columns
dtypes the type of every column
index the names of the rows
info() columns, types and gaps in one look
describe() count, average, lowest, highest
sample() a few rows picked at random
loc[] pick rows and columns by name
iloc[] pick rows and columns by position
sort_values() put in order
sort_index() put the row names in order
value_counts() how often each value appears
unique() every different value, once
nunique() how many different values
groupby() make groups, then ask each one
agg() several answers at once
mean() the average
median() the middle value
mode() the most common value
sum() the total
count() how many are filled in
min() the lowest
max() the highest
std() how spread out the numbers are
quantile() the value a share of rows is under
idxmax() which row has the highest
idxmin() which row has the lowest
isna() which values are missing
notna() which values are there
fillna() fill the gaps
dropna() remove rows with gaps
duplicated() which rows are repeats
drop_duplicates() remove the repeats
drop() remove rows or columns
rename() give new names
replace() swap one value for another
astype() change the type
reset_index() number the rows again from 0
set_index() use a column as the row names
isin() is it one of these
between() is it between two values
where() keep it if true, else change it
clip() keep numbers inside limits
round() round the numbers
abs() remove the minus sign
map() change each value by a rule
apply() run a function on each one
assign() add a column, get a new table
insert() add a column at a place
nlargest() the rows with the highest values
nsmallest() the rows with the lowest values
cumsum() a running total
pct_change() growth from the row before
diff() the gap from the row before
shift() move the values down a row
rolling() a window that moves along
rank() first, second, third
corr() how two columns move together
pivot_table() a summary with rows and columns
pivot() turn rows into columns
melt() turn columns into rows
merge() join with another table
transform() an answer for every row of its group
query() filter with a sentence
to_csv() save as a CSV file
to_numpy() the values as a NumPy array
tolist() the values as a plain list
to_dict() the table as a dictionary
copy() a separate copy
plot() draw it
str the tools for text
dt the tools for dates
values the raw values
T turn it on its side`);
const TEXT = entries(`
strip() remove spaces at both ends
title() First Letter Of Each Word Big
lower() all small letters
upper() all capital letters
capitalize() first letter big
replace() swap some text
contains() does it have this inside
startswith() does it begin with this
endswith() does it end with this
split() cut it into parts
len() how many letters
extract() take out a matching part
slice() take letters from here to there
cat() join text together
zfill() add zeros in front
get() one part after a split`);
const DATES = entries(`
year the year
month the month, 1 to 12
day the day of the month
month_name() January, February and so on
day_name() Monday, Tuesday and so on
dayofweek 0 is Monday
quarter 1 to 4
hour the hour
strftime() write the date your way
to_period() only the month or year
days days between two dates`);
const NUMPY = entries(`
array() make an array from a list
arange() numbers from here to there
linspace() evenly spaced numbers
zeros() an array full of 0
ones() an array full of 1
full() an array full of one value
eye() ones on the diagonal
mean() the average
median() the middle value
sum() the total
std() how spread out the numbers are
min() the lowest
max() the highest
argmax() the position of the highest
argmin() the position of the lowest
sort() put in order
argsort() the order that would sort it
where() one value if true, another if not
select() pick by several conditions
unique() every different value, once
round() round the numbers
sqrt() the square root
abs() remove the minus sign
exp() e to the power
log() the natural log
cumsum() a running total
percentile() the value a share is under
corrcoef() how two things move together
dot() multiply and add up
reshape() the same numbers in a new shape
concatenate() join arrays
isnan() is a value missing
nan the missing value
random ready-made random numbers
pi 3.14159`);
const ARRAY = entries(`
reshape() the same numbers in a new shape
flatten() one long row
ndim how many directions it has
size how many numbers
dtype the type of the numbers`);
const PLOT = entries(`
plot() a line chart
bar() upright bars
barh() bars on their side
scatter() dots, to compare two numbers
hist() how values are spread
pie() shares of a whole
boxplot() middle, spread and odd ones
title() the name of the chart
xlabel() a label under the chart
ylabel() a label beside the chart
legend() which colour is which
grid() light lines behind
xticks() the marks along the bottom
yticks() the marks on the side
xlim() where the bottom starts and ends
ylim() where the side starts and ends
axhline() a straight line across
axvline() a straight line up
annotate() a note with an arrow
text() words on the chart
figure() a new chart, with its size
subplots() several charts together
subplot() one chart in a grid
imshow() colours for a grid of numbers
colorbar() what the colours mean
tight_layout() stop labels from touching
savefig() save it as a picture
show() show the chart`);
const PYTHON = entries(`
print() show it below the cell
len() how many
range() numbers from 0 up to
sum() the total
min() the lowest
max() the highest
round() round a number
sorted() in order, as a list
list() as a list
dict() as a dictionary
set() every value once
str() as text
int() as a whole number
float() as a decimal number
type() what kind of thing it is
abs() remove the minus sign
zip() walk two lists together
enumerate() with a number for each
isinstance() is it this kind
import bring in a library
from bring in one part of a library
for do it for each one
while keep going as long as
if only when this is true
elif otherwise, if
else otherwise
def make your own function
return give back the answer
lambda a tiny function in one line
not the opposite
and both are true
or one of them is true
in is it inside
True yes
False no
None nothing`);
const SQL_WORDS = entries(`
SELECT which columns to show
FROM which table
WHERE keep only these rows
ORDER BY put in order
GROUP BY one row for each group
HAVING keep only these groups
LIMIT only this many rows
DISTINCT no repeats
AS give it a name
AND both must be true
OR one is enough
NOT the opposite
IN one of these
BETWEEN from here to there
LIKE matches a pattern
IS NULL nothing is there
IS NOT NULL something is there
ASC small to big
DESC big to small
JOIN rows that match in both tables
LEFT JOIN every row on the left, matched or not
RIGHT JOIN every row on the right, matched or not
CROSS JOIN every row with every row
ON how the two tables match
UNION one result under another
UNION ALL the same, repeats kept
CASE choose by condition
WHEN if this
THEN then this
ELSE otherwise
END the end of CASE
EXISTS is there any such row
WITH name a query, then use it
OVER a window beside each row
PARTITION BY start again for each group
INSERT INTO add rows
VALUES the values to add
UPDATE change rows
SET the new values
DELETE FROM remove rows
CREATE TABLE make a table
CREATE DATABASE make a database
CREATE VIEW save a query under a name
USE work in this database
ALTER TABLE change a table
ADD COLUMN one more column
DROP TABLE remove a table completely
DROP COLUMN remove a column
TRUNCATE TABLE empty a table
SHOW TABLES list the tables
SHOW DATABASES list the databases
DESCRIBE the columns of a table
PRIMARY KEY the column that names each row
FOREIGN KEY points to another table
REFERENCES the table it points to
AUTO_INCREMENT numbers itself
NOT NULL can't be left empty
UNIQUE no two the same
DEFAULT used when nothing is given
CHECK a rule for the value
INT a whole number
VARCHAR() text, up to this long
TEXT long text
DATE a day
DATETIME a day and a time
DECIMAL() exact money
BOOLEAN yes or no
NULL nothing there
COUNT() how many rows
SUM() the total
AVG() the average
MIN() the lowest
MAX() the highest
ROUND() round a number
COALESCE() the first one that isn't empty
IFNULL() use this if it's empty
CONCAT() join text together
UPPER() capital letters
LOWER() small letters
LENGTH() how long the text is
TRIM() remove spaces at the ends
SUBSTRING() a part of the text
REPLACE() swap some text
YEAR() the year of a date
MONTH() the month of a date
DATE_FORMAT() write a date your way
DATEDIFF() days between two dates
CURDATE() today
ROW_NUMBER() 1, 2, 3 in order
RANK() place, with gaps after ties
DENSE_RANK() place, with no gaps
LAG() the value from the row before
LEAD() the value from the next row`);

const MOST = 8;
const insertOf = (label: string) => label.replace(/(\(|\[)(\)|\])$/, "$1|$2");
const toItem = ([label, about]: Entry): Suggestion => ({ label, insert: insertOf(label), about });
const bare = (label: string) => label.replace(/[([].*$/, "");
/** Words that begin with what was typed come first. After two letters, a word with it inside counts too. */
function match(list: Entry[], typed: string, all: boolean) {
  const t = typed.toLowerCase(), seen = new Set<string>(), names = list.map((e) => [e, bare(e[0]).toLowerCase()] as const);
  if (!all && names.some(([, n]) => n === t)) return [];
  const fits = [...names.filter(([, n]) => n.startsWith(t)), ...(t.length > 1 ? names.filter(([, n]) => !n.startsWith(t) && n.includes(t)) : [])];
  return fits.map(([e]) => e).filter((e) => !seen.has(e[0]) && Boolean(seen.add(e[0]))).slice(0, all || !t ? 40 : MOST).map(toItem);
}

/** Whether the cursor is inside quotes or a note. Gives back where the quote opened. */
function inside(code: string, at: number, lang: "python" | "mysql") {
  let quote = "", from = -1;
  for (let i = 0; i < at; i++) {
    const c = code[i]!;
    if (quote) { if (c === "\\") i++; else if (c === quote || (c === "\n" && lang === "python")) quote = ""; }
    else if (lang === "python" ? c === "#" : c === "-" && code[i + 1] === "-") { const end = code.indexOf("\n", i); if (end < 0 || end >= at) return { note: true, from: -1 }; i = end; }
    else if (c === "'" || c === '"' || (lang === "mysql" && c === "`")) { quote = c; from = i; }
  }
  return { note: false, from: quote ? from : -1 };
}

function python(code: string, at: number, data: SuggestData, all: boolean): Suggestions | null {
  const spot = inside(code, at, "python"), before = code.slice(0, at);
  if (spot.note) return null;
  if (spot.from >= 0) {
    // Inside quotes only a column name makes sense, and only where a column can stand: df['…'], by='…', ['a', '…'].
    const lead = before.slice(0, spot.from), typed = before.slice(spot.from + 1);
    if (!/(\[|\[[^\]\n]*,\s*|\b(?:by|on|columns|subset|index|values|x|y|left_on|right_on)\s*=\s*\[?\s*|\b(?:groupby|sort_values|drop|set_index|nlargest|nsmallest)\([^)\n]*)$/.test(lead)) return null;
    const own = [...`${data.beside ?? ""}\n${code}`.matchAll(/\w\[\s*(['"])([^'"\n]+)\1\s*\]\s*=[^=]/g)].map((m): Entry => [m[2]!, "a column you made"]);
    const items = match([...(data.columns ?? []).map((c): Entry => [c, "column"]), ...own], typed, all).map((i) => ({ ...i, insert: i.label }));
    return items.length ? { from: spot.from + 1, items } : null;
  }
  const dot = /([A-Za-z_]\w*|[\])'"])\s*\.\s*([A-Za-z_]\w*)?$/.exec(before);
  if (dot) {
    const typed = dot[2] ?? "", owner = dot[1]!;
    if (/^\d*$/.test(owner)) return null;
    const list = owner === "pd" ? PANDAS : owner === "np" ? NUMPY : owner === "plt" ? PLOT : owner === "str" ? TEXT : owner === "dt" ? DATES : [...TABLE, ...ARRAY];
    const items = match(list, typed, all || !typed); return items.length ? { from: at - typed.length, items } : null;
  }
  const word = /(?:^|[^\w.])([A-Za-z_]\w*)$/.exec(before)?.[1] ?? "";
  if (!word && !all) return null;
  // A name being made up, as in "for x" or "import pandas as p", is the person's own.
  if (/\b(?:for|as|def)\s+\w*$/.test(before)) return null;
  const text = `${data.beside ?? ""}\n${before.slice(0, at - word.length)}\n${code.slice(at)}`, mine = [...text.matchAll(/(?:^|\n|\bfor )[ \t]*([A-Za-z_]\w*)\s*(?:=(?!=)|in\b)/g)].map((m): Entry => [m[1]!, "your variable"]);
  const items = match([...(data.names ?? []), ...mine, ...PYTHON], word, all); return items.length ? { from: at - word.length, items } : null;
}

function sql(code: string, at: number, data: SuggestData, all: boolean): Suggestions | null {
  const spot = inside(code, at, "mysql"), before = code.slice(0, at);
  if (spot.note || spot.from >= 0) return null;
  // Tables made in this very code count too.
  const made = [...code.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?`?(\w+)`?\s*\(([\s\S]*?)\)\s*;/gi)].map((m) => ({ name: m[1]!, columns: [...m[2]!.matchAll(/(?:^|,)\s*`?(\w+)`?\s+(int|varchar|text|date|datetime|decimal|boolean|char|float|double|enum)\b/gi)].map((c) => ({ name: c[1]!, type: c[2]!.toUpperCase() })) }));
  const tables = [...(data.tables ?? []).filter((t) => !made.some((x) => x.name === t.name)), ...made];
  const dot = /(\w+)\.(\w*)$/.exec(before);
  if (dot) {
    const owner = dot[1]!.toLowerCase(), alias = [...code.matchAll(/\b(?:from|join|update|into)\s+`?(\w+)`?(?:\s+as)?\s+(\w+)/gi)].find((m) => m[2]!.toLowerCase() === owner)?.[1]?.toLowerCase() ?? owner, t = tables.find((x) => x.name.toLowerCase() === alias);
    const items = t ? match(t.columns.map((c): Entry => [c.name, c.type ?? "column"]), dot[2]!, all || !dot[2]).map((i) => ({ ...i, insert: i.label })) : [];
    return items.length ? { from: at - dot[2]!.length, items } : null;
  }
  const word = /(?:^|\W)([A-Za-z_]\w*)$/.exec(before)?.[1] ?? "", lead = before.slice(0, at - word.length), wantsTable = /\b(?:from|join|into|update|table|describe|references)\s+$/i.test(lead);
  if (!word && !all && !wantsTable) return null;
  if (/\bas\s+$/i.test(lead) || /\bcreate\s+(?:table|database|view)\s+$/i.test(lead)) return null;
  const names = tables.map((t): Entry => [t.name, "table"]);
  // Columns of the tables this query names come before the rest.
  const used = tables.filter((t) => new RegExp(`\\b${t.name}\\b`, "i").test(code)), columns = [...used, ...tables.filter((t) => !used.includes(t))].flatMap((t) => t.columns.map((c): Entry => [c.name, `${t.name}, ${c.type ?? "column"}`]));
  const items = match(wantsTable ? names : [...SQL_WORDS.filter(([l]) => word && l.toLowerCase().startsWith(word.toLowerCase())), ...columns, ...names, ...SQL_WORDS], word, all || (wantsTable && !word)); return items.length ? { from: at - word.length, items } : null;
}

/** `all` is for Ctrl and Space: show everything that fits, even before a letter is typed. */
export function suggest(lang: "python" | "mysql", code: string, at: number, data: SuggestData = {}, all = false): Suggestions | null {
  // In the middle of a word there is nothing to finish.
  if (/\w/.test(code[at] ?? "")) return null;
  return lang === "python" ? python(code, at, data, all) : sql(code, at, data, all);
}
/** The names a notebook begins with. */
export const READY: [string, string][] = [["pd", "pandas"], ["np", "NumPy"], ["plt", "the charts"]];
