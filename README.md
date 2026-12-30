# Underwriting Workbench

An Angular app in which an insurance underwriter triages work, follows accounts and manages their policies. It has two screens, the Dashboard and the account page.

- **Live site**: https://denysslobodianyk1996.github.io/dashboard-account/
- **Account with the most data**: [Maritime Logistics Corp](https://denysslobodianyk1996.github.io/dashboard-account/accounts/104)
- **Background**: [assignment and designs](./docs/requirements/), [product brief](./docs/product-brief.md), [glossary](./GLOSSARY.md)

## Setup

Needs Node.js 24.15 or a later 24 release, or 26 and later.

```bash
npm ci
npm run start:api   # mock API on http://localhost:3001
npm start           # in a second terminal: app on http://localhost:4200
```

| Script | What it does |
| --- | --- |
| `npm start` | Serves the app for development |
| `npm run start:api` | Serves the mock API. Edits last until it stops |
| `npm run build` | Builds the live site into `dist/` |
| `npm run build:pages` | The same, plus the `404.html` that GitHub Pages needs for deep links |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the unit tests and the tests of the mock API |
| `npm run e2e` | Runs the Playwright tests. Needs `npx playwright install chromium` once |

The e2e tests start their own servers on ports 3101, 4300 and 4301, so the app and the mock API can keep running.

## Tech stack

| Area | Used |
| --- | --- |
| Framework | Angular 22: standalone components, `@if` `@for` `@switch`, lazy routes, a resolver and a guard |
| Language | TypeScript 6 in strict mode, ESLint |
| State | NgRx SignalStore and Angular signals |
| Data | `HttpClient`, RxJS 7 |
| Forms | Reactive Forms |
| Styling | Hand-written SCSS. Angular CDK for dialogs and menus, no Angular Material |
| Charts | Hand-made SVG and CSS |
| Mock API | `json-server` locally, Mock Service Worker on the live site |
| Tests | Vitest with Angular Testing Library, Playwright with axe |

## State management

**NgRx SignalStore holds the data of a page, and signals hold the rest.**

| State | Where it is | How long it lives |
| --- | --- | --- |
| Data from the API | One store per page: [`DashboardStore`](./src/app/features/dashboard/dashboard-store.ts), [`AccountStore`](./src/app/features/account/account-store.ts) | As long as the page is open |
| Tab, search, filters, sorting, grouping and page number | The address, [read as a signal](./src/app/shared/address/address-state.ts) | As long as the link: a reload or a shared link shows the same view |
| Totals, counts and shares | `computed`, never stored | |
| Role, notifications, number of open tasks, and saves | Services of the whole app, one of them a small SignalStore | Until the app is reloaded. The browser keeps the role |

Why not something else:

- **Only signals**: a service with signals and RxJS could do the same, but its structure would be our own. SignalStore brings one: each block writes its part in a `with-*.ts` file, one line per part puts them together into the store of the page, and components can read the state but not write it.
- **ComponentStore**: it is built around observables. SignalStore gives signals, which templates and `computed` read directly.
- **A global NgRx Store**: the two pages share almost nothing, so actions and reducers would add code without a use.

Saves belong to the whole app on purpose: one can fail after the user has left the page, and still has to be reported.

## Data: requests, caching and errors

**Cancelling.** Each block loads through `switchMap`, so a new filter or another account cancels the older request and the last one wins. The Dashboard tables keep the old rows until the new ones arrive. Saves are never cancelled.

**Caching.** Little is cached, because an underwriter should see current data:

| Data | Requested | Kept |
| --- | --- | --- |
| Lines of business in the policy form | Once, with `shareReplay` | Until the app is reloaded. A failure is not kept |
| Policies of an account | Once for each visit. The cards, the table and Exposure Distribution share them through the store | Until the page is left |
| The account | By the resolver, before the page opens | While moving between the page and its policy form |
| Everything else on a page | On each visit. The Dashboard tables also after each change of tab, search, filter, sorting, grouping or page | Until the page is left |

**Errors.** The assignment asks for a central place that turns errors into toasts. This app shows an error where the problem is, and uses toasts for failed saves.

| What fails | What the user sees |
| --- | --- |
| Loading a block | A message in that block with "Try again". The other blocks keep working |
| Loading an account | A message with the cause and "Try again" in place of the page |
| Checking a policy number | A message beside the field, and the form cannot be saved until the check succeeds |
| Saving | A toast with "Try again" |
| A count in the greeting or on a tab | Nothing: the count is left out |

The central toast exists in [`error-interceptor.ts`](./src/app/core/http/error-interceptor.ts), but every request opts out of it today. A toast alone would leave an empty block behind, without saying which one failed or offering to load it again. A new request gets the toast unless it opts out. The account page and the toasts for saves take their explanations from the same file.

**Changes shown at once.** A saved policy or a sent reply appears immediately. If the request fails, the change is undone and a toast offers "Try again". What was entered is not lost:

| | Policy | Reply |
| --- | --- | --- |
| While saving | The form stays open, but nothing can be changed | The form closes |
| After a failure | The form still holds what was entered | The form opens again with the text |
| If the user has left the page before the failure | The form is gone, but "Try again" in the toast still sends what was entered. Opening the form again shows the old values and takes this offer back | The text is in the form when the user returns |

Both are kept only until the app is reloaded. The page is calculated from the loaded data plus the [saves still running](./src/app/features/account/optimistic-saves.ts), so undoing one save never touches another. Applying a recommendation waits for the answer instead.

To see it locally, open the form of an existing policy, stop the mock API, change the premium and save.

**Authorization.** [`auth-interceptor.ts`](./src/app/core/http/auth-interceptor.ts) adds a mock token to requests to the app's own API only.

## AI tools

Claude Code was used in every part of the work: the specs and tickets, the designs for what was not supplied (tablet, menus, forms, loading and error states), the code, the tests, the reviews and this README. The commits name it as co-author.

The "AI-Powered Recommendations" in the app are fixed mock data.

## Mock API

The app sends the same HTTP requests everywhere, but two APIs answer them:

- **Locally**, `json-server` runs as a separate process. Start it with `npm run start:api` and not with `npx json-server`, which filters lists by other rules and has no `GET /policies/check-unique`.
- **On the live site**, which has no server, Mock Service Worker answers inside the browser. Edits are kept in that browser, and "Reset demo data" in the avatar menu restores the original data.

Both use the seed and query rules in [`mock-api/`](./mock-api/), and one contract test suite checks both. [ADR 0001](./docs/adr/0001-static-hosting-with-in-browser-api.md) explains why. In both, saving a policy sets the premium of its account to the total of its policies.

## Folders

```text
src/app/core/       used once by the whole app: header, navigation, role, notifications, interceptors
src/app/shared/     reused parts: loading states, filters, paging, menus, formatting
src/app/features/   dashboard/ and account/, loaded lazily, with a folder for each block
mock-api/           seed data and query rules for both mock APIs
e2e/                Playwright tests of the development app and of the live site build
docs/               assignment, designs, product brief and decisions
```

Unit tests are beside the code they test.

## What is done

Both screens with all their blocks, for desktop and tablet from 768 px. The buttons in Quick actions open nothing yet, because no screens were supplied for them.

- **Dashboard**: Work Queue with tabs, Portfolio goals, Quick actions, Market intelligence, and My accounts with search, filters, sorting, grouping and paging. Try [active accounts by premium, grouped by broker](https://denysslobodianyk1996.github.io/dashboard-account/dashboard?status=active&sort=premium&order=desc&group=broker).
- **Account page**: header, performance metrics, policy cards, status and compliance, winnability with charts and recommendations, messages with replies, and the policies table with totals.
- **Policy form**: adding and editing in a dialog with its own address. The number is checked with the API 400 ms after typing stops.
- **Roles**: an Underwriter can change data, and a Viewer can only read. Switch in the avatar menu. A guard protects the addresses of the policy form.
- **Accessibility**: axe finds no WCAG 2.2 A or AA violations on either page, also while loading, empty or failed. Every control can be reached with a keyboard, and the focus stays visible. This was checked by scripts in Chromium, not by a person.

## What is not done

| What | Why |
| --- | --- |
| Screens for Quick actions, Brokers, Submissions and other controls | No designs were supplied. They show "Not available in this demo" |
| Sticky table headers | The tables are short, so the header stays near its rows. The Dashboard shows four accounts or six tasks at a time. The policies table shows all policies of an account: up to five in the mock data, and more once a user adds some |
| Opening attachments | The mock data has only names and sizes |
| Deleting policies, and editing their expiring and technical premiums and loss ratio | Not asked for. A new policy shows "—" or "N/A" there |
| A test by a person with a screen reader, or in Safari itself | [Planned](https://github.com/DenysSlobodianyk1996/dashboard-account/issues/50). See [Other browsers](#other-browsers) for what was checked |
| Phone layouts, sign-in and a real backend | Out of scope. The role is a switch, not security |
| Loom demo | Optional |

### Known limits

- Only the form checks that a policy number is free, so two people who save the same number at the same moment both succeed.
- A message can be answered once. A reply reaches nobody, and no new messages arrive.
- Closing the policy form, or leaving the page while writing a reply, discards the text without asking.
- Applying a recommendation does not change the winnability score, because the data has no expected effect.
- Live site, Safari: a second tab opened at the moment the first one has loaded can say "The demo data could not start". "Reload page" helps.
- Live site: GitHub Pages answers a deep link with status 404, and the page still opens ([why](./docs/adr/0001-static-hosting-with-in-browser-api.md)).

### Next steps

1. Try the live site with VoiceOver and Safari, and fix what is found
2. Refuse a policy number in use in the API too, not only in the form
3. Ask before discarding what was typed
4. Add sticky headers and paging to the policies table, once accounts have more policies

## Tests and deployment

- **On every pull request**: lint, tests and build in the job `ci`, and the e2e tests in a second job, `e2e`. If an e2e test fails, the run offers `playwright-traces` for download. Unpack it and open a trace with `npx playwright show-trace <path to trace.zip>`.
- **On a push to `main`**: lint, tests and build again, then publishing to GitHub Pages.

### Other browsers

Pull requests run the 108 e2e tests in Chromium only, where all pass. They were also run in the other two, on macOS, but not on every pull request:

| Browser | Passed | Failed | Why |
| --- | --- | --- | --- |
| Firefox | 105 | 3 | The tests replace files behind a service worker, which Playwright can do only in Chromium |
| WebKit, the engine of Safari | 97 or 98 | 11 or 10 | 2 for the same reason. 8 press Tab, which in Safari skips links and buttons unless a setting is on. They pass with Option+Tab. 1 opens two tabs at once and fails about every second time, because of the Safari limit under [Known limits](#known-limits) |

The cases of those three tests were also tried with files that were really missing or broken on the server. The app showed the right message in all three browsers.

## Total row of the policies table

The totals cover the policies shown, so a search or filter changes them. The supplied design gives no formula.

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
| A total rate change of 6.9% | 5.4% | 6.9% does not follow from the rows. See [Total row](#total-row-of-the-policies-table) |
| A total loss ratio of 58.3% | 41.1% | 58.3% does not follow from the rows. See [Total row](#total-row-of-the-policies-table) |
| No way to add a policy, and no form | "Add policy" beside "Group", and a dialog for adding and editing | The assignment asks for both |
| Rate changes of 6.1% and 10.0% in red, without a rule | Red from 6% | The highest rate change that is not red is 3.3% |
| Row menus without a label | A label for screen readers with the policy number, such as "Actions for Marine Cargo policy 17030212" | An account can have two policies in one line of business |
| Amounts aligned to the left | Aligned to the right | Their sizes can be compared |
| The shield of General Liability for Umbrella | An umbrella, as on the policy cards | One icon for each line of business |
| Dark red text for a high rate change | Lighter red | Contrast |
