# Vouchers: Contra F4 and Payment F5
part: Vouchers
> A voucher is one entry. Start with the two that move your own money and send it out.
---
## What a voucher is
On paper, a **voucher** is a slip that proves why money moved. In Tally it's the screen where you type one entry. There are different kinds, and each has its own key, because a payment asks for other things than a bill.

@art keycaps
{"items":[["F4","Contra: between our own cash and bank"],["F5","Payment: money goes out"],["F6","Receipt: money comes in"],["F7","Journal: no money moves"],["F8","Sales"],["F9","Purchase"]]}
The six keys of every working day. Say them once in order: own, out, in, none, sell, buy.
@end

To begin, choose **Vouchers** at the Gateway, or press **Alt G** and choose **Create Voucher**. Then press the key of the kind you want.

## Which one do I need?
@art flow
{"items":[["Did cash or bank money move?","No: Journal, Sales or Purchase"],["Did it only change place?","Cash to bank or back: Contra F4"],["Did it leave us?","Payment F5"],["Did it come to us?","Receipt F6"]]}
Ask in this order, and you'll choose the right key every time.
@end

## The date first
Look at the date at the top of the voucher. Tally doesn't take today's date. It keeps the date you used last. Press **F2** and type the right one.

In Educational Mode type `1-7-2026`, `2-7-2026` or `31-7-2026`.

## Contra: from one pocket to the other
Asha takes 60,000 from the cash box to the bank. Nobody paid her and she paid nobody. Her own money changed its place. That is a **contra**.

1. Press **F4**. Set the date with **F2**: 1-7-2026.
2. **Account:** Bank. In a contra, this is where the money *arrives*.
3. **Particulars:** Cash. This is where it comes *from*.
4. **Amount:** 60000. Don't type commas.
5. **Narration:** Cash put in the bank.
6. **Ctrl A**.

@art entry
{"kind":"What Tally writes: Contra","day":"1 July 2026","rows":[["Bank",60000,0],["Cash",0,60000]]}
The bank grew, the cash box shrank.
@end

Taking money out at the ATM is a contra too: Account is Cash, Particulars is Bank. So is a transfer between two bank accounts of the same shop.

## Payment: money leaves
Rent, salary, a supplier, the electricity bill, a rack. If money leaves the shop, it's a **payment**.

1. Press **F5**. Date: 2-7-2026.
2. **Account:** Cash. This asks: *from which pocket do you pay?*
3. **Particulars:** Rent. This asks: *what for, or to whom?*
4. **Amount:** 5000.
5. **Narration:** Shop rent for July.
6. **Ctrl A**.

@art entry
{"kind":"What Tally writes: Payment","day":"2 July 2026","rows":[["Rent",5000,0],["Cash",0,5000]]}
You typed only one amount. Tally put it on both sides.
@end

Did you notice? You never typed the words debit or credit. In a payment, the pocket always loses, so Tally knows that Account is the credit side. But *you* chose the ledgers, and that's where your knowledge sits.

### One payment, several reasons
The same evening Asha paid for tea and for cleaning from the same box? Put both under Particulars, one below the other, each with its amount. One voucher, one total.

### Paying a supplier
On 31 July Asha pays Gupta Traders 20,000 from the bank. Account: Bank. Particulars: **Gupta Traders**, not Purchases. When the pocket is a bank, Tally asks for details: cheque, NEFT, UPI, and the number and date. Fill them in. You'll need them when you [match the bank](/notes/tally/bank-reconciliation).

## A good narration
The **narration** is the line at the bottom. It is for you, in March, when somebody asks.

| Bad | Good |
|---|---|
| paid | Shop rent for July, to Mr. Verma |
| gupta | Part of bill GT/77, cheque 000214 |
| misc | Tea for the stock-taking, 6 people |

::: mistake
Using Payment for a cash deposit, because money "goes out" of the cash box. The money is still ours, so it's a Contra. Ask: is the shop poorer now? If not, it wasn't a payment.
:::

::: class
Moving money from your left pocket to your right pocket: contra. Buying a samosa: payment. Papa gives you money: receipt. Promising to pay for the samosa tomorrow: journal. You've been doing vouchers since class 3.
:::

### A "stupid" question: I took money from the bank. Isn't that a receipt?
It *feels* like one. But the shop has just as much as before, only in a different pocket. From pocket to pocket: Contra. Only when it comes from outside is it a Receipt.

## Check yourself
::: ask Which key: ATM withdrawal for the shop, electricity bill by UPI, rack for cash, cash from the bank to a second bank account of the shop?
F4, F5, F5, F4.
:::
::: ask In a payment voucher, what stands in "Account"?
The cash or bank ledger that the money leaves.
:::
::: ask Interview: When do you use a contra voucher?
When money moves between cash and bank, or between two banks of the same business. Only cash and bank ledgers take part.
:::

## Practice
::: try In Asha Practice enter all contra and payment vouchers of July: the bank deposit, the rack, the rent, Gupta's 20,000, the salary and the drawings.
One contra and five payments. The rack: Cash and Furniture, 12,000, on the 1st. Salary 4,000 and Drawings 3,000 from cash, and Gupta 20,000 from the bank, all on the 31st. Tally may warn you that the cash is negative, because Asha's own 1,00,000 isn't entered yet. That's the first line of the next chapter.
:::

::: remember
Contra: own pocket to own pocket. Payment: money leaves. First the date, then the pocket, then the reason.
:::
