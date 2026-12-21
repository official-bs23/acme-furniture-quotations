# Business Requirements Document (BRD)

BMAD agent: Analyst

## Business problem

Acme Furniture sells sofas, dining sets, beds and other furniture through a team of salespeople led by a sales director. Every sale starts with a price offer (a quotation) to the customer. Three problems hurt the business today:

1. **Won deals that never buy.** Salespeople mark a deal Won as soon as the customer sounds happy. Many of those customers never buy, so the sales figures are wrong and the director cannot plan.
2. **Prices that move.** Prices are changed after the customer has seen them. Customers feel cheated, and nobody can tell which price was really offered.
3. **Large offers nobody approved.** Large offers go out without the director knowing, so the company commits to prices and terms it has not checked.

The director wants a deal to count as Won only when the customer accepts a quotation, wants to approve the large ones, and wants to see what was really sold this month.

## Business goals

| ID | Goal |
|---|---|
| BG-1 | Sales figures are true: a deal is Won only through an accepted quotation. |
| BG-2 | A customer always sees the same price for the same offer; a changed offer is a new, visible version. |
| BG-3 | No quotation above ৳ 1,00,000 reaches a customer without the director's approval. |
| BG-4 | Offers do not stay open for ever: a quotation lapses after 15 days. |
| BG-5 | The director sees each month's real sales and how many offers turned into sales. |
| BG-6 | Every change can be traced to a person and a time. |

## Stakeholders

| Stakeholder | Interest |
|---|---|
| Sales director | Approves large offers, sees true monthly numbers, manages the price list |
| Salespeople | Record deals and customers, build and send quotations, record the customer's answer |
| Customers (e.g. Mr Hasan) | Receive clear, stable offers; do not use the system directly |
| Company management | Relies on the director's numbers for planning |
| Course trainer (checker) | Reviews the repository, runs the tests and the app |

## Scope

- Customers, a price list, deals and quotations with lines and totals.
- The quotation flow from Draft to Sent to Accepted, Rejected or Expired, with versions and a director approval step for large totals.
- Access rules: salespeople on their own deals; the director across all deals.
- A 15-day validity for sent quotations, judged in Dhaka time.
- Monthly numbers for the director.
- All-or-nothing acceptance that wins the deal and cancels the other quotations; Lost with a reason; full change history.
- A REST API, a PostgreSQL database and a simple web screen, with automated tests including browser tests.

## Out of scope

Invoices, payments, delivery, stock, discounts and taxes. Customers do not sign in; quotations are not emailed or exported to PDF by the system.

## Success measures

| ID | Measure | Target |
|---|---|---|
| SM-1 | Deals marked Won without an accepted quotation | 0 (the system refuses it) |
| SM-2 | Quotation lines whose price changed after the quotation was made | 0 |
| SM-3 | Quotations above ৳ 1,00,000 sent without approval | 0 |
| SM-4 | Quotations accepted after their 15 days | 0 |
| SM-5 | Monthly numbers match a hand count of the seed data | Exactly |
| SM-6 | Changes without a recorded person and time | 0 |
| SM-7 | Automated tests for every rule in this document | All pass on a fresh clone |

## Business rules

| ID | Rule | Example |
|---|---|---|
| BR-1 | A quotation's total is the sum of unit price × quantity over its lines. | One sofa ৳ 60,000 and two cushions ৳ 1,500 each: ৳ 63,000. |
| BR-2 | A quantity is at least 1. | Quantity 0 is refused. |
| BR-3 | A quotation keeps the price it was made with. | The sofa rises to ৳ 65,000; the quotation still says ৳ 60,000. |
| BR-4 | A quotation goes Draft, then Sent, then Accepted, Rejected or Expired. A sent quotation is never changed; a new version is made. | Too costly: version 2 with a smaller sofa for ৳ 48,000. |
| BR-5 | A salesperson works only on their own deals. | Another salesperson's deal is invisible to them. |
| BR-6 | A quotation above ৳ 1,00,000 needs the director's approval before it is sent. | A ৳ 1,20,000 dining set waits for the director. |
| BR-7 | A sent quotation is valid for 15 days; after that it is Expired and cannot be accepted. | Sent 1 December; accepting on 17 December is refused. |
| BR-8 | Accepting a quotation makes the deal Won and cancels its other quotations, all at once or not at all. | Mr Hasan accepts version 2; the deal is Won, version 1 is cancelled. |
| BR-9 | A deal is never marked Won by hand; Lost with a reason is allowed. | "Customer bought elsewhere". |
| BR-10 | Every change is kept with who and when. | The history shows who sent version 2 and when. |
| BR-11 | Dates and months are judged in Dhaka time. | A quotation sent at 23:30 on 1 December in Dhaka counts as sent on 1 December. |

## Assumptions and constraints

- The salesperson records the customer's acceptance or rejection; customers do not sign in.
- "Above ৳ 1,00,000" means strictly more than ৳ 1,00,000.
- "15 days" means calendar days, counted from the Dhaka date the quotation was sent.
- Prices are in Bangladeshi taka; there is no other currency.
- No detailed specification was available; choices the brief leaves open are recorded in the SRS with their reasons.
- No CRM-specific common rules were provided, so the module common rules of the course (Dhaka time, own-record visibility, Bangla support, testing and hand-in rules) are applied.
- The hand-in deadline (20 December 2026) has passed; the work is delivered late.
