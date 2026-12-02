**Don't merge yet.** I'm assuming this is a public job search page, server-rendered with React Router v7 in framework mode.

## Blocking

1. **`<div onClick>` for "Saved jobs".** It can't be focused or activated by keyboard and isn't announced as a link. It also lacks open-in-new-tab. Use `<Link>`.
2. **The `<select>` has no label.** Screen reader users aren't told what it filters.
3. **`onChange` calls `navigate` and pushes history every time.** Some browser and keyboard combinations fire `change` on each arrow press, so browsing the options adds several entries and clutters Back. It also raises a WCAG 3.2.2 (On Input) concern.
4. **The select ignores the URL.** On `?country=Japan`, a reload or shared link still shows "Ireland". Back and Forward don't update it either.
5. **Filtering doesn't work without JavaScript or before hydration.** There's no form or `name`, so an early selection triggers nothing.

## Also fix

- `navigate("?country=…")` drops every other query parameter.
- With no `country` parameter, the UI shows "Ireland" even if the results are unfiltered, and Ireland can't be picked without first choosing something else.
- In-place result updates aren't announced to screen readers.

## Suggested replacement

```tsx
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Form, Link, useNavigation, useSearchParams, useSubmit } from "react-router";

const subscribe = () => () => {};

export function Filters() {
  const [params] = useSearchParams();
  const country = params.get("country") ?? "";
  const submit = useSubmit();
  const navigation = useNavigation();
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const [changed, setChanged] = useState(false);

  // Follow Back/Forward without remounting the select (which would lose focus)
  const selectRef = useRef<HTMLSelectElement>(null);
  const previous = useRef(country);
  useEffect(() => {
    if (previous.current !== country && selectRef.current) {
      selectRef.current.value = country;
    }
    previous.current = country;
  }, [country]);

  return (
    <div>
      <Form
        method="get"
        onChange={(e) => {
          setChanged(true);
          submit(e.currentTarget, { replace: true, preventScrollReset: true });
        }}
      >
        {/* Keep other filters; changing country resets pagination */}
        {[...params]
          .filter(([key]) => !["country", "page", "index"].includes(key))
          .map(([key, value], i) => (
            <input key={i} type="hidden" name={key} value={value} />
          ))}
        <label htmlFor="country">Country</label>
        <select id="country" name="country" ref={selectRef} defaultValue={country}>
          <option value="">All countries</option>
          <option value="Ireland">Ireland</option>
          <option value="Japan">Japan</option>
        </select>
        {!hydrated && <button type="submit">Apply</button>}
      </Form>

      <p role="status">
        {changed && navigation.state === "idle"
          ? `Showing jobs in ${country || "all countries"}`
          : ""}
      </p>

      <Link to="/saved">Saved jobs</Link>
    </div>
  );
}
```

Without JavaScript, the Apply button submits a normal GET. After hydration, the button disappears and changing the select updates the results in place.

## Check before merging

- The route's `loader` needs to read `country` from the URL and treat an empty value as all countries. "All countries" is my addition, so if Ireland should be the default, change both the loader and the fallback value.
- I haven't run this code, and I only saw the component, not its route or loader.
- Test with JavaScript disabled, with a keyboard on the select, with Back and Forward, and with a screen reader to confirm the announcement.

If this is an internal tool where JavaScript is guaranteed, you can drop the Apply button and hydration check. The other fixes still apply, and the select should be disabled or tolerate being used before hydration.
