# Keys, Errors and Interview Questions
part: Reports and finish
> One page to print, the messages that stop beginners, and the questions that decide about the job.
---
The last page of a school notebook: phone numbers, formulas, a drawing of the teacher. That's always the page with the most use in it. This is that page, without the drawing.

## The keys on one page
*Checked in Tally's help for TallyPrime, December 2026.*

### Vouchers
@art keycaps
{"items":[["F4","Contra"],["F5","Payment"],["F6","Receipt"],["F7","Journal"],["F8","Sales"],["F9","Purchase"],["Alt+F6","Credit Note"],["Alt+F5","Debit Note"],["Alt+F7","Stock Journal"],["Ctrl+F7","Physical Stock"],["Ctrl+F4","Payroll"],["F10","All other vouchers"]]}
Own, out, in, none, sell, buy. Then the Alt and Ctrl keys for the rarer ones.
@end

### While you type
@art keycaps
{"items":[["F2","Date"],["Ctrl+H","Change the mode of the voucher"],["Alt+C","Create a missing ledger or item"],["Ctrl+N","Calculator"],["Ctrl+D","Remove a line"],["Ctrl+T","Post-dated voucher"],["Ctrl+L","Optional voucher"],["Ctrl+A","Save"]]}
An optional voucher is a draft. It doesn't count in the books until you make it a regular one.
@end

### Everywhere
@art keycaps
{"items":[["Alt+G","Go To"],["Esc","Back"],["Alt+K","Company"],["Alt+Y","Data and backup"],["F11","Features"],["F12","Settings"],["Ctrl+E","Export"],["Ctrl+P","Print"],["Alt+D","Delete"],["Alt+X","Cancel"],["F1","Help"],["Ctrl+Q","Leave the screen"]]}
If you came from the old Tally.ERP 9: some keys changed. There, Credit Note was Ctrl F8 and Debit Note was Ctrl F9.
@end

::: class
Don't learn all of them today. Pick three, stick them on the monitor, and use them for a week. Then three more. In two months you'll wonder what the mouse is for.
:::

## When something doesn't work
| What you see | Why | What to do |
|---|---|---|
| The date isn't accepted | Educational Mode, or before the books begin | Use the 1st, the 2nd or the last day, and check the company's dates |
| Reports are empty | The period is wrong | F2 or Alt F2, and set the right dates |
| The entry can't be saved | Debit and credit differ | Compare the two totals at the bottom |
| A ledger isn't in the list | Wrong voucher, for example Rent in a contra | Choose the right voucher type |
| Negative cash or stock | An entry is missing or has a later date | Look for the missing receipt or purchase |
| GST shows zero | The rate or the state is missing | Check the item, the party and the company |
| CGST where IGST should be | The wrong state in the party's ledger | Alter the ledger, then open the bill again |
| Difference in opening balances | One opening balance is wrong | Compare each one with the old balance sheet |
| A master can't be deleted | It has entries | Delete or move those first, or leave it |

When you ask someone for help, tell them three things: the voucher, the date, and the exact words of the message. "Tally isn't working" helps nobody.

## Ten mistakes to forget
1. A customer's payment entered as Sales.
2. A supplier's payment entered as Purchases.
3. A deposit in the bank entered as Payment, not Contra.
4. Furniture entered as an expense.
5. Drawings entered as an expense.
6. GST counted as income or as a cost.
7. Every bill saved as On Account.
8. The closing stock forgotten.
9. The bank never matched.
10. The backup on the same computer.

If you can say *why* each one is wrong, you've understood these notes.

## Interview: accounts
::: ask Interview: What is the difference between a trial balance and a balance sheet?
A trial balance lists the balances of all ledgers and checks that debit equals credit. A balance sheet shows only assets, liabilities and capital on one day, after the profit was worked out.
:::
::: ask Interview: Goods for 500 were given away as samples. What is the entry?
Debit Advertisement or Free samples 500, credit Purchases 500. The goods weren't sold, so Sales isn't touched. With GST, the input tax on them must be given back.
:::
::: ask Interview: What is an outstanding expense, and where does it stand?
A cost of this period that isn't paid yet, such as December's salary. It's an expense in the profit and loss, and a liability in the balance sheet.
:::
::: ask Interview: Which mistakes doesn't a trial balance show?
A missing entry, an entry typed twice, a wrong amount on both sides, and the right side of a wrong account.
:::

## Interview: TallyPrime
::: ask Interview: A bill was already printed and is wrong. Delete or cancel?
Cancel with Alt X. The number stays in the list, so there's no gap in the bill numbers.
:::
::: ask Interview: How do you enter a sale when the item isn't created yet?
Press Alt C in the item field. Create it there, save it, and go on with the bill.
:::
::: ask Interview: What is the difference between Alt G and Ctrl G?
Alt G, Go To, opens a report, master or voucher on top of what you're doing, and Esc brings you back. Ctrl G, Switch To, changes to another report.
:::
::: ask Interview: What does F12 do?
It opens the settings of the current screen. F11 is for the features of the whole company.
:::

## Interview: GST and TDS
::: ask Interview: In which order is the input tax credit used?
IGST credit first: against IGST, then against CGST and SGST in any order. Then CGST credit against CGST and IGST, and SGST credit against SGST and IGST. CGST and SGST never pay each other.
:::
::: ask Interview: What does "uncertain transactions" mean in the GST reports?
Vouchers with something missing, such as the HSN, the rate or the state. They have to be corrected before the return is filed.
:::
::: ask Interview: Which section covers TDS on contractors now?
Section 393 of the Income-tax Act, 2025, for payments from 1 April 2026. Before that it was 194C of the old Act. The rate is 1% for an individual or HUF and 2% for others.
:::

There are more under [Interview prep](/interview-prep/tally), once you are signed in.

## The test they give you
Many offices don't ask much. They put you in front of a computer with five papers and say, "Enter these." Usually it's a purchase bill with GST, a sales bill, a cheque to a supplier, a cash deposit and an expense. They watch three things: do you look at the **date** first, do you choose the right **ledger**, and do you **check the total** with the paper before you save?

Do it slowly and correctly. Fast and wrong is what they already had.

## Practice
::: try Close this page and write the six main vouchers with their keys on paper. Next to each, write one example from a shop you know, with both accounts.
F4 Contra, F5 Payment, F6 Receipt, F7 Journal, F8 Sales, F9 Purchase. If the examples came easily, you're ready to sit in front of those five papers.
:::

## Where to go from here
Do the [project](/notes/tally/project-one-month-of-a-shop) again, without looking. Then learn [Excel](/notes/excel) well, because every accountant needs both: Tally to write it down, Excel to explain it. And read the news about GST once a month. The rules change, and the person who knows it first is the one they ask.

### A "stupid" question: do I need all these keys?
F4 to F9 and Alt with F2 for the dates. With them you can do a day's work. The others will come by themselves, when a click annoys you for the third time.

::: remember
The keys make you fast. Understanding which account, and why, makes you an accountant.
:::
