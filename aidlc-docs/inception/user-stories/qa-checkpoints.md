# QA checkpoints

BMAD agent: Dev

One checkpoint per acceptance criterion, with a value that passes and a value that fails. Together they form the regression suite: one command (`make test`) runs every test before each push, and every fixed bug adds a checkpoint and a test.

| ID | Story | Checkpoint | Passes | Fails | Test |
|---|---|---|---|---|---|
| QA-01 | A1 (AC-A1.1) | The customer is saved and returned with 201 | name and phone given: 201 | phone missing: 422 naming phone | `creates a customer with a name and a phone` |
| QA-02 | A1 (AC-A1.2) | It is refused with 422 naming name | name "Mr Hasan": 201 | name empty: 422 naming name | `rejects a customer without a name with 422 naming name` |
| QA-03 | A1 (AC-A1.3) | The Bangla name is stored exactly (NFC) and returned unchanged | "মোঃ হাসান" returned as sent | any changed character fails | `saves a Bangla customer name unchanged` |
| QA-04 | A2 (AC-A2.1) | The deal is saved with me as salesperson and stage new | valid customer and amount: 201, stage new | deal saved with another salesperson or stage other than new fails | `creates a deal with customer, salesperson and expected amount` |
| QA-05 | A2 (AC-A2.2) | It is refused with 422 naming customer_id | customer_id given: 201 | customer_id missing: 422 naming customer_id | `rejects a deal without a customer with 422 naming customer_id` |
| QA-06 | A2 (AC-A2.3) | It is refused with 422 naming expected_amount | ৳ 1: 201 | ৳ 0: 422 naming expected_amount | `rejects a deal with a zero expected amount` |
| QA-07 | A3 (AC-A3.1) | The lines show ৳ 60,000 and ৳ 3,000 and the total is ৳ 63,000 | 1 sofa + 2 cushions: total ৳ 63,000 | any other total fails | `totals a quotation from price list lines` |
| QA-08 | A3 (AC-A3.2) | The total is computed by the server and is ৳ 63,000 | client total ignored: ৳ 63,000 | total ৳ 1 saved fails | `ignores a total sent by the client` |
| QA-09 | A3 (AC-A3.3) | It is version 1 with status draft | version 1, draft | any other version or status fails | `creates the first quotation as version 1 draft` |
| QA-10 | B1 (AC-B1.1) | It is refused with 422 naming lines[0].quantity | quantity 1: saved | quantity 0: 422 naming lines[0].quantity | `rejects quantity 0 with 422 naming the line` |
| QA-11 | B1 (AC-B1.2) | It is refused with 422 naming the line | quantity 2: saved | quantity 1.5 or -1: 422 | `rejects a non-integer or negative quantity` |
| QA-12 | B1 (AC-B1.3) | It is refused with 422 PRODUCT_INACTIVE naming the line | active product: saved | inactive product: 422 PRODUCT_INACTIVE | `rejects an inactive product` |
| QA-13 | B2 (AC-B2.1) | The quotation still shows ৳ 60,000 and total ৳ 63,000 | after price change: line ৳ 60,000 | line ৳ 65,000 fails | `keeps the quoted price after the price list changes` |
| QA-14 | B2 (AC-B2.2) | That line uses ৳ 65,000 | new line: ৳ 65,000 | new line ৳ 60,000 fails | `uses today's price for a product added to a draft` |
| QA-15 | C1 (AC-C1.1) | Its status is sent, sent_at is set and the deal moves from new to proposal | draft ৳ 63,000: sent, deal proposal | status still draft fails | `sends a draft quotation and moves the deal to proposal` |
| QA-16 | C1 (AC-C1.2) | It is refused with 409 INVALID_TRANSITION | sent to accepted: allowed | draft to accepted: 409 INVALID_TRANSITION | `refuses an invalid transition such as draft to accepted` |
| QA-17 | C2 (AC-C2.1) | It is refused with 409 QUOTATION_LOCKED and nothing changes | draft: lines updated | sent: 409 QUOTATION_LOCKED, lines unchanged | `refuses to edit a sent quotation with 409` |
| QA-18 | C2 (AC-C2.2) | It is refused with 409 QUOTATION_LOCKED | draft: updated | pending_approval or approved: 409 | `refuses to edit a quotation waiting for or holding approval` |
| QA-19 | C3 (AC-C3.1) | Version 2 is a draft copy of version 1's lines at version 1's prices and links to version 1 | v2 draft, same lines and prices | v2 with changed prices fails | `creates version 2 from a sent quotation as a draft copy` |
| QA-20 | C3 (AC-C3.2) | It is version 3 | new version = 3 | new version = 2 fails | `numbers a new version one above the highest version` |
| QA-21 | C3 (AC-C3.3) | It is refused with 409 DEAL_CLOSED | open deal: 201 | won deal: 409 DEAL_CLOSED | `refuses a new version on a closed deal` |
| QA-22 | C4 (AC-C4.1) | It is rejected and the reason is kept | sent: rejected | draft: 409 INVALID_TRANSITION | `records a rejection with a reason` |
| QA-23 | D1 (AC-D1.1) | Only proposal deals are listed | stage=proposal: only proposal deals | any other stage listed fails | `filters deals by stage` |
| QA-24 | D1 (AC-D1.2) | Only that customer's deals are listed | one customer's deals only | other customer listed fails | `filters deals by customer` |
| QA-25 | D1 (AC-D1.3) | That customer's deals are found | q=হাসান: found | not found fails | `finds a deal by a Bangla customer name` |
| QA-26 | D1 (AC-D1.4) | 5 deals are returned and meta.total is 25 | page 2: 5 items, total 25 | per_page 101: 422 | `pages the deal list` |
| QA-27 | D2 (AC-D2.1) | Both are listed newest first with version, status, total and valid until | 2 versions, newest first | missing a version fails | `lists version 1 rejected and version 2 sent` |
| QA-28 | E1 (AC-E1.1) | The answer is 404 | own deal: 200 | other's deal: 404 | `hides another salesperson's deal with 404` |
| QA-29 | E1 (AC-E1.2) | Only mine are listed | own deals only | another's deal listed fails | `lists only the salesperson's own deals` |
| QA-30 | E1 (AC-E1.3) | The answer is 401 | valid token: 200 | no token: 401 | `answers 401 without a valid token` |
| QA-31 | E2 (AC-E2.1) | It is sent without approval | ৳ 1,00,000: sent | ৳ 1,00,000 refused with APPROVAL_REQUIRED fails | `sends a quotation of exactly ৳ 1,00,000 without approval` |
| QA-32 | E2 (AC-E2.2) | It is refused with 409 APPROVAL_REQUIRED and stays draft | ৳ 1,00,000.00: sent | ৳ 1,00,000.01: 409 APPROVAL_REQUIRED | `refuses to send a quotation above ৳ 1,00,000 without approval` |
| QA-33 | E2 (AC-E2.3) | It is pending approval and appears in the director's queue | pending_approval, in queue | not in queue fails | `submits a large quotation to the director's queue` |
| QA-34 | E2 (AC-E2.4) | It is sent | approved then sent | approved quotation refused on send fails | `director approves, then the salesperson sends` |
| QA-35 | E2 (AC-E2.5) | It is draft again and shows the note | note given: draft with note | no note: 422 naming note | `director returns a quotation to draft with a note` |
| QA-36 | E2 (AC-E2.6) | The answer is 403 | director: 200 | salesperson: 403 | `a salesperson cannot approve, 403` |
| QA-37 | F1 (AC-F1.1) | Valid_until is 16 December | valid_until 2026-12-16 | 2026-12-15 or 2026-12-17 fails | `sets valid until to 15 days after the Dhaka send date` |
| QA-38 | F1 (AC-F1.2) | It is accepted | 16 Dec 17:59:59 UTC: accepted | 16 Dec 17:59:59 UTC refused as expired fails | `accepts on the last valid day` |
| QA-39 | F1 (AC-F1.3) | It is refused with 409 QUOTATION_EXPIRED and the quotation is expired | 16 Dec 17:59:59 UTC: accepted | 16 Dec 18:00:00 UTC: 409 QUOTATION_EXPIRED | `refuses acceptance after 15 days as expired` |
| QA-40 | F1 (AC-F1.4) | It shows expired and the change is in the history with actor system | read after expiry: expired, audit actor system | still sent fails | `marks an overdue quotation expired when it is read` |
| QA-41 | F1 (AC-F1.5) | All three are expired | 3 overdue: 3 expired | a valid one expired fails | `daily sweep expires overdue quotations` |
| QA-42 | G1 (AC-G1.1) | Deals_won is 7 and won_total is ৳ 4,20,000 | 7 and ৳ 4,20,000 | any other value fails | `counts deals won this month and their total` |
| QA-43 | G1 (AC-G1.2) | They show 7 of 18 | 7 of 18 | any other ratio fails | `counts accepted of sent quotations` |
| QA-44 | G1 (AC-G1.3) | It counts in December | counted in December | counted in November fails | `uses Dhaka month boundaries` |
| QA-45 | G1 (AC-G1.4) | The answer is 403 | director: 200 | salesperson: 403 | `a salesperson gets 403 for monthly numbers` |
| QA-46 | G1 (AC-G1.5) | It is refused with 422 naming month | 2026-12: 200 | 2026-13: 422 naming month | `rejects an invalid month with 422` |
| QA-47 | H1 (AC-H1.1) | Version 2 is accepted, the deal is won with version 2's total, and version 1 is cancelled | v2 accepted, deal won, v1 cancelled | v1 still sent fails | `accepting makes the deal won and cancels other open quotations` |
| QA-48 | H1 (AC-H1.2) | Version 1 stays rejected | v1 rejected | v1 cancelled fails | `keeps rejected and expired versions unchanged on acceptance` |
| QA-49 | H1 (AC-H1.3) | The quotation, the deal and the other quotations are all unchanged | forced failure: nothing changed | any change kept fails | `rolls back everything when a step of acceptance fails` |
| QA-50 | H1 (AC-H1.4) | Exactly one succeeds and the other is refused with 409 | 1 success, 1 409 | 2 successes fails | `two simultaneous acceptances win only once` |
| QA-51 | H2 (AC-H2.1) | It is refused with 422 WON_ONLY_BY_ACCEPTANCE | stage qualified: 200 | stage won: 422 WON_ONLY_BY_ACCEPTANCE | `refuses to set a deal to won by hand` |
| QA-52 | H2 (AC-H2.2) | It is lost with the reason and the quotation is cancelled | reason given: lost, quotation cancelled | quotation still sent fails | `marks a deal lost with a reason and cancels open quotations` |
| QA-53 | H2 (AC-H2.3) | It is refused with 422 naming reason | reason of 3 characters: lost | reason of 2 characters: 422 naming reason | `refuses lost without a reason` |
| QA-54 | H2 (AC-H2.4) | It is refused with 409 DEAL_CLOSED | open deal: allowed | won deal: 409 DEAL_CLOSED | `refuses to change a closed deal` |
| QA-55 | H3 (AC-H3.1) | It shows the action, the status before and after, the salesperson and the time | 1 event with actor and time | no event fails | `records who and when for every change` |
| QA-56 | H3 (AC-H3.2) | The old and new price are recorded with the director and time | before and after price recorded | price change with no history event fails | `records price changes in the history` |
| QA-57 | H3 (AC-H3.3) | The database refuses | insert: allowed | update or delete: error | `audit rows cannot be updated or deleted` |
| QA-58 | H3 (AC-H3.4) | The events of the deal and its quotations are listed newest first and paged | newest first | oldest first fails | `lists a deal's history newest first` |
| QA-59 | P1 (AC-P1.1) | An access token and a refresh token are returned | right password: 200 with tokens | missing refresh token fails | `signs in with the right password` |
| QA-60 | P1 (AC-P1.2) | The answer is 401 with no hint which part was wrong | right password: 200 | wrong password: 401 | `refuses a wrong password with 401` |
| QA-61 | P1 (AC-P1.3) | The answer is 401 and the token family is revoked | first use: 200 | second use: 401 | `refuses a reused refresh token` |
| QA-62 | P2 (AC-P2.1) | It is listed in the price list | director: 201 | duplicate SKU: 409 | `director adds a product to the price list` |
| QA-63 | P2 (AC-P2.2) | The answer is 403 | director: 200 | salesperson: 403 | `a salesperson cannot change prices, 403` |
| QA-64 | P2 (AC-P2.3) | It is refused with 422 naming unit_price | ৳ 1: 200 | ৳ 0: 422 naming unit_price | `rejects a zero price` |
| QA-65 | P3 (AC-P3.1) | It is problem+json with a stable code and no stack trace | code and message present | stack text present fails | `answers errors as problem+json without a stack trace` |
| QA-66 | P3 (AC-P3.2) | The password and token do not appear in the log | redacted | password in log fails | `never logs passwords or tokens` |
| QA-67 | P4 (AC-P4.1) | The deal shows version 1 sent. (browser) | shown as sent | error shown fails | `salesperson creates and sends a quotation` |
| QA-68 | P4 (AC-P4.2) | I see that it needs approval; after the director approves it on the approvals screen, I can send it. (browser) | approve then send | send without approval fails | `large quotation waits for director approval` |
| QA-69 | P4 (AC-P4.3) | The deal shows Won and the other versions Cancelled. (browser) | Won shown | still open fails | `accepting a quotation shows the deal as won` |
| QA-70 | P4 (AC-P4.4) | I see deals won, the total as ৳ with lakh grouping, and accepted of sent. (browser) | ৳ 4,20,000 format | ৳ 420,000 format fails | `director sees this month's numbers` |
| QA-71 | P4 (AC-P4.5) | Every action can be reached and has a visible label and focus | all reachable | an unlabeled control fails | `every action is reachable by keyboard with a label` |
