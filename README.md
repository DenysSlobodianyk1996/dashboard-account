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

## Mock API

The app sends the same HTTP requests everywhere, but two APIs answer them:

- **Locally**, `json-server` runs as a separate process.
- **On the live site**, which has no server, Mock Service Worker answers inside the browser. Edits are kept in that browser, and "Reset demo data" in the avatar menu restores the original data.

Both use the seed and query rules in `mock-api/`, and one contract test suite checks both. [ADR 0001](./docs/adr/0001-static-hosting-with-in-browser-api.md) explains why.

## Deployment

A push to `main` runs lint, tests and the build, then publishes to GitHub Pages. The e2e tests run only locally.
