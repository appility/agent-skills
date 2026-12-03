# A/B test: with and without the progressive-enhancement skill

Two separate tests, each run with `claude -p` from an empty folder: once with the skill installed and once with it disabled.

- **Build** ([prompt-build.txt](prompt-build.txt)): write Country and City selects from scratch. Tests whether Claude starts from a version that works without JavaScript.
- **Review** ([prompt-review.txt](prompt-review.txt)): review a short component with three deliberate faults. Tests whether Claude spots the problems. The faults are planted so there's a known right answer, and both runs review exactly the same code.

Full answers are in [with-skill/](with-skill/) and [without-skill/](without-skill/). The with-skill answers are from the fixed skill (build: version 1.1.0, review: version 1.2.0), run with `--allowedTools Read` so Claude can open the skill's reference files.

## Review: a component with three deliberate faults

| Fault | Without the skill | With the skill |
| --- | --- | --- |
| "Saved jobs" is a clickable `div` | Caught | Caught |
| The select changes page on every change (keyboard users, WCAG 3.2.2) | **Missed**; its fix still changes page on every change and adds a history entry each time | Caught, with the WCAG reference |
| Nothing works without JavaScript or before the page loads | **Missed** | Caught |
| Suggested fix | Same pattern as the original, tidied up | Both layers: an Apply button without JavaScript; with JavaScript, updates on change without a page load, hides the button, keeps focus and doesn't flood history |
| Screen readers told the results changed | Not mentioned | Yes, "Showing jobs in Japan" |

## Build: Country and City selects

| Check | Without the skill | With the skill |
| --- | --- | --- |
| Works without JavaScript | Yes, a Continue button, but it stays on screen with JavaScript too | Yes, a Continue button that becomes "Save" once JavaScript is running |
| No full reload when the country changes | Client-side navigation (`useSubmit`) | Background load (`useFetcher`); URL, history and focus stay put |
| A country picked before the page has loaded | Not handled | Handled |
| Screen readers told the city list changed | **No** | Yes: "3 cities in Ireland", which changes even between countries with the same number of cities |
| Server rejects a city from the wrong country | Yes | Yes |

## Running the generated build code

Both build answers were dropped into a real React Router app, type-checked and tested in a browser with the same ten checks.

| Check | Without the skill | With the skill |
| --- | --- | --- |
| No JS: a button loads the cities | Pass | Pass |
| JS: cities update as soon as the country changes | Pass | Pass |
| JS: no full page reload | Pass | Pass |
| JS: focus stays on Country | Pass | Pass |
| JS: old city cleared when the country changes | Pass | Pass |
| JS: arrow keys never reload the page | Pass | Pass |
| JS: Back button not flooded with entries | Pass | Pass |
| JS: screen readers are told what changed | **Fail** (no status message) | Pass ("3 cities in Japan") |
| JS: message changes between countries with the same count | **Fail** | Pass ("3 cities in France") |
| **Total** | **8 / 10** | **10 / 10** |

Both versions work. The difference is accessibility: without the skill, a screen reader user has no idea the city list changed.

## Summary

Without the skill, Claude writes reasonable React but assumes JavaScript is always there. In the review it missed the keyboard problem and the no-JavaScript problem, and its suggested fix kept both.

With the skill, Claude builds the version that works first and adds JavaScript on top. It caught every planted fault, and its fixes cover both people without JavaScript and people with it.

## What testing changed in the skill

The first with-skill runs exposed two gaps, both because a rule lived only in a reference file that `claude -p` couldn't open:

1. The status message said "3 cities available" rather than naming the country, so switching between two countries with the same count would be silent. Version 1.1.0 moved that rule into the main `SKILL.md`.
2. The review's suggested fix stopped at the no-JavaScript version: a form with an Apply button that everyone had to press, which is worse for most users than the original. Version 1.2.0 tells Claude to give both layers when suggesting a fix.

## Caveats

- Each prompt was run once per version, and answers vary between runs.
- Run non-interactively, `claude -p` needs `--allowedTools Read` to open the skill's reference files. Interactive sessions ask for permission instead.
