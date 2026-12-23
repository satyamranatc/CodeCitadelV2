# Backup, Export and Safety
part: Reports and finish
> A computer can die tonight. Ten minutes of care, and the shop won't even notice.
---
## Why a backup?
A **backup** is a second copy of your data, in another place. Computers get stolen, tea falls on keyboards, and viruses lock files and ask for money. The shop's accounts of three years are worth more than the computer.

@art compare
{"left":{"title":"Not a backup","sub":"It feels safe","points":["A copy on the same computer","A pen drive that always stays in it","\"The cloud does it, I think\""]},"right":{"title":"A real backup","sub":"It is safe","points":["On another device","In another building or in the cloud","You have tried to restore it once"]}}
One fire, one thief or one virus must never reach both copies.
@end

## Take one now
1. **Alt Y** opens the Data menu. Choose **Backup & Restore**, then **Backup**.
2. **Backup Data Path:** where the copy goes, for example the pen drive `E:\Tally backup`. Press **Backspace** to change what's there.
3. Choose the company, then **End of List**, and Enter.

In release 6.2 and older, Backup and Restore stand directly in the Alt Y menu.

A good habit: three pen drives, for Monday, Wednesday and Friday. If Friday's copy already has the mistake in it, Wednesday's doesn't.

### Let Tally remember it
**Alt Y > Backup & Restore > Schedule Backup** makes copies by itself, every day at the time you choose. It keeps the last seven versions unless you change that. Choose a folder that isn't on the same disk.

## Restore it, at least once
A backup you've never tested is only a hope. So test it.

1. **Alt Y > Backup & Restore > Restore**.
2. Choose the folder with the backup, then the company and the version.
3. **Ctrl A**.

::: mistake
Restoring an old backup over your real company. If the same company is already in that folder, Tally asks whether to skip or replace it. **Replace** wipes everything you entered since that backup. To practise, first create an empty folder, make it the data path, and restore into that.
:::

::: class
A spare key in your own pocket doesn't help when you lose the trousers. Give it to a neighbour. And try once whether it opens the door.
:::

## Export to Excel
Tally's reports are fixed. In Excel you can sort, colour, filter and draw charts. **Ctrl E** takes any report there.

1. Open the report, for example the Day Book for the month.
2. **Ctrl E**. With **C** (Configure), set **File Format** to Excel (Spreadsheet), and look at the folder where it goes.
3. **E** to export.

If you see an error that the file is already open, close it in Excel and export again.

Now use what you know from the Excel notes: a [PivotTable](/notes/excel/pivottables) for sales by customer, or a [chart](/notes/excel/your-first-chart) for the month. Tally collects, Excel explains.

@art keycaps
{"items":[["Ctrl+E","Export this report"],["Ctrl+P","Print this report, or save it as PDF"],["Ctrl+M","Send it by e-mail"],["Alt+O","Import, for example a bank statement"],["Alt+Y","Data: backup and restore"]]}
Everything that goes in or out of Tally.
@end

Changing a number in the Excel file doesn't change Tally. The file is a photo, not a window. Correct the voucher in Tally and export again.

## Who may see what?
In a real shop, not everyone should see the profit or delete a bill.

- Switch on **User Access Control** (**Alt K**, then the company's settings). Give each person an own name and password.
- Tally has ready **security levels**, such as Owner and Data Entry. You can make your own, for example "types bills, sees no reports".
- **TallyVault** encrypts the whole company. Write the password on paper and put it where the property papers are.

And three habits that cost nothing: don't share one login among four people, don't leave Tally open when you go to lunch, and change the passwords when somebody leaves the job.

## A new financial year
On 1 April you don't need a new company. Press **Alt F2**, set the new period, and go on. The balances move over by themselves: what was the closing balance yesterday is the opening balance today. Income and expenses start at zero.

Bill numbers normally start again at 1. You set that in the voucher type. And take one backup on 31 March that you never overwrite.

### A "stupid" question: my backup is on the same computer. That's all right, isn't it?
If the computer's stolen, the thief has both. One copy on a USB stick at home or in the cloud. And try once to *restore* it. A backup that's never been tested is only a hope.

## Check yourself
::: ask Your backup is on the D: drive of the same computer. What is wrong?
If the computer is stolen, breaks, or gets a virus, both copies are gone. The backup must be on another device, in another place.
:::
::: ask You corrected a wrong amount in the exported Excel file. Is the account right now?
No. Only the file changed. Correct the voucher in Tally.
:::
::: ask Interview: How do you move a company's data to another computer?
Take a backup, carry it to the other computer, and restore it there. Both should use the same release, or the new computer the newer one.
:::

## Practice
::: try Back up Asha Practice to a pen drive. Create an empty folder, restore the company there, and compare the two Trial Balances.
Both must show 1,60,000. Now you know that your backup works, and you know how to do it on the day your hands are shaking.
:::

::: remember
Two copies, two places, and one test. Excel is for looking, Tally is for correcting.
:::
