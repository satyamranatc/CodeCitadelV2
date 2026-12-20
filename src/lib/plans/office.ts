/** Each line is one 45-minute class: title | what you can do after it | points to cover | what to try. */
export const EXCEL = `
# Getting started
What is Excel? | Open Excel and find your way around the screen. | What a spreadsheet is and where shops, schools and offices use it; Rows, columns and cells, and why a cell is called B3; The ribbon, the formula bar and the sheet tabs; Saving a file with a good name | Make a file called Practice and write the name and city of five people.
Typing and fixing data | Enter words, numbers and dates quickly and correctly. | Moving with Enter, Tab and the arrow keys; Changing a cell with F2; Undo with Ctrl and Z; Numbers sit on the right and words on the left | Make a list of ten things in your kitchen with the price of each one.
Fill, copy and paste | Fill a long list without typing all of it. | The small square at the corner of a cell; Filling numbers, days and months; Copy, cut and paste; Paste only the values | Fill the dates of this month in one column and the days in the next.
Rows, columns and sheets | Arrange a sheet the way you want it. | Adding and deleting rows and columns; Changing width and height; Hiding and showing; Adding, naming and colouring sheets | Make one file with a sheet for each month from January to March.
Making a sheet look neat | Make a table that is easy to read. | Bold, colours and borders; Aligning and wrapping text; Merge, and why to use it only for titles; Copying a look with Format Painter | Make a neat timetable for your week.
Number formats | Show money, dates and percent the right way. | Rupee sign and commas; How many digits after the point; Dates are really numbers; Percent, and why 0.5 becomes 50% | Make a price list with the price in rupees and the discount in percent.
Revision and small project: monthly expenses | Build a neat expense sheet on your own. | Planning the columns first; Typing and filling the data; Making it neat; Common mistakes and how to spot them | Write your real expenses for one week in the sheet.

# Formulas
Your first formula | Make Excel do the maths. | Every formula starts with an equals sign; Plus, minus, * and /; Using the cell name instead of the number; What happens when a number changes | Find the total price from the rate and the quantity for five items.
SUM, AVERAGE, MIN, MAX and COUNT | Get totals and averages in one step. | What a function is; Choosing a range such as B2 to B10; AutoSum; COUNT for numbers and COUNTA for anything filled | Find the total, average, highest and lowest marks of ten students.
Copying formulas and the dollar sign | Copy a formula without breaking it. | Why cell names change when you copy; Locking a cell with $; The F4 key; A tax rate kept in one cell | Put 18% in one cell and find the tax for ten prices with one formula.
Percentage, discount and tax | Solve everyday money problems. | Finding a part as a percent; Price after discount; Price after tax; Profit in percent | Make a small shop bill with a discount and GST.
Decisions with IF | Show different answers for different values. | How IF reads: test, then yes, then no; Pass or Fail from marks; Words go inside quotes; Checking the edge values | Write Pass when the marks are 33 or more, and Fail when they are less.
More choices: IFS, AND, OR | Choose between many answers. | One IF inside another; IFS as the easier way; AND needs all, OR needs one; Grades from marks | Give grade A, B, C or Fail to ten students.
Counting and adding with a condition | Answer questions such as how many and how much. | COUNTIF for how many; SUMIF for how much; COUNTIFS and SUMIFS for two conditions; Writing more than and less than inside quotes | From a sales list, find the total sale of one city.
Working with text | Clean and join names. | UPPER, LOWER and PROPER; TRIM removes extra spaces; LEFT, RIGHT and MID; Joining with & and TEXTJOIN | Turn a messy list of ten names into a clean one.
Working with dates | Find ages and due dates. | TODAY and NOW; DAY, MONTH and YEAR; Days between two dates; DATEDIF for age | Find the age of five family members from their birth dates.

# Working with data
Sorting and filtering | Find what you need in a long list. | Sorting by one column, then by two; Turning on filters; Filtering words, numbers and dates; Clearing a filter | From a list of 30 students, show only one city, sorted by marks.
Tables, and keeping headings in view | Work easily with a long list. | Turning a range into a table; Why tables grow by themselves; The total row; Freeze Panes | Turn your expense sheet into a table with a total row.
Stopping wrong entries | Let people choose from a list instead of typing. | What data validation is; A drop-down list; Allowing only numbers in a range; A helpful error message | Make a form where the class is chosen from a drop-down.
Colours that change by themselves | Spot problems at a glance. | What conditional formatting is; Colouring low marks; Data bars and colour scales; Finding repeated values | Colour every mark under 33 in red.
Looking things up with VLOOKUP | Bring a price or a name from another table. | Why we look things up; The four parts of VLOOKUP; Why the last part should be FALSE; What the #N/A error means | Type an item code and get its name and price.
XLOOKUP and IFERROR | Look things up in the easier, newer way. | How XLOOKUP reads; Looking to the left; A message when nothing is found; IFERROR for other errors | Change your last VLOOKUP into an XLOOKUP.
Charts | Turn numbers into a picture. | Column, line and pie, and when to use each; Title and labels; Changing the data of a chart; Mistakes that make a chart hard to read | Make a chart of your expenses for a week.

# Reports
PivotTables | Turn a long list into a short report. | What a PivotTable answers; Rows, columns and values; Sum, count and average; Refreshing after the data changes | Find the total sale for each city and each month.
PivotCharts and slicers | Make a report people can click. | A chart from a PivotTable; Adding a slicer; One slicer for two tables; Grouping dates by month | Add a slicer for the city to your report.
Printing and sharing | Print a sheet that fits the page. | Print area and page breaks; Fit to one page; Repeating the headings; Saving as a PDF | Save your expense report as a one-page PDF.
Protecting a sheet | Stop others from changing your formulas. | Locked and unlocked cells; Protecting a sheet; A password for the file; Keeping a backup | Lock the formulas in your bill and leave the entry cells open.
Shortcuts and good habits | Work faster with fewer mistakes. | Ctrl with the arrow keys; Ctrl and T, Ctrl and 1, Alt and =; One table on one sheet; Checking a total in a second way | Do your bill again using only the keyboard.
Project: salary sheet | Make a salary sheet for ten people. | Planning the columns; Days present, basic pay and deductions; Formulas that copy down safely; Checking the totals | Add a bonus for people with full attendance.
Final project: sales dashboard | Build a one-page report with charts. | Cleaning the data first; PivotTables for each question; Charts and slicers on one page; Explaining it in two minutes | Show your dashboard to a friend and note what was not clear.
`;

/** TallyPrime, with the keys it uses today. */
export const TALLY = `
# Accounting basics
What is accounting? | Explain why every business writes down its money. | Money coming in and going out; What a transaction is; Why a notebook is not enough for a big shop; What Tally does for us | Write down every rupee your family spent today.
Words every accountant uses | Use the common words correctly. | Assets and liabilities; Income and expenses; Capital and drawings; Debtors and creditors | Write two examples of each word from a shop near your home.
Debit and credit | Decide which side an entry goes on. | Every entry has two sides; Three types of account: personal, real and nominal; The golden rule of each type; Practising with small examples | Find the debit and credit for five transactions of a tea shop.
Journal, ledger and trial balance | Follow an entry from start to end on paper. | Writing a journal entry; Posting it to a ledger; Balancing a ledger; What a trial balance proves | Write five journal entries and make their ledgers.
Profit, loss and balance sheet | Read the two most important reports. | Gross profit and net profit; What goes in the profit and loss account; What goes in the balance sheet; Why both sides match | From ten figures of a small shop, find the net profit.

# Starting with TallyPrime
Opening TallyPrime | Move around the screen with the keyboard. | The Gateway of Tally; The right-side buttons; Go To with Alt and G; Going back with Esc | Open five different screens using only the keyboard.
Creating a company | Set up a company from zero. | Name, address and state; Financial year and books beginning date; Changing and closing a company; The F11 features screen | Create a company for a shop you know.
Groups | Put accounts under the right heading. | What a group is; The ready groups in Tally; Choosing the right group; Making a group of your own | Write the right group for ten accounts, such as rent, bank and furniture.
Creating ledgers | Make every account a business needs. | Creating one ledger; Opening balance; Creating many at once from the Chart of Accounts; Changing and deleting a ledger | Create ten ledgers for your company.
Revision and small project: set up a shop | Set up a new company on your own. | Planning the ledgers on paper; Entering opening balances; Checking the trial balance; Common mistakes and how to fix them | Add three more ledgers that a medical shop would need.

# Vouchers
What is a voucher? Contra, F4 | Record cash and bank movement. | What a voucher is; Contra is only for cash and bank; Cash deposit and cash withdrawal; Changing the date with F2 | Enter three deposits and two withdrawals.
Payment, F5 | Record money going out. | Paying rent, salary and bills; Paying a supplier; Cash or bank; Writing a clear narration | Enter five payments of a shop.
Receipt, F6 | Record money coming in. | Money from a customer; Other income such as commission; Cash, cheque and UPI; Checking the balance after each entry | Enter five receipts of a shop.
Journal, F7 | Record entries without cash or bank. | When no money moves; Depreciation; Expenses that are still to be paid; Fixing a wrong entry | Enter depreciation on furniture and one unpaid bill.
Purchase, F9, and Sales, F8 | Record buying and selling. | Cash and credit purchase; Cash and credit sales; Invoice number and date; Seeing what each customer owes | Enter three purchases and five sales.
Returns: debit note and credit note | Record goods that come back. | Debit note when we return goods, Alt and F5; Credit note when a customer returns goods, Alt and F6; Linking it to the old bill; Seeing the effect on the balance | Enter one purchase return and one sales return.
Finding and fixing entries | Correct a mistake safely. | The Day Book; Opening and changing a voucher; Deleting and cancelling are different; Looking at one ledger | Find and fix three wrong entries your teacher has made.

# Stock
Units, stock groups and items | Set up the goods a shop sells. | Units such as Nos and Kg; Stock groups; Stock items and opening stock; Rate and value | Create eight items of a stationery shop.
Buying and selling with stock | See stock go up and down with every bill. | Item invoice; Quantity and rate; Discount on a bill; Checking the Stock Summary | Make five bills and check that the stock left is right.
Godowns and reorder level | Know where the goods are and when to buy more. | What a godown is; Moving stock between godowns; Setting a reorder level; The reorder report | Set a reorder level for three items.
Bill by bill | Know which bill is still unpaid. | New reference and against reference; Part payment; Credit period; The outstanding report | Find which customer has the oldest unpaid bill.

# GST
What is GST? | Explain GST with a simple bill. | Why tax is collected; CGST and SGST inside a state, IGST between states; Input tax and output tax; GSTIN and HSN code | Find the GST on three real bills at home.
Setting up GST in TallyPrime | Get a company ready for GST. | Turning GST on; Company GST details; Tax ledgers; GST rate and HSN on stock items | Set up GST for your stationery shop.
Sales and purchases with GST | Make a correct GST bill. | A bill inside the state; A bill to another state; Seeing the tax break-up; Printing the invoice | Make two bills in your state and one to another state.
GST reports | Read the main GST reports. | GSTR-1 for sales; GSTR-3B as the summary; Finding entries with missing details; Why a tax expert checks before filing | Find and fix one entry with a missing HSN code.

# Bank, salary and reports
Bank reconciliation | Match your books with the bank. | Why the two balances differ; Setting the bank date; Cheques not yet cleared; Checking the final difference | Match ten entries with a sample bank statement.
Payroll | Make a simple salary entry. | Employees and pay heads; Attendance; Making the salary voucher; Printing a payslip | Make payslips for three employees.
Reading the reports | Answer an owner's questions from Tally. | Trial balance; Profit and loss; Balance sheet; Comparing two months | Find the three biggest expenses of your company.
Backup, restore and users | Keep the data safe. | Taking a backup and where to keep it; Restoring it; Passwords and users; Exporting to Excel and PDF | Take a backup, then restore it as a new company.
Final project: one month of a shop | Do a full month of accounts on your own. | Setting up the company; Entering about forty transactions; GST, stock and bank; Printing the final reports | Explain the profit of the month to someone at home.
`;
