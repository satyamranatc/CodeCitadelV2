# Create Your First Company
part: Start with TallyPrime
> A company in Tally is one set of books. Make one for Asha, box by box, and understand why each box is there.
---
## A company is a new red book
In Tally, **company** doesn't mean a big office with a lift. It means *one complete set of accounts*. A tea stall gets a company. If Asha opens a second business with its own accounts, it gets a second one.

We'll make two in these notes. First **Asha Practice**, for the simple entries of July. Later **Asha Stationers**, for the big project with GST.

## Step by step
1. Open TallyPrime. Press **Alt K** and choose **Create**. If no company exists yet, Tally offers **Create Company** by itself.
2. Fill the boxes below. Press **Enter** to go from one to the next.
3. Press **Ctrl A** to save. The screen with the company's features opens. Press **Ctrl A** again.

@art lines
{"title":"What to write","rows":[["Company Name","Asha Practice"],["Mailing Name","It fills itself. This is the name printed on bills"],["Address","12 Rajwada Road, Indore"],["State","Madhya Pradesh"],["Country","India"],["Financial year beginning from","1-Apr-2026"],["Books beginning from","1-Jul-2026"]]}
The boxes that matter. You can leave phone, fax and e-mail empty for practice.
@end

Two of them need a closer look.

### The state is not decoration
Later, the state decides which tax goes on a bill. If your state is wrong, every GST bill is wrong. Choose it from the list, don't guess.

### Financial year and books beginning
In India a **financial year** runs from 1 April to 31 March. The year 2026-27 starts on 1 April 2026.

But Asha's shop opened on 1 July. So her *books* begin on 1 July, inside that year. Tally won't let you type a voucher before this date.

@art bars
{"items":[["Financial year",12,"April 2026 to March 2027, 12 months"],["Asha's books",9,"July 2026 to March 2027, 9 months"]]}
The year is the government's. The start of the books is yours.
@end

::: mistake
Leaving "Books beginning from" on 1 April when the shop started later, or typing the wrong year. You'll notice it a week later, when Tally refuses a date or shows empty reports. Check these two boxes before you press Ctrl A.
:::

## Passwords and the edit log
Press **F12** on this screen to see more settings. Three are worth knowing.

- **User Access Control:** a name and a password for each person. The helper can type bills but can't see the profit.
- **TallyVault:** locks the whole company with a password. If you forget it, nobody can open your data, not even Tally. For practice, leave it off.
- **Edit Log:** Tally remembers who changed which entry, and when. Companies registered under the Companies Act must keep such a log. There is also a separate edition called TallyPrime Edit Log, where it can't be switched off.

## Features: press F11
After saving, or any time later, **F11** shows what this company uses. Everything you don't need stays off, and the screens stay short.

| Setting | For July | Later |
|---|---|---|
| Maintain Accounts | Yes | Yes |
| Maintain Inventory | No | Yes, from the stock chapters |
| Enable Bill-wise entry | No | Yes |
| Enable Goods and Services Tax (GST) | No | Yes, for the project |
| Maintain Payroll | No | Only to try it |

If you can't find a line here, set **Show more features** to Yes.

::: class
F11 is like the subjects you choose in class 11. You pick Commerce, so nobody makes you carry a chemistry book. You can add a subject later.
:::

## Open, close, change
@art keycaps
{"items":[["Alt+K","Company menu: create, alter, select, shut"],["Alt+F3","Open another company"],["F3","Switch between open companies"],["Ctrl+F3","Shut the company"]]}
Shutting a company doesn't delete it. It goes back on the shelf.
@end

To correct the address or the name, press **Alt K** and choose **Alter**. To change how you look at dates, use **Alt F2** for the period and **F2** for the date.

## Where is my data?
Each company is a folder on the computer, with a number for a name, such as `10000`. Below the company form, Tally shows the **data path**. Write it down. The day the computer is replaced, that folder, or better a backup, is the shop's whole memory. The last part of these notes shows how to [take a backup](/notes/tally/backup-export-and-safety).

### A "stupid" question: I made a mistake in the company name. Start again?
No. *Alter*, correct it, save. In Tally you can change nearly everything later. Only look twice at the date from which the books begin. That one's a nuisance.

## Check yourself
::: ask Asha opened on 15 October 2026. What goes in the two date boxes?
Financial year beginning from: 1-Apr-2026. Books beginning from: 15-Oct-2026.
:::
::: ask You typed the wrong state. Do you have to start again?
No. Alt K, then Alter, change it and press Ctrl A. Do it before you enter GST bills.
:::
::: ask Interview: What is TallyVault?
A password that encrypts the company's data. Without it even the name of the company is hidden, and a forgotten password can't be recovered.
:::

## Practice
::: try Create "Asha Practice" exactly as above. Then create a second company for a shop you know, switch between the two, and shut the second one.
Use Alt K for creating, F3 for switching and Ctrl F3 for shutting. If F3 shows only one name, the other one is closed: open it with Alt F3.
:::

::: remember
One company is one set of books. Check the state and the two dates before you save.
:::
