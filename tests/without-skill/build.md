## `app/routes/location.tsx`

```tsx
import { Form, useNavigation, useSubmit } from "react-router";
import type { Route } from "./+types/location";

// Stand-in data. In a real app, this would come from a database or API.
const LOCATIONS: Record<string, { name: string; cities: string[] }> = {
  ie: { name: "Ireland", cities: ["Dublin", "Cork", "Galway"] },
  fr: { name: "France", cities: ["Paris", "Lyon", "Marseille"] },
  jp: { name: "Japan", cities: ["Tokyo", "Osaka", "Kyoto"] },
};

export function loader({ request }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;

  const requestedCountry = params.get("country") ?? "";
  const country = Object.hasOwn(LOCATIONS, requestedCountry) ? requestedCountry : "";
  const cities = country ? LOCATIONS[country].cities : [];

  const requestedCity = params.get("city") ?? "";
  const city = cities.includes(requestedCity) ? requestedCity : "";

  const countries = Object.entries(LOCATIONS).map(([code, { name }]) => ({ code, name }));

  return { countries, cities, country, city };
}

export default function Location({ loaderData }: Route.ComponentProps) {
  const { countries, cities, country, city } = loaderData;
  const submit = useSubmit();
  const navigation = useNavigation();

  // While a navigation is in flight, show the country being loaded.
  const pendingCountry = navigation.location
    ? new URLSearchParams(navigation.location.search).get("country")
    : null;
  const selectedCountry = pendingCountry ?? country;
  const loadingCities = selectedCountry !== country;

  return (
    <Form method="get">
      <label>
        Country
        <select
          name="country"
          value={selectedCountry}
          onChange={(e) =>
            // Send only the country, so the old city is dropped.
            submit({ country: e.currentTarget.value }, { method: "get", replace: true })
          }
        >
          <option value="">Select a country</option>
          {countries.map((c) => (
            <option key={c.code} value={c.code}>{c.name}</option>
          ))}
        </select>
      </label>

      <label>
        City
        <select
          key={`${country}:${city}`}
          name="city"
          defaultValue={city}
          disabled={!country || loadingCities}
          required
        >
          <option value="">{loadingCities ? "Loading…" : "Select a city"}</option>
          {cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>

      <button type="submit" disabled={loadingCities}>Continue</button>

      {city && <p>Selected: {city}, {LOCATIONS[country].name}</p>}
    </Form>
  );
}
```

## `app/routes.ts`

```ts
import { type RouteConfig, route } from "@react-router/dev/routes";

export default [route("location", "routes/location.tsx")] satisfies RouteConfig;
```

## How it works

- **The URL holds the state.** Changing the country navigates to `?country=ie`, and the loader returns that country's cities. No `useEffect` or `useState` is needed, and refresh, back/forward and shared links work.
- **Stale cities are cleared.** The country change submits only `country`, and the loader rejects any city that doesn't belong to it.
- **The selects stay in sync.** The country select shows the pending value during loading. The `key` on the city select resets it when the URL's country or city changes.
- **History stays clean.** `replace: true` avoids adding a history entry for each country change.

This assumes framework mode with server rendering. `LOCATIONS` is also read in the component for the country name, so it ships to the client. With real server-only data, return the name from the loader instead. Without JavaScript, users would have to press "Continue" to load the cities, but `required` on a disabled select doesn't block that first submit.
