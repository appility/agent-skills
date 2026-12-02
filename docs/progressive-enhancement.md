# Progressive enhancement

Progressive enhancement is one of those ideas most web developers have heard of but few actually use, and that includes plenty of senior ones. Most people think it means "make the site work with JavaScript turned off". Almost nobody turns JavaScript off, so they decide it doesn't matter.

It does matter, because it isn't really about turning JavaScript off. It's about the order you build things in:

1. Build a page that works with plain HTML. Links go somewhere and forms submit.
2. Then add JavaScript to make it faster and nicer to use.

Why bother? Because your JavaScript won't always be there. It might still be downloading on a slow phone. Your CDN might go down for a minute. An ad blocker might block it. A bug in some other script might stop it running. If your page only works with JavaScript, it simply doesn't work at those moments. Buttons do nothing and forms won't send. And you won't notice, because your laptop is fast and has everything cached.

## An example: two dropdowns

Say you have a form with two dropdowns, Country and City. The City list should only show cities in the country you picked. Pick Ireland, and City should offer Dublin, Cork and Galway.

I've built this as a small demo app, and you can run it yourself from the [examples folder](../examples/progressive-enhancement) in the repo.

I've used React Router because its loaders and forms make this pattern easy to show. But nothing here is specific to React Router. Any framework that renders HTML on the server can do the same: Next.js, SvelteKit, Nuxt, Astro, Rails, Django, Laravel, or plain HTML with a little JavaScript. The recipe is always a form that works on its own, plus a script that makes the same request in the background.

### Step 1: make it work with plain HTML

Put a Continue button under the Country dropdown. Pick a country and press Continue. The browser reloads the page with `?country=Ireland` in the address. The server reads the country and sends the page back with the City list filled in.

It's a little clunky, but it works for everyone, with or without JavaScript.

![The demo with JavaScript turned off. Ireland is selected in the Country dropdown and the Continue button is showing below it.](demo-no-js.png)

### Step 2: make it better with JavaScript

Once JavaScript has loaded, hide the Continue button. Now, as soon as someone picks a country, JavaScript quietly asks the server for that country's cities and fills in the City list. The page doesn't reload.

One important detail: only hide the button once the JavaScript is actually running. If the script never loads, the button stays and the form still works.

![The demo with JavaScript on. Japan is selected, there's no Continue button, and the message "2 cities in Japan" appears under the dropdown.](demo-with-js.png)

Both steps ask the server the same question and get the same answer. The only difference is whether the whole page reloads.

![Both paths call one loader; only Continue reloads the page. Without JavaScript: pick a country, press Continue, the loader runs, and a new page comes back with the cities filled in. With JavaScript: change the country, fetcher.load runs the same loader, and the City list updates while focus and the address stay put.](two-paths-one-loader.svg)

Pressing Continue means "give me a new page", so a reload is fine. Picking a country doesn't mean that, so the page stays put.

## Why not just reload when the dropdown changes?

It's tempting to skip the button and reload the page as soon as the dropdown changes. Don't. It causes real problems:

- Keyboard users move through a dropdown with the arrow keys. In many browsers every arrow press counts as a change, so the page reloads before they reach the option they want.
- Screen readers start reading the new page from the top, and the user loses their place.
- Everyone gets sent back to the top of the page.

This is also an accessibility rule, WCAG 3.2.2 "On Input": changing a form field shouldn't take you to a new page without warning. Pressing a button is different. You asked for a new page, so you get one.

## Telling screen reader users what changed

When the City list updates on its own, a screen reader user won't know, because they're still on the Country dropdown. Add a short line of text under it, such as "3 cities in Ireland", inside an element with `role="status"`. Screen readers read that text out whenever it changes.

Two tips:

- **Put the country in the message.** Japan and France both have two cities. If the message just said "2 cities available", it wouldn't change when you switched between them, so nothing would be read out.
- **Leave it empty when the page first loads.** It only needs to speak after an update.

## The code

This is the demo's page, exactly as it is in the examples folder. The ideas that matter:

- **One loader.** A single function reads the country from the address and returns its cities. The Continue button and the JavaScript both use it.
- **`useFetcher`** calls that loader in the background, without reloading the page or moving the user.
- **`useHydrated`** tells you whether JavaScript is running yet. It hides the button and switches on the background update at the same moment.
- **The `key` on the City dropdown** resets it when the options change, so a city picked for the old country doesn't stick around.

```tsx
import { useEffect, useState } from "react";
import { Form, useFetcher, useLoaderData } from "react-router";
import useHydrated from "../hooks/useHydrated";

const citiesByCountry: Record<string, string[]> = {
  Ireland: ["Dublin", "Cork", "Galway"],
  France: ["Paris", "Lyon"],
  Japan: ["Tokyo", "Osaka"],
};

const announcementFor = (country: string, count: number) => {
  if (!country) return "No country chosen";
  return `${count} ${count === 1 ? "city" : "cities"} in ${country}`;
};

export const loader = ({ request }: { request: Request }) => {
  const country = new URL(request.url).searchParams.get("country") ?? "";
  return { country, cities: citiesByCountry[country] ?? [] };
};

export default function LinkedSelects() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof loader>();
  const isHydrated = useHydrated();
  const cities = fetcher.data?.cities ?? data.cities;
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    if (!fetcher.data) return;
    setAnnouncement(announcementFor(fetcher.data.country, fetcher.data.cities.length));
  }, [fetcher.data]);

  return (
    <main>
      <h1>Two linked selects</h1>
      <p className="hint">
        Pick a country, and the city list shows only the cities in that country. With JavaScript off, press Continue to load them. With JavaScript on, the cities update as soon as the country changes, and Continue is hidden.
      </p>
      <Form method="get">
        <label htmlFor="country">Country</label>
        <select
          defaultValue={data.country}
          id="country"
          name="country"
          onChange={(event) => {
            if (!isHydrated) return;
            const nextCountry = event.currentTarget.value;
            // This page is an index route, so it shares "/" with the root layout.
            // Without ?index the load hits the layout, which has no loader.
            const country = nextCountry ? `&country=${encodeURIComponent(nextCountry)}` : "";
            fetcher.load(`?index${country}`);
          }}
        >
          <option value="">Choose a country</option>
          <option value="Ireland">Ireland</option>
          <option value="France">France</option>
          <option value="Japan">Japan</option>
        </select>

        {isHydrated ? null : <button type="submit">Continue</button>}

        <p aria-live="polite" role="status">{announcement}</p>

        <label htmlFor="city">City</label>
        <select id="city" key={cities.join("|") || "none"} name="city" defaultValue="">
          <option value="">{cities.length === 0 ? "Choose a country first" : "Choose a city"}</option>
          {cities.map((city) => (
            <option key={city} value={city}>{city}</option>
          ))}
        </select>
      </Form>
    </main>
  );
}
```

`useHydrated` is a tiny helper. It returns `false` while the server is building the page and `true` once JavaScript is running in the browser:

```ts
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

export default function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
```

One React Router detail: this page is the site's home route, so the background request starts with `?index`, as in `?index&country=Japan`. Without it, React Router sends the request to the page layout, which has no loader.

## Things to watch for

- **Slow responses.** Grey out the City dropdown while it's loading, so nobody picks an old option.
- **Errors.** If the update fails, say so in the status message and show the Continue button again.
- **Other fields.** The Continue button puts the whole form in the address, so keep these two dropdowns in their own small form.
- **Check on the server.** Always check the final country and city when the form is submitted. Someone could send any combination.

A quick checklist for code review:

- [ ] Changing a dropdown never reloads the page or moves the user
- [ ] With JavaScript turned off, you can still finish the form using a button
- [ ] The button disappears only once the JavaScript is running
- [ ] Both versions use the same server code
- [ ] A status message tells screen readers what changed
- [ ] You've tried it with the keyboard and with a screen reader

## The same idea works almost everywhere

The dropdowns are just one example. Most interactive features can be built the same way:

| Feature | Works without JavaScript | Better with JavaScript |
| --- | --- | --- |
| Like button | A small form that saves the like and reloads the page | Likes instantly, with no reload |
| Pagination | A "Next page" link to page 2 | Loads more items onto the same page |
| Search | A search box with a Search button | Shows results as you type |
| Delete | A link to an "Are you sure?" page | Asks in a pop-up instead |

Start with something that works. Then use JavaScript to save the reload.

## Where to start

Next time you build something interactive, build the plain HTML version first. Turn JavaScript off in your browser's developer tools and check it still works. Then add the JavaScript.

It isn't always worth it. A drawing app, a multiplayer game or an internal tool can skip the no-JavaScript version. But real links, real buttons and working forms are worth having everywhere.

I've also turned this into an agent skill, so AI coding assistants such as Claude and GitHub Copilot follow these patterns when they write or review code. It's on GitHub: [agent-skills](https://github.com/appility/agent-skills).
