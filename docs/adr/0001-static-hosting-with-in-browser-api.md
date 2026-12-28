# Static hosting with an in-browser API

The app is hosted on GitHub Pages, which serves static files only, so the deployed site cannot run a server. Locally, `json-server` provides the mock API as the assignment asks; on the live site, Mock Service Worker answers the same HTTP requests inside the browser. We chose this to keep hosting free, entirely within GitHub, and quick on the first visit.

## Considered Options

- **One Node server on Render's free tier**: runs the same `json-server` everywhere, but sleeps after 15 idle minutes, takes about a minute to wake, and needs another account.
- **Vercel or Netlify functions**: no always-on process, so saved edits would need a database.
- **Hash URLs instead of a `404.html` fallback**: avoids the 404 status described below, at the cost of less readable links.

## Consequences

- Filtering, sorting, paging and the policy number check must behave the same in both APIs. They share one seed and, where possible, the same query logic.
- `404.html` is a copy of `index.html`, so deep links and reloads work. GitHub Pages still answers those first requests with HTTP status 404.
- The app is served from `/dashboard-account/`, so the production build needs that base path, including for the service worker.
- Edits on the live site exist only in the visitor's browser.
