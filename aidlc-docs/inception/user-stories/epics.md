# Epics

BMAD agent: PM

9 epics: one per brief ask (01 to 08) plus one platform epic.

## Epic 1

**Epic A: Record deals and quotations**

| | |
|---|---|
| Goal | A deal records its customer, salesperson and expected amount; a quotation lists price-list products with quantities and shows the right total. |
| Brief ask | 01 |
| Requirements | FR-1.1 to FR-1.5; SRS-F01, SRS-F02 |
| Stories | A1 Record a customer, A2 Open a deal, A3 Build a quotation from the price list |

## Epic 2

**Epic B: Prices that stay put**

| | |
|---|---|
| Goal | A quantity is at least 1 and a quotation keeps the price it was made with. |
| Brief ask | 02 |
| Requirements | FR-2.1 to FR-2.3; SRS-F02 to SRS-F04 |
| Stories | B1 Valid quantities only, B2 Keep the quoted price |

## Epic 3

**Epic C: Quotation flow and versions**

| | |
|---|---|
| Goal | A quotation goes Draft, then Sent, then Accepted, Rejected or Expired; a sent quotation is never changed, and a new version is made instead. |
| Brief ask | 03 |
| Requirements | FR-3.1 to FR-3.5; SRS-F05 to SRS-F08, SRS-F21 |
| Stories | C1 Send a quotation, C2 Never change a sent quotation, C3 Make a new version, C4 Record a rejection |

## Epic 4

**Epic D: Find deals and versions**

| | |
|---|---|
| Goal | Deals can be listed by stage and customer, and every version of a deal's quotations can be seen. |
| Brief ask | 04 |
| Requirements | FR-4.1 to FR-4.3; SRS-F09, SRS-F10 |
| Stories | D1 List and search deals, D2 See every version |

## Epic 5

**Epic E: Access and approval**

| | |
|---|---|
| Goal | A salesperson works only on their own deals; a quotation above ৳ 1,00,000 needs the director's approval before it is sent. |
| Brief ask | 05 |
| Requirements | FR-5.1 to FR-5.4; SRS-F11 to SRS-F13 |
| Stories | E1 Only my own deals, E2 Director approval for large quotations |

## Epic 6

**Epic F: Validity and expiry**

| | |
|---|---|
| Goal | A sent quotation is valid for 15 days; after that it is Expired and cannot be accepted. |
| Brief ask | 06 |
| Requirements | FR-6.1 to FR-6.3; SRS-F14, SRS-F15 |
| Stories | F1 Expire quotations after 15 days |

## Epic 7

**Epic G: Monthly numbers**

| | |
|---|---|
| Goal | The director sees the deals won this month, their total, and how many sent quotations were accepted. |
| Brief ask | 07 |
| Requirements | FR-7.1, FR-7.2; SRS-F16 |
| Stories | G1 See this month's real sales |

## Epic 8

**Epic H: Winning, losing and history**

| | |
|---|---|
| Goal | Accepting a quotation makes the deal Won and cancels its other quotations, all at once or not at all; Won is never set by hand; Lost needs a reason; every change is kept with who and when. |
| Brief ask | 08 |
| Requirements | FR-8.1 to FR-8.6; SRS-F17 to SRS-F20 |
| Stories | H1 Win a deal by acceptance, H2 Never Won by hand; Lost with a reason, H3 Keep every change |

## Epic 9

**Epic P: Platform**

| | |
|---|---|
| Goal | Sign-in, roles, screens, Bangla names, errors, time and logs work the same across the product. |
| Brief ask | All |
| Requirements | FR-5.3, FR-9.1 to FR-9.3, NFR-1 to NFR-12; SRS-F12, SRS-F22, SRS-N01 to SRS-N12 |
| Stories | P1 Sign in, P2 Manage the price list, P3 Clear errors and safe logs, P4 Use the screens |
