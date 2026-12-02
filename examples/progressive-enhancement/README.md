# Two linked selects: progressive enhancement demo

A small React Router app that shows the pattern from the article [Progressive enhancement](../../docs/progressive-enhancement.md). The article uses benefit codes; this demo uses countries and cities.

Pick a country, and the City list shows only the cities in that country.

- **With JavaScript off**, press Continue. The page reloads and the server fills in the cities.
- **With JavaScript on**, the cities update as soon as you change the country. The page doesn't reload, and Continue is hidden.

## Run it

You need Node.js 20 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:4174.

To run the production build instead:

```bash
npm start
```

This builds the app first, then serves it.

## Try it without JavaScript

This is the point of the demo, so it's worth doing.

1. Open the page in Chrome and open DevTools.
2. Press Cmd+Shift+P (Ctrl+Shift+P on Windows), type "Disable JavaScript" and press Enter.
3. Reload the page. The Continue button appears. Pick a country, press Continue, and the cities load.
4. Turn JavaScript back on the same way ("Enable JavaScript") and reload. Continue disappears, and the cities update as soon as you pick a country.

With a screen reader on, you'll hear a short message such as "3 cities in Ireland" each time the city list updates.

## Where to look

- `app/routes/home.tsx` holds the whole pattern: the loader both paths use, the background `fetcher.load`, the Continue button that's hidden once JavaScript is running, and the status message for screen readers.
- `app/hooks/useHydrated.ts` tells the page whether JavaScript is running yet.

The page is an index route, so the background load asks for `?index&country=…`. Without `?index`, React Router would send the request to the root layout, which has no loader.
