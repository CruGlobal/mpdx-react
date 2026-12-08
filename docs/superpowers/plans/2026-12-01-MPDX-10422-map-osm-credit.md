# OpenStreetMap Credit on the Contacts Map Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show "Geodata © OpenStreetMap contributors" in Google's credit row on the contacts map.

**Architecture:** A small `OpenStreetMapCredit` component renders the line. `ContactsMap` creates a `div` when the map loads, pushes it to `map.controls[google.maps.ControlPosition.BOTTOM_RIGHT]`, keeps it in state, and renders the credit into it with `createPortal`. Google then lays the credit out beside its own credits.

**Tech Stack:** React, MUI v7, `@react-google-maps/api`, react-i18next (`Trans`).

**Spec:** `docs/superpowers/specs/2026-12-01-MPDX-10422-map-osm-credit-design.md`

## Global Constraints

- Text: "Geodata © OpenStreetMap contributors". Only "OpenStreetMap contributors" is the link.
- Link: `href="https://www.openstreetmap.org/copyright"`, `target="_blank"`, `rel="noopener noreferrer"`.
- The whole line is one translatable string, through `Trans` with `t` from `useTranslation()`.
- Named exports only. Builders do not write or edit any test, and nothing in `src/answer-key/`.

## Review Focus

- Switching between list and map view remounts the map: there is still exactly one credit.
- Phone width (375px): the line does not cover Google's logo, Google's credit or the zoom buttons.
- The link's keyboard focus ring shows on the light credit background.
- The credit reads as part of the map's credit row (small text, light see-through background), not as app UI.
- Translators get one string with the link inside it, not two halves.

---

### Task 1: Credit component and map control

**Files:**

- Create: `src/components/Contacts/ContactsMap/OpenStreetMapCredit.tsx`
- Modify: `src/components/Contacts/ContactsMap/ContactsMap.tsx` (`onMapLoad` and the JSX inside the map wrapper `div`)
- Tests: answer keys in `src/answer-key/MPDX-10422/` (exist). The checker updates the mock map in `ContactsMap.test.tsx` (it has no `controls` today) and writes unit tests.

**Interfaces:**

- Produces: `export const OpenStreetMapCredit: React.FC` (no props).

- [ ] **Step 1: Run the answer keys and see them fail**

Run: `yarn test src/answer-key/MPDX-10422`
Expected: 5 failed, 2 passed ("Unable to find role="link" and name "OpenStreetMap contributors"").

- [ ] **Step 2: Write `OpenStreetMapCredit`**

`<Trans t={t}>Geodata © <Link ...>OpenStreetMap contributors</Link></Trans>` inside a `Box`. Style it like Google's credit row: `fontSize: 10`, `lineHeight: '14px'`, `px: '6px'`, Roboto/Arial sans-serif, black text on `rgba(255, 255, 255, 0.7)`, `whiteSpace: 'nowrap'`. The link uses `color: 'inherit'`.

- [ ] **Step 3: Mount it as a bottom-right control in `ContactsMap`**

Add `const [creditControl, setCreditControl] = useState<HTMLDivElement | null>(null)`. In `onMapLoad`, create the `div`, push it to `map.controls[window.google.maps.ControlPosition.BOTTOM_RIGHT]`, then `setCreditControl(div)`. Inside the map wrapper `div`, render `{creditControl && createPortal(<OpenStreetMapCredit />, creditControl)}` (`createPortal` from `react-dom`).

- [ ] **Step 4: Run the answer keys and see them pass**

Run: `yarn test src/answer-key/MPDX-10422`
Expected: 7 passed.

- [ ] **Step 5: Lint, typecheck, extract strings**

Run: `yarn eslint src/components/Contacts/ContactsMap && yarn lint:ts && yarn extract`
Expected: no errors. `yarn extract` adds the new string to `public/locales/en/translation.json`, as other feature PRs do. Never hand-edit that file or any other language.

- [ ] **Step 6: Commit**

```bash
git add src/components/Contacts/ContactsMap/OpenStreetMapCredit.tsx src/components/Contacts/ContactsMap/ContactsMap.tsx public/locales/en/translation.json
git commit -m "MPDX-10422 Credit OpenStreetMap on the contacts map"
```
