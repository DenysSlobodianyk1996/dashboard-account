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

The Dashboard is complete. The account page is still a placeholder.

- **Shareable views**: the address holds the Work Queue tab and page, and the search, filters, sort, grouping and page of My accounts. For example, add this to the address of the app: `/dashboard?status=active&sort=premium&order=desc&group=broker`.
- **Independent blocks**: each block loads on its own. To see its error state locally, block its request (such as `/news`) in the browser's developer tools and reload.
- **Demo limits**: controls that have no screen, such as "Quote Builder" and "New", show "Not available in this demo".

### Deviations from the supplied designs

Calculated values win over drawn ones, and typos are corrected.

| In the supplied design | In the app | Why |
| --- | --- | --- |
| "Me" has the initials MK | AR | The user is Arthur (AR) |
| New business at 67%, with its bar half full | 68%, and the bar is filled to match | $8.1M of $12M is 67.5% |
| Loss ratio "-6.8% (GOOD)", with the green range ending at the value | "6.8 pts below target", and green ends at the 55% target | The difference is in points, and the colours follow the target |
| Four filled dots for every winnability | Four, three, two or one | The dots show the rating |
| "Environmental" in the Work Queue, "Environmental Liability" in My accounts | Environmental Liability | One name for each line of business |
| "Meduim", "Risks Models" | Medium, Risk Models | Typos |
| "Admin" repeated in the navigation | Once | Filler |
| Tables without paging | Previous and next buttons | The tabs count more items than the tables show |
| White text on green and yellow, darker blue dots, dimmed small text | Dark text, and lighter blue and grey | Contrast |

## Mock API

The app sends the same HTTP requests everywhere, but two APIs answer them:

- **Locally**, `json-server` runs as a separate process.
- **On the live site**, which has no server, Mock Service Worker answers inside the browser. Edits are kept in that browser, and "Reset demo data" in the avatar menu restores the original data.

Both use the seed and query rules in `mock-api/`, and one contract test suite checks both. [ADR 0001](./docs/adr/0001-static-hosting-with-in-browser-api.md) explains why.

## Deployment

A push to `main` runs lint, tests and the build, then publishes to GitHub Pages. The e2e tests run only locally.
