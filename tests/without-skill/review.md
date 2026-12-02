**I wouldn't merge this yet.** The navigation links and the dropdown's state both need fixes.

## Should fix

1. **"Saved jobs" is a clickable `div`.** Keyboard users can't focus or activate it, and screen readers don't announce it as a link. It also loses open-in-new-tab and copy-link. Use `<Link to="/saved">`.

2. **The select ignores the URL.** On `?country=Japan`, a reload or shared link still shows "Ireland". Back and forward navigation can also leave the dropdown out of step with the results.

3. **Ireland looks selected when no filter is set.** With no `country` param, the list may be unfiltered while the dropdown says "Ireland". Choosing Ireland then fires no `onChange`. Add an "All countries" option, or apply a real default wherever the param is read.

4. **Changing country wipes other query params.** `navigate("?country=Japan")` replaces the whole query string, so something like `?q=react&sort=date` is lost. `useSearchParams` lets you update only `country`.

5. **The select has no label.** Screen reader users aren't told what it filters.

## Suggested version

```jsx
import { Link, useSearchParams } from "react-router"; // or "react-router-dom", to match your project

export function Filters() {
  const [searchParams, setSearchParams] = useSearchParams();
  const country = searchParams.get("country") ?? "";

  function handleCountryChange(e) {
    const next = new URLSearchParams(searchParams);
    if (e.target.value) next.set("country", e.target.value);
    else next.delete("country");
    // If you paginate, also reset it here, e.g. next.delete("page")
    setSearchParams(next);
  }

  return (
    <div>
      <label>
        Country
        <select value={country} onChange={handleCountryChange}>
          <option value="">All countries</option>
          <option value="Ireland">Ireland</option>
          <option value="Japan">Japan</option>
        </select>
      </label>
      <Link to="/saved">Saved jobs</Link>
    </div>
  );
}
```

## Your call

- **History:** each country change adds a history entry, as your current code does. If Back should leave the page instead of stepping through filter choices, use `setSearchParams(next, { replace: true })`.
- **Unknown values:** a URL like `?country=Spain` matches no option, so validate the param wherever you use it to filter.

I reviewed only the snippet and haven't run the suggested version. I didn't create any files.
