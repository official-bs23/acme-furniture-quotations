# User stories

BMAD agent: PM

22 stories in 9 epics, each with Given / When / Then acceptance criteria. Every criterion has an ID, a test name that the test will carry, and a QA checkpoint in `qa-checkpoints.md`. Criteria marked (browser) are also checked by Playwright tests in `e2e/`.

Priorities (MoSCoW): Must serves a brief ask or a module rule; Should is a helper. If time runs short, cut in this order: the daily expiry sweep (AC-F1.5; expiry on read stays), returning a quotation with a note (AC-E2.5), extra sort fields.

## Epic A: Record deals and quotations

### Story A1: Record a customer

As a salesperson, I want to add a customer with an English or Bangla name and a phone number, so that I can open deals for them.

- **Priority:** Must
- **Personas:** Salesperson
- **Traceability:** Ask 01; FR-1.2; SRS-F01, SRS-N07

Acceptance criteria:

- **AC-A1.1** Given I am signed in as a salesperson, when I add a customer named "Mr Hasan" with phone 01711000000, then the customer is saved and returned with 201. Test: `creates a customer with a name and a phone`
- **AC-A1.2** Given a customer form without a name, when I save it, then it is refused with 422 naming name. Test: `rejects a customer without a name with 422 naming name`
- **AC-A1.3** Given a customer named "মোঃ হাসান", when I save it, then the Bangla name is stored exactly (NFC) and returned unchanged. Test: `saves a Bangla customer name unchanged`

### Story A2: Open a deal

As a salesperson, I want to open a deal for a customer with an expected amount, so that my pipeline is visible.

- **Priority:** Must
- **Personas:** Salesperson
- **Traceability:** Ask 01; FR-1.1; SRS-F01

Acceptance criteria:

- **AC-A2.1** Given an existing customer, when I open a deal "Sofa set" with expected amount ৳ 80,000, then the deal is saved with me as salesperson and stage new. Test: `creates a deal with customer, salesperson and expected amount`
- **AC-A2.2** Given no customer_id, when I open a deal, then it is refused with 422 naming customer_id. Test: `rejects a deal without a customer with 422 naming customer_id`
- **AC-A2.3** Given an expected amount of 0 or less, when I open a deal, then it is refused with 422 naming expected_amount. Test: `rejects a deal with a zero expected amount`

### Story A3: Build a quotation from the price list

As a salesperson, I want to build a quotation from price-list products and quantities, so that the customer gets a correct total.

- **Priority:** Must
- **Personas:** Salesperson, Customer
- **Traceability:** Ask 01; FR-1.4, FR-1.5; SRS-F02

Acceptance criteria:

- **AC-A3.1** Given a sofa at ৳ 60,000 and a cushion at ৳ 1,500, when I quote 1 sofa and 2 cushions, then the lines show ৳ 60,000 and ৳ 3,000 and the total is ৳ 63,000. Test: `totals a quotation from price list lines`
- **AC-A3.2** Given a request that includes a total of ৳ 1, when the quotation is saved, then the total is computed by the server and is ৳ 63,000. Test: `ignores a total sent by the client`
- **AC-A3.3** Given a new quotation on a deal, when it is created, then it is version 1 with status draft. Test: `creates the first quotation as version 1 draft`

## Epic B: Prices that stay put

### Story B1: Valid quantities only

As a salesperson, I want impossible quantities refused, so that no quotation has a wrong total.

- **Priority:** Must
- **Personas:** Salesperson
- **Traceability:** Ask 02; FR-2.1, FR-2.3; SRS-F03

Acceptance criteria:

- **AC-B1.1** Given a line with quantity 0, when I save the quotation, then it is refused with 422 naming lines[0].quantity. Test: `rejects quantity 0 with 422 naming the line`
- **AC-B1.2** Given a line with quantity 1.5 or -1, when I save the quotation, then it is refused with 422 naming the line. Test: `rejects a non-integer or negative quantity`
- **AC-B1.3** Given a deactivated product, when I add it to a quotation, then it is refused with 422 PRODUCT_INACTIVE naming the line. Test: `rejects an inactive product`

### Story B2: Keep the quoted price

As a customer, I want the price I was quoted to stay the same, so that I can trust the offer.

- **Priority:** Must
- **Personas:** Customer, Salesperson, Director
- **Traceability:** Ask 02; FR-2.2; SRS-F02, SRS-F04

Acceptance criteria:

- **AC-B2.1** Given Mr Hasan's quotation lists the sofa at ৳ 60,000, when the director raises the sofa to ৳ 65,000, then the quotation still shows ৳ 60,000 and total ৳ 63,000. Test: `keeps the quoted price after the price list changes`
- **AC-B2.2** Given the sofa now costs ৳ 65,000, when I add a sofa to a new draft, then that line uses ৳ 65,000. Test: `uses today's price for a product added to a draft`

## Epic C: Quotation flow and versions

### Story C1: Send a quotation

As a salesperson, I want to send a draft quotation, so that the customer has my offer.

- **Priority:** Must
- **Personas:** Salesperson, Customer
- **Traceability:** Ask 03; FR-3.3, FR-3.5; SRS-F05, SRS-F08

Acceptance criteria:

- **AC-C1.1** Given a draft of ৳ 63,000, when I send it, then its status is sent, sent_at is set and the deal moves from new to proposal. Test: `sends a draft quotation and moves the deal to proposal`
- **AC-C1.2** Given a draft, when I try to mark it accepted directly, then it is refused with 409 INVALID_TRANSITION. Test: `refuses an invalid transition such as draft to accepted`

### Story C2: Never change a sent quotation

As a director, I want sent quotations locked, so that a customer's offer is never changed after they have seen it.

- **Priority:** Must
- **Personas:** Director, Customer
- **Traceability:** Ask 03; FR-3.2; SRS-F06

Acceptance criteria:

- **AC-C2.1** Given a sent quotation, when I change its lines, then it is refused with 409 QUOTATION_LOCKED and nothing changes. Test: `refuses to edit a sent quotation with 409`
- **AC-C2.2** Given a quotation pending approval or approved, when I change its lines, then it is refused with 409 QUOTATION_LOCKED. Test: `refuses to edit a quotation waiting for or holding approval`

### Story C3: Make a new version

As a salesperson, I want to make a new version from an earlier one, so that I can change the offer without hiding the old one.

- **Priority:** Must
- **Personas:** Salesperson, Customer
- **Traceability:** Ask 03; FR-3.4; SRS-F07

Acceptance criteria:

- **AC-C3.1** Given version 1 is sent, when I make a new version, then version 2 is a draft copy of version 1's lines at version 1's prices and links to version 1. Test: `creates version 2 from a sent quotation as a draft copy`
- **AC-C3.2** Given version 2 exists, when I make another version from version 1, then it is version 3. Test: `numbers a new version one above the highest version`
- **AC-C3.3** Given a Won or Lost deal, when I make a new version, then it is refused with 409 DEAL_CLOSED. Test: `refuses a new version on a closed deal`

### Story C4: Record a rejection

As a salesperson, I want to record that the customer rejected a quotation, so that the deal shows the true state.

- **Priority:** Must
- **Personas:** Salesperson
- **Traceability:** Ask 03; FR-3.3; SRS-F21

Acceptance criteria:

- **AC-C4.1** Given a sent quotation, when I record the customer's rejection with reason "Too costly", then it is rejected and the reason is kept. Test: `records a rejection with a reason`

## Epic D: Find deals and versions

### Story D1: List and search deals

As a salesperson, I want to list my deals by stage and customer and search them, so that I know what to work on next.

- **Priority:** Must
- **Personas:** Salesperson, Director
- **Traceability:** Ask 04; FR-4.1; SRS-F09, SRS-N03

Acceptance criteria:

- **AC-D1.1** Given deals in stages new and proposal, when I filter by stage=proposal, then only proposal deals are listed. Test: `filters deals by stage`
- **AC-D1.2** Given deals for two customers, when I filter by customer_id, then only that customer's deals are listed. Test: `filters deals by customer`
- **AC-D1.3** Given a customer named "মোঃ হাসান", when I search q=হাসান, then that customer's deals are found. Test: `finds a deal by a Bangla customer name`
- **AC-D1.4** Given 25 deals, when I ask for page 2 with per_page 20, then 5 deals are returned and meta.total is 25. Test: `pages the deal list`

### Story D2: See every version

As a salesperson, I want to see every version of a deal's quotations, so that I can follow the negotiation.

- **Priority:** Must
- **Personas:** Salesperson, Director
- **Traceability:** Ask 04; FR-4.2; SRS-F10

Acceptance criteria:

- **AC-D2.1** Given version 1 rejected and version 2 sent, when I open the deal's quotations, then both are listed newest first with version, status, total and valid until. Test: `lists version 1 rejected and version 2 sent`

## Epic E: Access and approval

### Story E1: Only my own deals

As a salesperson, I want only my own deals to be visible and changeable by me, so that each customer has one clear owner.

- **Priority:** Must
- **Personas:** Salesperson
- **Traceability:** Ask 05; FR-5.1, FR-5.3; SRS-F11, SRS-F12

Acceptance criteria:

- **AC-E1.1** Given a deal owned by another salesperson, when I open it, change it or open its quotations or history, then the answer is 404. Test: `hides another salesperson's deal with 404`
- **AC-E1.2** Given deals of two salespeople, when I list deals, then only mine are listed. Test: `lists only the salesperson's own deals`
- **AC-E1.3** Given no token or an expired token, when I call any deal endpoint, then the answer is 401. Test: `answers 401 without a valid token`

### Story E2: Director approval for large quotations

As a director, I want to approve every quotation above ৳ 1,00,000 before it is sent, so that no large offer leaves without my knowledge.

- **Priority:** Must
- **Personas:** Director, Salesperson
- **Traceability:** Ask 05; FR-5.4; SRS-F13

Acceptance criteria:

- **AC-E2.1** Given a draft of exactly ৳ 1,00,000, when I send it, then it is sent without approval. Test: `sends a quotation of exactly ৳ 1,00,000 without approval`
- **AC-E2.2** Given a draft of ৳ 1,20,000, when I send it, then it is refused with 409 APPROVAL_REQUIRED and stays draft. Test: `refuses to send a quotation above ৳ 1,00,000 without approval`
- **AC-E2.3** Given a draft of ৳ 1,20,000, when I submit it, then it is pending approval and appears in the director's queue. Test: `submits a large quotation to the director's queue`
- **AC-E2.4** Given a pending quotation, when the director approves it and I send it, then it is sent. Test: `director approves, then the salesperson sends`
- **AC-E2.5** Given a pending quotation, when the director returns it with the note "Check the table price", then it is draft again and shows the note. Test: `director returns a quotation to draft with a note`
- **AC-E2.6** Given I am a salesperson, when I call approve, then the answer is 403. Test: `a salesperson cannot approve, 403`

## Epic F: Validity and expiry

### Story F1: Expire quotations after 15 days

As a director, I want sent quotations to lapse after 15 days, so that old prices cannot be accepted.

- **Priority:** Must
- **Personas:** Director, Salesperson, Customer
- **Traceability:** Ask 06; FR-6.1 to FR-6.3; SRS-F14, SRS-F15

Acceptance criteria:

- **AC-F1.1** Given a quotation sent on 1 December (Dhaka), when it is sent, then valid_until is 16 December. Test: `sets valid until to 15 days after the Dhaka send date`
- **AC-F1.2** Given a quotation sent on 1 December, when Mr Hasan accepts on 16 December at 23:59 Dhaka (17:59 UTC), then it is accepted. Test: `accepts on the last valid day`
- **AC-F1.3** Given a quotation sent on 1 December, when Mr Hasan tries to accept on 17 December at 00:00 Dhaka (16 December 18:00 UTC), then it is refused with 409 QUOTATION_EXPIRED and the quotation is expired. Test: `refuses acceptance after 15 days as expired`
- **AC-F1.4** Given a sent quotation past its last day, when anyone opens it, then it shows expired and the change is in the history with actor system. Test: `marks an overdue quotation expired when it is read`
- **AC-F1.5** Given three overdue sent quotations, when the daily sweep runs at 00:05 Dhaka, then all three are expired. Test: `daily sweep expires overdue quotations`

## Epic G: Monthly numbers

### Story G1: See this month's real sales

As a director, I want this month's deals won, their total and how many sent quotations were accepted, so that I know what was really sold.

- **Priority:** Must
- **Personas:** Director
- **Traceability:** Ask 07; FR-7.1, FR-7.2; SRS-F16

Acceptance criteria:

- **AC-G1.1** Given 7 deals won in December totalling ৳ 4,20,000, when I open the monthly numbers for 2026-12, then deals_won is 7 and won_total is ৳ 4,20,000. Test: `counts deals won this month and their total`
- **AC-G1.2** Given 18 quotations sent in December and 7 accepted in December, when I open the monthly numbers, then they show 7 of 18. Test: `counts accepted of sent quotations`
- **AC-G1.3** Given a deal won at 30 November 18:30 UTC (1 December 00:30 Dhaka), when I open December, then it counts in December. Test: `uses Dhaka month boundaries`
- **AC-G1.4** Given I am a salesperson, when I open the monthly numbers, then the answer is 403. Test: `a salesperson gets 403 for monthly numbers`
- **AC-G1.5** Given month=2026-13, when I open the monthly numbers, then it is refused with 422 naming month. Test: `rejects an invalid month with 422`

## Epic H: Winning, losing and history

### Story H1: Win a deal by acceptance

As a salesperson, I want to record the customer's acceptance, so that the deal becomes Won with the right amount.

- **Priority:** Must
- **Personas:** Salesperson, Director
- **Traceability:** Ask 08; FR-8.1, FR-8.2; SRS-F17

Acceptance criteria:

- **AC-H1.1** Given version 1 sent and version 2 sent, when Mr Hasan accepts version 2, then version 2 is accepted, the deal is won with version 2's total, and version 1 is cancelled. Test: `accepting makes the deal won and cancels other open quotations`
- **AC-H1.2** Given a rejected version 1, when version 2 is accepted, then version 1 stays rejected. Test: `keeps rejected and expired versions unchanged on acceptance`
- **AC-H1.3** Given a failure is forced after the quotation is marked accepted, when acceptance runs, then the quotation, the deal and the other quotations are all unchanged. Test: `rolls back everything when a step of acceptance fails`
- **AC-H1.4** Given two sent versions, when both are accepted at the same time, then exactly one succeeds and the other is refused with 409. Test: `two simultaneous acceptances win only once`

### Story H2: Never Won by hand; Lost with a reason

As a director, I want Won to come only from acceptance and Lost to carry a reason, so that the numbers are true.

- **Priority:** Must
- **Personas:** Director, Salesperson
- **Traceability:** Ask 08; FR-8.3, FR-8.4; SRS-F18, SRS-F19

Acceptance criteria:

- **AC-H2.1** Given an open deal, when I set its stage to won, then it is refused with 422 WON_ONLY_BY_ACCEPTANCE. Test: `refuses to set a deal to won by hand`
- **AC-H2.2** Given an open deal with a sent quotation, when I mark it lost with reason "Bought elsewhere", then it is lost with the reason and the quotation is cancelled. Test: `marks a deal lost with a reason and cancels open quotations`
- **AC-H2.3** Given an open deal, when I mark it lost without a reason or with 2 characters, then it is refused with 422 naming reason. Test: `refuses lost without a reason`
- **AC-H2.4** Given a won deal, when I mark it lost or change its stage, then it is refused with 409 DEAL_CLOSED. Test: `refuses to change a closed deal`

### Story H3: Keep every change

As a director, I want every change kept with who and when, so that I can see how each deal was handled.

- **Priority:** Must
- **Personas:** Director, Salesperson
- **Traceability:** Ask 08; FR-8.5, FR-8.6; SRS-F20

Acceptance criteria:

- **AC-H3.1** Given a salesperson sends a quotation, when the history is read, then it shows the action, the status before and after, the salesperson and the time. Test: `records who and when for every change`
- **AC-H3.2** Given the director changes a product price, when the history is read, then the old and new price are recorded with the director and time. Test: `records price changes in the history`
- **AC-H3.3** Given an audit row, when anyone tries to update or delete it in the database, then the database refuses. Test: `audit rows cannot be updated or deleted`
- **AC-H3.4** Given a deal with changes, when I open its history, then the events of the deal and its quotations are listed newest first and paged. Test: `lists a deal's history newest first`

## Epic P: Platform

### Story P1: Sign in

As a salesperson or director, I want to sign in with my email and password, so that I see only what my role allows.

- **Priority:** Must
- **Personas:** Salesperson, Director
- **Traceability:** FR-5.3; SRS-F12; security

Acceptance criteria:

- **AC-P1.1** Given a seeded salesperson, when they sign in with the right password, then an access token and a refresh token are returned. Test: `signs in with the right password`
- **AC-P1.2** Given a wrong password, when they sign in, then the answer is 401 with no hint which part was wrong. Test: `refuses a wrong password with 401`
- **AC-P1.3** Given a refresh token that was already used, when it is used again, then the answer is 401 and the token family is revoked. Test: `refuses a reused refresh token`

### Story P2: Manage the price list

As a director, I want to add products, change prices and deactivate products, so that salespeople quote the right prices.

- **Priority:** Must
- **Personas:** Director, Salesperson
- **Traceability:** FR-1.3, FR-5.2; SRS-F04

Acceptance criteria:

- **AC-P2.1** Given I am the director, when I add a product with SKU SOF-001 and price ৳ 60,000, then it is listed in the price list. Test: `director adds a product to the price list`
- **AC-P2.2** Given I am a salesperson, when I change a product's price, then the answer is 403. Test: `a salesperson cannot change prices, 403`
- **AC-P2.3** Given a price of 0, when the director saves it, then it is refused with 422 naming unit_price. Test: `rejects a zero price`

### Story P3: Clear errors and safe logs

As a salesperson, I want clear error messages and the system to protect my data, so that I know what to fix and nothing leaks.

- **Priority:** Must
- **Personas:** Salesperson, Director
- **Traceability:** NFR-1, NFR-5; SRS-N01, SRS-N02, SRS-N06

Acceptance criteria:

- **AC-P3.1** Given any refused request, when the error is returned, then it is problem+json with a stable code and no stack trace. Test: `answers errors as problem+json without a stack trace`
- **AC-P3.2** Given a sign-in, when it is logged, then the password and token do not appear in the log. Test: `never logs passwords or tokens`

### Story P4: Use the screens

As a salesperson or director, I want simple screens for my daily work, so that I do not need the API directly.

- **Priority:** Must
- **Personas:** Salesperson, Director
- **Traceability:** FR-9.1 to FR-9.3; SRS-F22, SRS-N12

Acceptance criteria:

- **AC-P4.1** Given I am a salesperson, when I create a deal, build a quotation and send it on the screen, then the deal shows version 1 sent. (browser) Test: `salesperson creates and sends a quotation`
- **AC-P4.2** Given a ৳ 1,20,000 draft, when I try to send it on the screen, then I see that it needs approval; after the director approves it on the approvals screen, I can send it. (browser) Test: `large quotation waits for director approval`
- **AC-P4.3** Given a sent quotation, when I record the customer's acceptance on the screen, then the deal shows Won and the other versions Cancelled. (browser) Test: `accepting a quotation shows the deal as won`
- **AC-P4.4** Given I am the director, when I open the monthly numbers screen, then I see deals won, the total as ৳ with lakh grouping, and accepted of sent. (browser) Test: `director sees this month's numbers`
- **AC-P4.5** Given any screen, when I use only the keyboard, then every action can be reached and has a visible label and focus. Test: `every action is reachable by keyboard with a label`

## Coverage check

| Brief ask | Stories |
|---|---|
| 01 | A1, A2, A3 |
| 02 | B1, B2 |
| 03 | C1, C2, C3, C4 |
| 04 | D1, D2 |
| 05 | E1, E2 |
| 06 | F1 |
| 07 | G1 |
| 08 | H1, H2, H3 |
| All | P1, P2, P3, P4 |
