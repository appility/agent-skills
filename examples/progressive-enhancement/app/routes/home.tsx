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
