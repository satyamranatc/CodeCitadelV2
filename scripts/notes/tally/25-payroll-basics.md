# Payroll: Salary Without a Headache
part: Bank, people and plans
> Three workers, one month, some days absent. From attendance to a payslip.
---
## What is payroll?
**Payroll** is everything around salary: who worked how many days, what they earn, what is taken off, and what lands in their account. Asha has one helper and pays 9,000. For that, a journal and a payment are enough.

Malwa Prints, our made-up printing company, has twenty-five workers. There, Tally's payroll pays off. We'll follow three of them through December.

## Earned, taken off, in the hand
@art flow
{"items":[["Gross salary","What they earned, for the days they worked"],["Less deductions","Provident fund, ESI, tax"],["Net salary","What they get in the bank"]]}
The word gross is the same as in gross profit: before taking things off.
@end

The two deductions almost every worker sees:

- **PF**, the provident fund, is money saved for old age. The worker gives 12% of the PF wages, and the company adds the same.
- **ESI** is health insurance. The worker gives 0.75% of the wages, the company 3.25%.

| | PF | ESI |
|---|---|---|
| Needed from | 20 workers | 10 workers |
| Worker gives | 12% | 0.75% |
| Company gives | 12% | 3.25% |
| Must join if wages are up to | 25,000 a month | 21,000 a month |

*Checked on 23 December 2026 on the sites of the Labour Ministry, EPFO and ESIC. The PF limit went up from 15,000 to 25,000 on 17 September 2026, so older books show another number.*

Which parts of a salary count as **wages** is written in the law, and not every allowance does. So our three workers get one simple amount, called basic pay. With house rent and other allowances, let an expert set it up once.

## Three workers in December
December has 31 days, and in this example the monthly pay is divided by 31.

| | Ravi | Meena | Imran |
|---|---|---|---|
| Pay for a full month | 16,000 | 15,500 | 12,400 |
| Days not paid | 0 | 2 | 1 |
| Earned | 16,000 | 14,500 | 12,000 |
| PF, 12% | 1,920 | 1,740 | 1,440 |
| ESI, 0.75% | 120 | 109 | 90 |
| **In the bank** | **13,960** | **12,651** | **10,470** |

Meena's day is worth 15,500 ÷ 31 = 500, and two days are missing. Her ESI comes to 108.75, and such a part of a rupee is rounded up.

@art bars
{"items":[["In Ravi's bank",13960,"13,960"],["His PF",1920,"1,920, saved for later"],["His ESI",120,"120, for the doctor"]]}
Ravi earned 16,000. 87% of it reaches his bank, and most of the rest is still his.
@end

## The entries
On 31 December the salary is due. The company writes the cost, and what it owes to whom.

@art entry
{"kind":"Salary of December, all three","day":"31 December 2026","rows":[["Salary",42500,0],["PF payable",0,5100],["ESI payable",0,319],["Salary payable",0,37081]]}
42,500 were earned. 37,081 go to the workers, the rest to PF and ESI.
@end

On top of that comes the company's own share, another cost. For Ravi's ESI it's 3.25% of 16,000 = 520. The workers don't see it on their account, but the owner must plan for it.

In January the three debts are paid: salaries first, PF and ESI by the **15th**.

::: mistake
Booking only the 37,081 as salary, because that left the bank. The cost is the full 42,500, plus the company's share. It's the same trap as with TDS.
:::

## In TallyPrime
Set **Maintain Payroll** to Yes in **F11**. Everything else is under **Alt G > Create Master**. Do it in this order.

1. **Units (Work):** Days.
2. **Attendance types:** Present, as *Attendance / Leave with Pay*. Absent, as *Leave without Pay*.
3. **Employees:** Ravi, Meena, Imran, with the date of joining and the bank details.
4. **Pay heads:** the lines of the payslip.
5. **Salary details:** who gets which pay head, and how much.

A **pay head** is one line of the salary: Basic pay, PF, ESI. For each you say if it's earned or taken off, and how it's worked out.

@art lines
{"title":"Three pay heads","rows":[["Basic pay","Earned. Depends on attendance"],["Employee's PF","Taken off. 12% of Basic pay"],["Employee's ESI","Taken off. 0.75% of Basic pay"]]}
Write the rule once. Tally counts it for every worker, every month.
@end

Then, each month, three steps:

1. Enter the **attendance**: the days each one was present or absent.
2. Press **Ctrl F4** for the payroll voucher and **Ctrl F** for **Autofill**. Choose Salary, the month and the workers. All lines fill in. Check them, then **Ctrl A**.
3. Pay the salaries with a payment voucher.

For the paper, press **Alt G** and type **Single Pay Slip**. **F4** picks another worker, **Ctrl P** prints.

::: class
Attendance, marks, report card. The teacher marks who came, the rule turns it into numbers, and at the end everyone gets a sheet with their own name. A payslip is the only report card people look forward to.
:::

### A "stupid" question: why does less arrive than what was promised?
Because a part goes to PF, ESI or tax before it reaches you. PF isn't lost, though: it's your own money for later, and the employer puts something on top. Explain this to your people. Many have never been told.

## Check yourself
::: ask Why does the company write "Salary payable" and doesn't pay at once?
Because December's work is December's cost, even if the money goes out in January.
:::
::: ask A worker's pay is 18,600 for 31 days, and 3 days aren't paid. How much is earned?
One day is 600. 18,600 − 1,800 = 16,800.
:::
::: ask Interview: What is a pay head?
A part of the salary, such as basic pay, house rent allowance or PF. It says whether the amount is earned or deducted, and how it's calculated.
:::

## Practice
::: try Work out the payslip of Sana: 14,880 for 31 days, 1 day not paid. PF 12%, ESI 0.75%.
One day is 480, so 14,400 is earned. PF 1,728. ESI 108. In the bank: 14,400 − 1,728 − 108 = 12,564.
:::

::: remember
The cost is what was earned, not what was paid out. PF and ESI wait on their own pages until they are sent.
:::
