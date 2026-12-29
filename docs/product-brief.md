# Product brief: Underwriting Workbench

An Angular app with two screens, a **Dashboard** and an **Account** page, built from the assignment and designs in [`docs/requirements/`](./requirements/). Domain terms are defined in [`GLOSSARY.md`](../GLOSSARY.md).

This brief covers the whole scope. Each part is detailed in its own spec, written just before it is built.

## Goal

An underwriter opens the Dashboard, sees what needs attention, finds an account, and works on its policies and messages. The result must match the supplied designs, run publicly, and show sound Angular practice.

## Roles

| | Underwriter | Viewer |
| --- | --- | --- |
| Read both screens | Yes | Yes |
| Add or edit a policy | Yes | No |
| Reply to a message | Yes | No |
| Apply a recommendation | Yes | No |

The role is mocked and can be switched from the avatar menu. A route guard protects the add and edit policy routes.

## Scope

### Shared

- Header with greeting, open task count, search field and avatar menu
- Navigation bar; "Accounts" leads to My Accounts on the Dashboard
- Notifications for errors, successes and warnings
- Loading, empty and error states for every block that loads data

### Dashboard

- **Work Queue**: tabs with counts, and a table of work items
- **Portfolio Goals**: progress against four targets
- **Quick Actions**: four buttons
- **Market Intelligence**: news items
- **My Accounts**: a table with search, filter, sort, grouping and paging. This state is kept in the URL and restored on reload.

### Account

- **Header**: name, address, account number, broker, underwriter, and items needing attention
- **Performance Metrics**: winnability, loss ratio, premium growth, exposure distribution
- **Policies**: summary cards
- **Account Status and Compliance**: lifecycle stages and compliance checks
- **Winnability**: score, trend, market position, factors and recommendations
- **Communication**: messages, attachments and replies
- **Policies table**: search, filter, grouping, totals, and adding or editing a policy

### Policy form

- Inline validation, including a debounced check that the policy number is unique
- Visible saving state; the change appears at once and is rolled back if saving fails

## Out of scope

Controls that appear in the designs but have no screen show a warning notification: "Not available in this demo". These include:

- Brokers, Submissions, Organizations, Goals & Rules and Admin
- the Quick Actions
- links such as "View report" and "View claims"
- Account Details sections other than Winnability

Real authentication, a real backend and phone layouts are also out of scope.

## Where the designs disagree

Calculated values win over drawn numbers, and typos are corrected. Every deviation is listed in the README.

| In the design | In the app |
| --- | --- |
| Five policy cards, but a table of four | One list shown both ways, so the table totals five |
| Total rate change 6.9% and loss ratio 58.3% do not follow from the rows | Calculated from the policies; the formula is set in spec 4 |
| "Me" has the initials MK, but the user is Arthur (AR) | AR |
| Mixed date formats (`6/30/2026`, `13/03/2026`) | One format throughout |
| "Prorerty", "Desicion", "Meduim" | Property, Decision, Medium |

## Technical decisions

| Area | Decision |
| --- | --- |
| Framework | Angular 22, standalone components, strict TypeScript, ESLint |
| Structure | `core/`, `shared/`, `features/`, with lazy-loaded features |
| State | NgRx SignalStore, one store per feature and no global store |
| Requests | `HttpClient` and RxJS: auth and error interceptors, `switchMap`, and `shareReplay` for the lines of business, which are requested once. Blocks that need the same data share one answer through the feature's store |
| Styling | Hand-written SCSS with design tokens; Angular CDK for dialogs and menus; no Angular Material |
| Charts | Hand-built SVG |
| Mock API | `json-server` locally, Mock Service Worker on the live site |
| Hosting | GitHub Pages, deployed by GitHub Actions ([ADR 0001](./adr/0001-static-hosting-with-in-browser-api.md)) |
| Tests | Vitest with Angular Testing Library; Playwright for e2e |
| Layout | Desktop and tablet |

## Specs

Each spec becomes a GitHub issue, is built in its own PRs, and includes its own tests. The next spec is written after the previous one is merged.

1. **Foundation**: project setup, linting, CI, mock API, navigation, notifications, roles, first deploy
2. **Dashboard**: all five blocks, with My Accounts state in the URL
3. **Account overview**: header, metrics, policy cards, status and compliance, Winnability
4. **Policy management**: policies table, form, uniqueness check, optimistic save and rollback
5. **Communication**: messages, attachments, replies
6. **Finish**: accessibility and tablet pass, e2e, README

No app code is written until the visual design is approved.

## Done when

- Both screens match the approved design on desktop and tablet
- Tabs, filters, sorting and paging work, and a reload restores them
- Deep links and reloads work on the live site
- Lint, unit tests, e2e and build pass, with lint, tests and build running on every PR
- The README covers setup, the state and data strategy, AI tools used, deviations, and what is not done
