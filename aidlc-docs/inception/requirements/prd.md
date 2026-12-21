# Product Requirements Document (PRD)

BMAD agent: PM

## Product overview

Acme Quotations is a small sales tool for Acme Furniture. Salespeople keep their deals and customers in it and build quotations from the company price list. The tool keeps every price as offered, turns changes into new versions, holds large offers for the director's approval, lets offers lapse after 15 days, and marks a deal Won only when the customer accepts a quotation. The director gets a monthly view of real sales.

It is delivered as a REST API with a PostgreSQL database and a simple web screen, started with one command.

## Target users

| User | Needs | Main jobs |
|---|---|---|
| Salesperson | Quick quotations with correct totals; clear next step for each deal; no surprises about what they may send | Add customers and deals, build and send quotations, make new versions, record the customer's answer, mark a deal Lost |
| Sales director | Control over large offers; true monthly numbers; one place to change prices | Approve or return large quotations, read any deal and its history, manage the price list, read monthly numbers |

## Features

| ID | Feature | Ask | Priority |
|---|---|---|---|
| F1 | Sign-in with roles (salesperson, sales director) | 05 | Must |
| F2 | Customers with English and Bangla names, searchable | 01, 04 | Must |
| F3 | Price list (director edits; salespeople read) | 01, 02 | Must |
| F4 | Deals with customer, salesperson, expected amount and stage; list by stage and customer | 01, 04 | Must |
| F5 | Quotations with lines from the price list, quantities and server-computed totals; price snapshot per line | 01, 02 | Must |
| F6 | Quotation flow Draft → Sent → Accepted / Rejected / Expired; locked once sent; new versions | 03, 04 | Must |
| F7 | Director approval for totals above ৳ 1,00,000 | 05 | Must |
| F8 | 15-day validity and expiry in Dhaka time | 06 | Must |
| F9 | All-or-nothing acceptance: quotation Accepted, deal Won, other quotations Cancelled | 08 | Must |
| F10 | Lost with a reason; never Won by hand | 08 | Must |
| F11 | Change history for every change, per deal | 08 | Must |
| F12 | Director's monthly numbers | 07 | Must |
| F13 | Web screens for all of the above | all | Must |
| F14 | OpenAPI documentation with examples, served as Swagger UI | all | Must |

## User experience principles

- **One clear next step.** Each quotation shows only the buttons its status and the user's role allow, such as "Submit for approval" for a large draft, "Send" once approved, and "Customer accepted" for a sent one.
- **Say why.** When the system refuses something, the message says what to do: "This quotation is above ৳ 1,00,000 and needs the director's approval before it can be sent."
- **Money looks like money.** Amounts appear as ৳ 1,20,000, with totals updating as lines change; the server's total is the one that counts.
- **History is visible.** Every deal shows who did what and when, in Dhaka time.
- **Made for the job.** Real labels, one consistent style, readable on a phone, full keyboard use, no decoration for its own sake.

## Out of scope

Invoices, payments, delivery, stock, discounts and taxes. No customer portal, no emailing or PDF export of quotations, no multi-currency.

## Release criteria

- Every feature F1 to F14 works with the invented seed data after `docker compose up` on a fresh clone with no `.env`.
- `make install && make test` pass on a fresh clone with no Docker or database server: API coverage at least 80%, web at least 65%, Playwright browser tests for the main flows.
- Every business rule and acceptance criterion has a test named after it.
- Linters report 0 errors and 0 warnings, including Dockerfiles, YAML and the OpenAPI file.
- No secret in the repository history; no high or critical dependency vulnerability.
- README (Setup, Usage, Test) and SUBMISSION.md complete.
