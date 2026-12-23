# Journal, Ledger and Trial Balance
part: Accounts on paper
> Follow one month of entries on paper, from the diary to the final check. Tally does exactly this, only faster.
---
## Three pages, one after the other
@art flow
{"items":[["Journal","A diary. Every entry, by date"],["Ledger","One page for each account"],["Trial balance","A list of what is left on every page"]]}
You write in the first one only. In Tally, the other two write themselves.
@end

## The journal is a diary
In the **journal** you write each transaction on its day. The debit account comes first, then the credit account, a little to the right. Below, you add a short sentence about what happened. It's called the **narration**, and you'll thank yourself for it next March.

@art entry
{"kind":"Paid Gupta Traders by cheque for part of the July goods","day":"31 July 2026","rows":[["Gupta Traders",20000,0],["Bank",0,20000]]}
One journal entry. The sentence on top is the narration.
@end

Here is Asha's whole July as a journal. Each line has one debit, one credit and one amount.

| Day | Debit | Credit | Amount |
|---|---|---|---|
| 1 | Cash | Asha's Capital | 1,00,000 |
| 1 | Bank | Cash | 60,000 |
| 1 | Furniture | Cash | 12,000 |
| 1 | Purchases | Gupta Traders | 40,000 |
| 2 | Cash | Sales | 25,000 |
| 2 | Sunrise School | Sales | 15,000 |
| 2 | Rent | Cash | 5,000 |
| 31 | Gupta Traders | Bank | 20,000 |
| 31 | Bank | Sunrise School | 10,000 |
| 31 | Salary | Cash | 4,000 |
| 31 | Drawings | Cash | 3,000 |

Good. But how much cash is in the box now? The diary knows, but you'd have to hunt through all eleven lines. That's why there is a second book.

## The ledger has one page per account
Moving a journal line to its two pages is called **posting**. Take each line of the diary, go to the debit account's page and write it on the left. Then go to the credit account's page and write it on the right. On each page you note the *other* account, so you know where the money came from or went.

@art taccounts
{"items":[{"name":"Cash","left":[["Asha's Capital",100000],["Sales",25000]],"right":[["Bank",60000],["Furniture",12000],["Rent",5000],["Salary",4000],["Drawings",3000]]},{"name":"Bank","left":[["Cash",60000],["Sunrise School",10000]],"right":[["Gupta Traders",20000]]},{"name":"Gupta Traders","left":[["Bank",20000]],"right":[["Purchases",40000]]},{"name":"Sunrise School","left":[["Sales",15000]],"right":[["Bank",10000]]}]}
Four of Asha's ledger pages. Add the left, add the right, and take the smaller from the bigger. What is left is the balance.
@end

The Cash page: 1,25,000 came in, 84,000 went out, so 41,000 should be in the box. If Asha counts 40,800, something is missing: 200 rupees, or an entry.

::: class
The journal is your class diary, where everything is written by date. The ledger is your set of subject notebooks. On Sunday you copy the maths homework into the maths notebook and the science homework into the science one. The facts are the same, but now you can find them.
:::

## The trial balance is the check
At the end of the month you list every page with its balance, debit balances on one side and credit balances on the other. This list is the **trial balance**.

@art sides
{"left":{"title":"Debit balances","rows":[["Cash",41000],["Bank",50000],["Furniture",12000],["Sunrise School",5000],["Purchases",40000],["Rent",5000],["Salary",4000],["Drawings",3000]]},"right":{"title":"Credit balances","rows":[["Asha's Capital",100000],["Sales",40000],["Gupta Traders",20000]]}}
Both sides end at 1,60,000. Every entry had two equal sides, so the whole list must have them too.
@end

If the two totals are different, you've made a mistake in posting or adding. On paper, that search could eat a weekend. Tally won't even save an entry whose sides differ, so this error can't happen there.

## What it can't catch
A trial balance that agrees is **not** proof that everything is right. These mistakes keep both sides equal, so nobody rings a bell:

- **A missing entry.** Both sides are missing the same amount.
- **The wrong account of the right side.** The rent was debited to Salary.
- **The wrong amount on both sides.** 540 instead of 450, twice.
- **The same entry typed two times.**
- **An asset written as an expense.** The rack was debited to Repairs.

@art bars
{"items":[["Total debit",160000,"1,60,000"],["Total credit",160000,"1,60,000"]]}
Equal bars mean that the adding is right. Whether the story behind them is right, only a person can say.
@end

::: mistake
"The trial balance matches, so the accounts are correct." An accountant who says this in an interview gets a small smile and no phone call. Say: the adding is correct, now I check the entries.
:::

### A "stupid" question: both sides are equal. Then everything's right?
Not necessarily. If you wrote rent under electricity, both sides are still equal, and it's still wrong. The balance shows that you wrote *twice*, not that you wrote *truly*.

## Check yourself
::: ask On which side do you usually find these in a trial balance: purchases, a loan taken, drawings, commission earned?
Purchases debit, loan credit, drawings debit, commission credit.
:::
::: ask The debit total is 1,60,000 and the credit total is 1,55,000. Name one possible reason.
One entry was posted on the debit side only. Or an account with a credit balance of 5,000 was left off the list.
:::
::: ask Interview: What is the difference between a journal and a ledger?
The journal holds entries in the order of their dates, as they happen. The ledger holds the same entries sorted by account, so each account has a balance.
:::

## Practice
::: try On paper, make the ledger pages for Sales and Furniture from Asha's July. What is left on each?
Sales has 25,000 and 15,000 on the right and nothing on the left, so 40,000 credit is left. Furniture has 12,000 on the left, so 12,000 debit. Find both in the trial balance above.
:::

::: remember
Diary first, then one page per account, then the list that checks the adding. You write once, and the rest is copying.
:::
