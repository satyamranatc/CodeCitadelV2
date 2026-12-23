# Receipt F6 and Journal F7
part: Vouchers
> Money that comes in, and entries where no money moves at all.
---
## Receipt: money comes in
A customer pays, the bank gives interest, the owner puts in capital, a loan arrives. All of these are **receipts**.

The form is the mirror of a payment. **Account** is the pocket that *gets* the money. **Particulars** is who or what it came from.

1. Press **F6**. Date: 1-7-2026.
2. **Account:** Cash.
3. **Particulars:** Asha's Capital.
4. **Amount:** 100000.
5. **Narration:** Asha's savings, to start the shop.
6. **Ctrl A**.

@art entry
{"kind":"What Tally writes: Receipt","day":"1 July 2026","rows":[["Cash",100000,0],["Asha's Capital",0,100000]]}
In a receipt the pocket is debited, because something came in.
@end

Now the same for Sunrise School. On 31 July they send 10,000 to the bank. Account: Bank. Particulars: **Sunrise School**. Not Sales! The sale was entered on the day the goods left. Today they only pay what they owe.

@art taccounts
{"items":[{"name":"Sunrise School","left":[["Sales, 2 July",15000]],"right":[["Bank, 31 July",10000]]}]}
The receipt lands on the right side of their page. 5,000 is still open.
@end

::: mistake
Booking a customer's payment as Sales. Then the shop sold the goods twice, the profit is too high, and the customer still seems to owe everything. It's the most common mistake of the first month, and the reports show no error.
:::

### What if the cheque comes back?
The bank couldn't collect it: the cheque **bounced**. The receipt was wrong, so you turn it round: a **payment** voucher with Bank as the account and Sunrise School under Particulars. Now they owe you again. If the bank charges you for it, that is a second payment, to Bank charges.

## Journal: nothing moves, but something is true
Some facts matter although no cash moves. For these there's the **journal** voucher, **F7**. Neither cash nor bank belongs in it.

Asha will meet four of them.

@art family
{"items":[["Due, not paid","The helper worked in December, and is paid in January","Salary and Salary payable",""],["Wearing out","The rack is a little older each month","Depreciation and Furniture",""],["Moving a mistake","Tea was written as Rent","Tea and Rent",""],["Tax to pay","GST collected, less GST paid","The tax ledgers",""]]}
The four usual reasons for a journal voucher in a small shop.
@end

### Salary that is due
The helper worked all December but gets the 9,000 on 2 January. December's work is December's cost. So on 31 December:

1. Press **F7**. Date: 31-12-2026.
2. First line, debit: **Salary**, 9000.
3. Second line, credit: **Salary payable**, 9000. Create it with **Alt C**, under **Current Liabilities** or its sub-group **Provisions**.
4. Narration, then **Ctrl A**.

@art entry
{"kind":"What Tally writes: Journal","day":"31 December 2026","rows":[["Salary",9000,0],["Salary payable",0,9000]]}
The cost is written now. The debt waits on the page Salary payable.
@end

On 2 January a payment voucher empties it: Bank, and under Particulars *Salary payable*. Not Salary again.

A cost that is due but not yet paid is called an **outstanding expense**. The other way round, rent paid in December for January, is a **prepaid expense**, and it's an asset until January comes.

### Depreciation
A rack for 12,000 won't last forever. Each year it loses some value, and this loss is a cost. It's called **depreciation**. Nobody pays it to anyone. That's why it needs a journal.

Say the rate is 10% a year. For one year that is 1,200, and for one month 100.

@art entry
{"kind":"One month on a rack of 12,000, at 10% a year","day":"for one month","rows":[["Depreciation",100,0],["Furniture",0,100]]}
Depreciation is an indirect expense. Furniture shrinks a little.
@end

Which rate to use isn't your choice. Tax law and company law have their own tables, and an accountant knows which one applies. Most small shops enter it once a year.

## In a journal you must know Dr and Cr
Payment and receipt hide the two words. The journal shows them. Here Tally can't help you, because it doesn't know which side is meant. This is where your golden rules earn their salary.

::: class
In a race on a bicycle with side wheels, everyone looks good. Contra, payment and receipt have side wheels. The journal takes them off.
:::

### A "stupid" question: why do I need a journal if no money moves?
Because something still happens. The rack gets older. The salary for March is due, and you pay it in April. Whoever only writes down cash tells half the story.

## Check yourself
::: ask Which voucher: interest from the bank, a loan arrives in the bank, furniture bought on credit, a customer pays in cash?
F6, F6, F7, F6. Furniture on credit is a journal, because no money moved and it isn't goods for sale. In many offices F9 is used for it too.
:::
::: ask Tea for 600 was entered under Rent. Write the journal that corrects it.
Debit Tea and cleaning 600, credit Rent 600. Or open the old voucher and choose the right ledger, if your office allows changing old entries.
:::
::: ask Interview: Give three examples of a journal voucher.
Depreciation, an outstanding expense such as salary payable, and a correction between two ledgers.
:::

## Practice
::: try In Asha Practice, enter the two receipts of July: Asha's capital on the 1st, and the 10,000 from Sunrise School on the 31st.
Sunrise School will show a credit balance for the moment, as if they had paid too much. The sale is missing, and it comes in the next chapter. This is how a real office feels too: entries don't always arrive in order.
:::

::: remember
Receipt: the pocket gets it. Journal: no pocket at all. And a payment from a customer is never a sale.
:::
