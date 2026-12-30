# Underwriting Workbench

An Angular app in which an insurance underwriter triages work, follows accounts and manages their policies.

- **Live site**: https://denysslobodianyk1996.github.io/dashboard-account/
- [Product brief](./docs/product-brief.md): scope, decisions and specs
- [Glossary](./GLOSSARY.md): domain terms

## Setup

Needs Node.js 24 or later.

```bash
npm ci
npm run start:api   # mock API on http://localhost:3001
npm start           # in a second terminal: app on http://localhost:4200
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm start` | Serves the app for development |
| `npm run start:api` | Serves the mock API. Edits last until it stops |
| `npm run build` | Builds the live site into `dist/` |
| `npm run build:pages` | The same, plus the `404.html` that GitHub Pages needs for deep links |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the unit tests and the API contract tests |
| `npm run e2e` | Runs the Playwright tests |

The e2e tests need a browser, installed once with `npx playwright install chromium`. They start their own servers on ports 3101, 4300 and 4301, so `npm start` and `npm run start:api` can keep running. One group of tests covers the development app, the other the live site build with the address rules of GitHub Pages.

## Dashboard

- **Shareable views**: the address holds the Work Queue tab and page, and the search, filters, sort, grouping and page of My accounts. For example, add this to the address of the app: `/dashboard?status=active&sort=premium&order=desc&group=broker`.
- **Independent blocks**: each block loads on its own. To see its error state locally, block its request (such as `/news`) in the browser's developer tools and reload.
- **Demo limits**: controls that have no screen, such as "Quote Builder" and "New", show "Not available in this demo".

## Account page

Open an account from the Dashboard. `/accounts/104` (Maritime Logistics Corp) has the most data.

- **Shared data**: the policies are requested once, for Exposure Distribution, the policy cards and the policies table. If that request fails, "Try again" in any of these blocks loads them for all three.
- **Recommendations**: an Underwriter can apply one, and it stays applied after a reload. To undo it, use "Reset demo data" on the live site, or restart the mock API locally. Applying does not change the winnability score, because the data has no expected effect to calculate with.
- **Roles**: switch to Viewer in the avatar menu, and "Apply" disappears.
- **Demo limits**: the Needs Attention links, "View history", "View trend", "See history" and the Account Details sections other than Winnability show "Not available in this demo".

## Communication

The messages about an account, newest first, above the policies table.

- **Reading**: only the newest message is shown in full. "Show more" opens the rest of a longer text, and the replies.
- **Shareable views**: the address holds the search, filters and grouping of the messages, separately from those of the policies table. For example: `/accounts/104?messageStatus=new&messageGroup=sender`.
- **Replying**: an Underwriter can answer each message once, which marks it "Responded". If it got a reply in another tab meanwhile, yours is not sent, and its text stays in the form. Opening a message does not change its status, so "NEW" stays until it is answered. A Viewer can only read.
- **Sending**: a reply appears at once. If sending fails, it is undone, and the form opens again with the text. To see this locally, open the form, stop the mock API and send.
- **Demo limits**: attachments have a name and size but no content, so choosing one shows "Not available in this demo". A reply reaches nobody, and no new messages arrive. Leaving the page discards a text that was not sent, without asking.

## Policies

The policies table is the last block of the account page.

- **Shareable views**: the address holds the search, filters and grouping of the table. For example: `/accounts/104?policyStatus=active&policyGroup=line-of-business`.
- **Adding and editing**: an Underwriter can use "Add policy", or "Edit policy" in the menu of a row. The form is a dialog with its own address, such as `/accounts/104/policies/new`. A Viewer sees only the table.
- **Policy number**: the form asks the API whether the number is free, 400 ms after typing stops.
- **Saving**: a change appears at once in the table, the cards and Exposure Distribution. If saving fails, it is undone, and the form keeps what was entered. To see this locally, open the form, stop the mock API and save.
- **Premium on the Dashboard**: saving a policy sets the premium of its account to the total of its policies.
- **Demo limits**: policies cannot be deleted. The expiring and technical premiums and the loss ratio cannot be edited, so a new policy shows "—" or "N/A" there. Closing the form discards what was entered without asking. Only the form checks that a number is free, so two people who save the same number at the same moment both succeed.

### Total row

The totals cover the policies shown, so a search or filter changes them.

| Column | Formula |
| --- | --- |
| Premiums | The sum of the column. A missing premium counts as 0 |
| Rate change | (sum of renewal premiums − sum of expiring premiums) ÷ sum of expiring premiums |
| Loss ratio | Sum of (loss ratio × expiring premium) ÷ sum of expiring premiums |

Rate change and loss ratio leave out policies without an expiring premium, because they have nothing to compare with. The loss ratio also leaves out policies that have none. For Maritime Logistics Corp, three of the five policies count:

- Rate change: ($1,075,000 − $1,020,000) ÷ $1,020,000 = 5.4%
- Loss ratio: (22% × $605,000 + 55% × $165,000 + 78% × $250,000) ÷ $1,020,000 = 41.1%

## Deviations from the supplied designs

Calculated values win over drawn ones, and typos are corrected.

### Dashboard

| In the supplied design | In the app | Why |
| --- | --- | --- |
| "Me" has the initials MK | AR | The user is Arthur (AR) |
| New business at 67%, with its bar half full | 68%, and the bar is filled to match | $8.1M of $12M is 67.5% |
| Loss ratio "-6.8% (GOOD)", with the green range ending at the value | "6.8 pts below target", and green ends at the 55% target | The difference is in points, and the colours follow the target |
| Four filled dots for every winnability | Four, three, two or one | The dots show the rating |
| "Environmental" in the Work Queue, "Environmental Liability" in My accounts | Environmental Liability | One name for each line of business |
| "Meduim", "Risks Models" | Medium, Risk Models | Typos |
| "Admin" repeated in the navigation | Once | Filler |
| Maritime Logistics Corp with a premium of $875K, rated $920K | $1.2M, rated $1.3M, which also changes the order by premium | $875K leaves out two of its five policies. The rated premium rises by the same proportion |
| One row of My accounts highlighted | Only the row under the pointer or with the keyboard focus | It shows which row an action applies to |
| Tables without paging | Previous and next buttons | The tabs count more items than the tables show |
| White text on green and yellow, darker blue dots, dimmed small text | Dark text, and lighter blue and grey | Contrast |

### Account page

| In the supplied design | In the app | Why |
| --- | --- | --- |
| Exposure Distribution with three lines: 71.4%, 20% and 8.6% | Five lines: 51.4%, 22.6%, 14.4%, 6.2% and 5.3% | The page shows five policies, so all of them count |
| Bars of exposure and of the winnability factors not to scale | Drawn to scale, with one scale for both lists of factors | Their lengths can be compared |
| A check mark on every stage of Account Status | Only on complete stages; the circle of the others is empty | Colour alone does not tell them apart |
| Historical trend with uneven spacing | Spaced by the dates of the scores | The line follows the data |
| Premium Growth of $123M against a target of $150M | The same, although the policies total $1.2M | Premium growth is a stored value, not calculated from the policies |
| `6/30/2026`, `13/03/2026` and "---" | `06/30/2026`, `03/13/2026` and "Pending" | One date format, and the word that the policies table uses |
| A premium of $64,829.83 | $64,830 | Whole dollars, as for the other policies |
| No design for an applied recommendation | "Saving…" on the button, then "Applied" in its place | The result has to be visible |
| A logo for the only account drawn | Initials for the other accounts | No logos were supplied |
| "Prorerty", "Desicion Support", "Brokers relationship" | Property, Decision Support, Broker relationship | Typos |

### Communication

| In the supplied design | In the app | Why |
| --- | --- | --- |
| Texts are cut, with no way to read the rest | "Show more" and "Show less" | The whole message has to be readable |
| No replies and no form for one, only "Reply" and "Responded" | Both inside the card of the message | The message stays readable while answering |
| Dates without a year | "Apr 5, 2025", and "Apr 5" only in the current year | The messages are from 2025 |
| Two shades of blue around the new messages | One | Both are new |
| The second message is cut without "…" | With "…" | It shows that the text goes on |
| `client&#39;s` | client's | Typo |
| White text on a lighter blue "Reply", and dimmed sender and date | Darker blue, and lighter grey | Contrast |

The texts of the messages are as supplied, although they name another company than the account.

### Policies table and form

| In the supplied design | In the app | Why |
| --- | --- | --- |
| Four policies in the table, but five policy cards | Five in both, so the renewal premiums total $1,214,830 instead of $1,150,000 | Both show the same policies |
| A total rate change of 6.9% | 5.4% | 6.9% does not follow from the rows. See [Total row](#total-row) |
| A total loss ratio of 58.3% | 41.1% | 58.3% does not follow from the rows. See [Total row](#total-row) |
| No way to add a policy, and no form | "Add policy" beside "Group", and a dialog for adding and editing | The assignment asks for both |
| Rate changes of 6.1% and 10.0% in red, without a rule | Red from 6% | The highest rate change that is not red is 3.3% |
| Row menus without a label | A label for screen readers with the policy number, such as "Actions for Marine Cargo policy 17030212" | An account can have two policies in one line of business |
| Amounts aligned to the left | Aligned to the right | Their sizes can be compared |
| The shield of General Liability for Umbrella | An umbrella, as on the policy cards | One icon for each line of business |
| Dark red text for a high rate change | Lighter red | Contrast |

## Mock API

The app sends the same HTTP requests everywhere, but two APIs answer them:

- **Locally**, `json-server` runs as a separate process.
- **On the live site**, which has no server, Mock Service Worker answers inside the browser. Edits are kept in that browser, and "Reset demo data" in the avatar menu restores the original data.

Both use the seed and query rules in `mock-api/`, and one contract test suite checks both. [ADR 0001](./docs/adr/0001-static-hosting-with-in-browser-api.md) explains why.

## Deployment

A push to `main` runs lint, tests and the build, then publishes to GitHub Pages.

The e2e tests run on every pull request, in the `e2e` job beside `ci`, and not again before publishing. If one fails, the run offers `playwright-traces` for download. Unpack it and open a trace with `npx playwright show-trace <path to trace.zip>`.
