# Studio CRM: first version

A clean CRM for design studios and creative agencies. Any studio can sign up, gets its own private space, and tracks clients, leads, projects and invoices from one dashboard. Built on the dashboard layout you picked (left sidebar, main area with summary cards, chart and table).

## What you will be able to do

### Sign up and sign in

- A studio signs up with email and password, confirms the email, and names the studio.
- Sign in, sign out and "forgot password" all work.
- Each studio sees only its own data. Nothing is shared between studios.

### Left sidebar

```text
Studio name
-----------------
Dashboard
Clients
Leads & Deals
Projects
Invoices
-----------------
Settings
Account / Sign out
```

### Dashboard (home)

- Four summary cards: active clients, open deals and their total value, projects in progress, unpaid invoice total.
- A chart of money invoiced and paid over the last months.
- A table of what needs attention: projects due soon and overdue invoices.
- All numbers come from the studio's real records, not sample figures.

### Clients

- List of client companies with search.
- Add, edit and delete a client: company name, website, industry, notes, status (active or past).
- A client page showing its contacts (name, role, email, phone) and its deals, projects and invoices.

### Leads & Deals

- A board with columns: New, Contacted, Proposal sent, Won, Lost.
- Each deal has a title, client, expected value and expected close date.
- Move a deal from one column to another; add, edit and delete deals.

### Projects

- List of projects with client, status (Planned, In progress, In review, Done), start date, deadline and budget.
- Add, edit and delete projects; filter by status.

### Invoices

- List of invoices with number, client, linked project (optional), amount, issue date, due date and status (Draft, Sent, Paid).
- An invoice past its due date and not paid shows as Overdue automatically.
- Add, edit, delete and mark as paid.
- This version records invoices; it does not send them or collect payment.

### Settings

- Change studio name and the currency used for amounts.
- A "Fill with example data" button, so a new account looks full when you demo it to another studio, and a button to clear that example data.

## Look and feel

- The dashboard layout you chose, kept clean: neutral background, one accent color, generous spacing.
- Light and dark mode.
- Works on a laptop and on a phone, where the sidebar folds away.

## Build order

1. Set up the app and install the dashboard layout with the command you pasted.
2. Turn on Lovable Cloud for accounts and stored data.
3. Sign up, sign in, password reset and studio setup.
4. Clients and contacts.
5. Leads & Deals board.
6. Projects.
7. Invoices.
8. Dashboard cards, chart and attention table wired to real data.
9. Settings and example data.
10. Check every screen as a signed-in studio, on desktop and phone sizes.

## Not in this version (negative prompt)

- Team members inside one studio (one sign-in per studio for now).
- A sign-in for a studio's own clients.
- Charging studios a subscription to use the CRM.
- Sending invoices by email, PDF invoices, online payment.
- Email or calendar connections, reminders, reports.

## Optional ideas for later

- Invite team members with roles.
- Subscription plans so studios pay you monthly.
- Sign in with Google.
- Invoice PDF download and sending by email.
- Activity notes and follow-up reminders on each client.

## Technical details

- New TanStack Start web app; run `npx shadcn@latest add dashboard-01` to bring in the sidebar, section cards, area chart and data table, then adapt them to CRM content.
- Lovable Cloud for authentication (email and password, email confirmation on) and the database.
- Tables: `profiles` (studio name, currency, created by a trigger on sign-up), `clients`, `contacts`, `deals`, `projects`, `invoices`. Every record row carries the owner's user id.
- Row-level security on every table so a signed-in user can read and write only their own rows.
- Routes: `/login`, `/signup`, `/reset-password` (public); `/dashboard`, `/clients`, `/clients/$id`, `/deals`, `/projects`, `/invoices`, `/settings` (signed-in only).
- Overdue status is computed from due date and paid state, not stored.
- Small tests for the rules that compute values: overdue invoices, open deal total, unpaid invoice total.