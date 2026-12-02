This version works from the server HTML alone, and JavaScript upgrades it. I've assumed framework mode and a user-facing form. I haven't run or type-checked it.

### `app/routes.ts`

```ts
import { type RouteConfig, route } from '@react-router/dev/routes';

export default [route('location', 'routes/location.tsx')] satisfies RouteConfig;
```

### `app/routes/location.tsx`

```tsx
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Form, useFetcher } from 'react-router';

import type { Route } from './+types/location';

// Stand-in for a database or API. In a real app, put this in a .server.ts module.
const countries: Record<string, { name: string; cities: string[] }> = {
  ie: { name: 'Ireland', cities: ['Cork', 'Dublin', 'Galway'] },
  fr: { name: 'France', cities: ['Lyon', 'Marseille', 'Paris'] },
  jp: { name: 'Japan', cities: ['Kyoto', 'Osaka', 'Tokyo'] },
};

export function loader({ request }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const requested = params.get('country') ?? '';
  const country = Object.hasOwn(countries, requested) ? requested : '';
  const cities = country ? countries[country].cities : [];
  const requestedCity = params.get('city') ?? '';

  return {
    countryOptions: Object.entries(countries).map(([code, { name }]) => ({ code, name })),
    country,
    countryName: country ? countries[country].name : '',
    cities,
    // Reject a city that doesn't belong to the country
    city: cities.includes(requestedCity) ? requestedCity : '',
  };
}

const subscribe = () => () => {};

function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}

export default function Location({ loaderData }: Route.ComponentProps) {
  const fetcher = useFetcher<typeof loader>();
  const isHydrated = useHydrated();
  const countryRef = useRef<HTMLSelectElement>(null);
  const [announcement, setAnnouncement] = useState('');

  const { country, cities, city } = fetcher.data ?? loaderData;

  const loadCities = (code: string) =>
    fetcher.load(`/location?country=${encodeURIComponent(code)}`);

  // Catch a country picked before hydration
  useEffect(() => {
    const selected = countryRef.current?.value ?? '';
    if (selected !== loaderData.country) loadCities(selected);
  }, []);

  // Announce background updates only
  useEffect(() => {
    if (!fetcher.data) return;
    const { countryName, cities } = fetcher.data;
    setAnnouncement(
      countryName ? `${cities.length} cities in ${countryName}` : 'No country chosen',
    );
  }, [fetcher.data]);

  return (
    <Form method="get">
      <label htmlFor="country">Country</label>
      <select
        ref={countryRef}
        id="country"
        name="country"
        defaultValue={loaderData.country}
        onChange={(event) => loadCities(event.currentTarget.value)}
      >
        <option value="">Choose a country</option>
        {loaderData.countryOptions.map(({ code, name }) => (
          <option key={code} value={code}>{name}</option>
        ))}
      </select>

      <label htmlFor="city">City</label>
      {/* The key resets the selection when the country changes */}
      <select key={country} id="city" name="city" defaultValue={city}>
        <option value="">
          {cities.length ? 'Choose a city' : 'Choose a country first'}
        </option>
        {cities.map((name) => (
          <option key={name} value={name}>{name}</option>
        ))}
      </select>

      {/* The no-JS way to load cities, and to submit the chosen city */}
      <button type="submit">{isHydrated ? 'Save' : 'Continue'}</button>

      <p role="status">{announcement}</p>
    </Form>
  );
}
```

### How it works

- **Without JavaScript:** pick a country and press Continue. The page reloads with `?country=ie`, and the server renders that country's cities. Pick a city and submit again.
- **With JavaScript:** changing the country calls the same loader through `fetcher.load`. The city list updates without changing the URL, adding history entries or moving focus (WCAG 3.2.2).
- **Accessibility:** both fields are native labelled selects. The status message names the country, so screen readers announce each change, even when two countries have the same number of cities.
- **Validation:** the loader ignores unknown countries and cities that don't match the country.

"Save" only puts both values in the URL. To store them, switch to a `post` form with an `action` that validates the pair again, and give the no-JS Continue button `formMethod="get"`.
