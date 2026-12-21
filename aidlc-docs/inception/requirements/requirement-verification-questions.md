# Requirements Clarification Questions

Project: Quotations (project-3), Acme Furniture.

Please answer every question by putting a letter after its [Answer]: tag. Choose X and describe your answer if no option fits.

The recommended option is already filled in for each question, based on the brief and the plan made before the workflow started. Confirm them or change any letter before requirements are written.

## Question 1
What stages does a deal go through?

A) New, Qualified, Proposal, then Won or Lost. The salesperson moves between the open stages by hand; sending a quotation moves the deal to Proposal; Won happens only when a quotation is accepted; Lost is set by hand with a reason. Won and Lost are final

B) Open, then Won or Lost only

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 2
What statuses can a quotation have?

A) Draft, Pending approval, Approved, Sent, Accepted, Rejected, Expired, Cancelled. Only Draft can be edited

B) Draft, Sent, Accepted, Rejected, Expired only, with approval kept as a separate flag

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 3
Which quotations need the director's approval?

A) Those with a total strictly above ৳ 1,00,000; exactly ৳ 1,00,000 needs none. The approval belongs to that exact version, and the director can approve it or return it to Draft with a note

B) Those with a total of ৳ 1,00,000 or more

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 4
How long is a sent quotation valid?

A) Through the end of the 15th calendar day after the Dhaka date it was sent (sent 1 December: valid through 16 December, refused on 17 December)

B) 15 working days (Friday and Saturday not counted)

C) Exactly 15 x 24 hours from the moment it was sent

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 5
When does a quotation become Expired?

A) On any read or action after its last valid day (in the same transaction, recorded with the actor system), plus a daily sweep at 00:05 Dhaka time

B) Only through a daily job

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 6
What does a new version contain?

A) A Draft copy of the previous version's lines at the previous version's prices; products added afterwards use today's price-list price. The version number is the highest version of the deal plus one

B) A Draft copy with every price refreshed from today's price list

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 7
Can a deal have more than one live quotation?

A) Yes. When one is accepted, every other quotation of the deal that is Draft, Pending approval, Approved or Sent becomes Cancelled; Rejected and Expired ones keep their status

B) No. Sending a new version cancels the previous Sent one at once

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 8
Who records the customer's answer (accept or reject)?

A) The deal's salesperson, in the app; customers do not sign in (a customer portal is out of scope)

B) A public link the customer opens

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 9
What does accepting a quotation do?

A) In one transaction with a lock on the deal: the quotation becomes Accepted, the deal becomes Won with the quotation's total and the time, the other open quotations become Cancelled, and every change is written to the history. If any step fails, nothing changes

B) The quotation becomes Accepted; the deal is updated by a later job

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 10
How is a deal marked Lost?

A) By its salesperson with a reason of 3 to 500 characters; its open quotations become Cancelled; a Won deal cannot be marked Lost

B) By the director only

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 11
How are the director's monthly numbers counted?

A) By Dhaka calendar month: deals won = deals whose won time falls in the month; total = the sum of their accepted quotation totals; accepted of sent = quotations accepted in the month out of quotations sent in the month. Any past month can be chosen

B) Accepted of sent counts only quotations both sent and accepted in the same month

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 12
Who manages the price list?

A) The director adds products, changes prices and deactivates products; salespeople can only read it. Every price change is kept in the history

B) Both roles can change prices

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 13
Who can see what?

A) A salesperson sees and works on only their own deals and their quotations (another salesperson's deal answers 404); the director can read every deal, approve or return quotations, manage the price list and see the monthly numbers. A wrong role answers 403; no sign-in answers 401

B) The director can also edit any salesperson's deals

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 14
Who can see customers?

A) Customers are shared reference data that both roles can read and salespeople can create; deals stay private to their salesperson

B) Each customer belongs to one salesperson

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 15
How is money stored and shown?

A) As whole poisha (1 taka = 100 poisha) in the database and the code; as a decimal string with currency BDT in the API; on screen as ৳ with South Asian grouping (৳ 1,20,000)

B) As a decimal number with two places everywhere

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 16
How is every change kept?

A) An append-only audit table (what, before, after, who, when) written in the same transaction as each change; the database refuses updates and deletes on it; each deal has a history view

B) Created and updated columns on each table only

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 17
Do Bangla names need to work?

A) Yes. Customer and product names may be in Bangla, are stored as UTF-8 normalised to NFC, and search finds them in Bangla or English (HR module common rule applied because no CRM rules were given)

B) English only

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 18
Which stack is used?

A) api/: TypeScript, NestJS 11, Drizzle, PostgreSQL 17; web/: React with Vite; e2e/: Playwright

B) One Next.js app for both API and screens

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 19
How does sign-in work?

A) Email and password (argon2id hashes), a short-lived JWT access token and a rotating refresh token

B) Sessions with cookies

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 20
How must the tests run for the checker?

A) On a fresh clone with no .env, no Docker and no database server: make install, then make test runs API tests on in-process PostgreSQL (PGlite) with coverage of 80% or more, web tests with coverage of 65% or more, and Playwright browser tests whose config starts the app itself

B) Against a PostgreSQL container started by the tests

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 21
How does the app start in one command?

A) docker compose up starts the database, API and web screen with health checks, runs migrations and invented seed data, and needs no .env (every setting has a default)

B) Each part started by hand, as written in the README

X) Other (please describe after [Answer]: tag below)

[Answer]: A

## Question 22: Security Extensions
Should security extension rules be enforced for this project?

A) Yes — enforce all SECURITY rules as blocking constraints (recommended for production-grade applications)

B) No — skip all SECURITY rules (suitable for PoCs, prototypes, and experimental projects)

X) Other (please describe after [Answer]: tag below)

[Answer]: A (rules about cloud infrastructure, such as network intermediaries, cloud policies and alerting services, are marked N/A because the project runs locally with docker compose)

## Question 23: Resiliency Extensions
Should the resiliency baseline be applied to this project?

**What this extension is.** Enabling it applies a set of **directional, design-time best practices** for building resilient systems, derived from the **AWS Well-Architected Framework (Reliability Pillar)** and resilience-review guidance. It steers requirements, design, and code toward fault tolerance, high availability, observability, and recoverability — covering 15 practice areas across business goals, change management, observability, high availability, disaster recovery, and continuous improvement.

**What this extension is NOT.** Enabling it does **not** make your workload production-ready, nor does it certify or guarantee any availability, RTO, or RPO target. It is a **starting point** that scaffolds good resiliency decisions early — it is not a substitute for a formal **AWS Well-Architected Review** of the built system.

Treat the output as a well-grounded **first draft of your resiliency posture** to build on and validate — not a finished, production-certified result.

A) Yes — apply the resiliency baseline as directional best practices and design-time guidance (recommended for business-critical workloads, as an informed starting point that you can validate and harden before go-live)

B) No — skip the resiliency baseline (suitable for PoCs, prototypes, and experimental projects where rapid iteration matters more than reliability)

X) Other (please describe after [Answer]: tag below)

[Answer]: B (the brief's reliability need, accepting a quotation all at once or not at all, is covered by Question 9)

## Question 24: Property-Based Testing Extension
Should property-based testing (PBT) rules be enforced for this project?

A) Yes — enforce all PBT rules as blocking constraints (recommended for projects with business logic, data transformations, serialization, or stateful components)

B) Partial — enforce PBT rules only for pure functions and serialization round-trips (suitable for projects with limited algorithmic complexity)

C) No — skip all PBT rules (suitable for simple CRUD applications, UI-only projects, or thin integration layers with no significant business logic)

X) Other (please describe after [Answer]: tag below)

[Answer]: B (quotation totals, the status flow, the approval threshold, the expiry date and the monthly numbers are pure functions)
