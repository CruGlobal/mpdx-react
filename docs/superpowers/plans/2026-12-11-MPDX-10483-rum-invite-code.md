# MPDX-10483 Keep invite codes out of Datadog RUM: Implementation Plan

> **For agentic workers:** this repo's `/implement` runs the build: one builder agent does both tasks and the session commits, then the checker writes unit tests and reviews. Builders write no tests and touch nothing in `src/answer-key/`.

**Goal:** Datadog RUM stores `[REDACTED]` in place of any invite code, and the accept-invite page drops the code from the address bar once it has read it.

**Architecture:** RUM's `beforeSend` (ES5 source text in `pages/_document.page.tsx`) rewrites four address fields on every event before the existing error filter runs. The accept-invite page rewrites the address bar and Next's history state with `window.history.replaceState`, and leaves with `router.replace` instead of `router.push`.

**Tech Stack:** Next.js 15 pages router, Datadog browser RUM SDK v5 (CDN), Jest with Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-11-MPDX-10483-rum-invite-code-design.md`

## Global Constraints

- Replacement text is exactly `[REDACTED]`; the key and its `=` (raw or encoded) stay.
- Pattern, exactly: `/(inviteCode(?:=|%(?:25)*3D))[^&#]*?(?=[&#]|%(?:25)*2[36]|$)/gi`, replaced with `$1[REDACTED]`.
- `beforeSendSource` stays ES5: no imports, `const`, `let`, arrow functions, optional chaining, or regex lookbehind.
- Do not touch `__tests__/util/setup.ts` or any other `.github/CODEOWNERS` path.
- Do not write or edit any test, and nothing in `src/answer-key/MPDX-10483/`. Do not special-case inputs to make tests pass.
- Comments state constraints only (see the user's comment rules in the builder brief); no ticket numbers in app code.

## Review Focus

The checker's unit tests (step 7 of `/implement`) pin these; builders do not write them.

1. The code appears twice in one address (raw and inside an encoded `redirect`): both become `[REDACTED]`.
2. An empty code (`inviteCode=&orgId=org-1`): becomes `inviteCode=[REDACTED]&orgId=org-1`, nothing else changes.
3. A field that is `null`, a number, or missing: left exactly as it was.
4. `window.history.state` is `null` when the page runs: the page still drops the code from the address bar and does not throw.
5. The effect runs a second time on the same mount (for example `router.query` changes): still one PUT, no second cleanup write, no invalid-link message.

---

### Task 1: Scrub invite codes in RUM `beforeSend`

**Files:**

- Modify: `pages/_document.page.tsx` (`beforeSendSource`, and a new module-level pattern constant above it)
- Tests: `src/answer-key/MPDX-10483/rumScrub.test.ts` (exists, do not edit); `pages/_document.page.test.tsx` (exists, must keep passing)

**Interfaces:**

- Consumes: nothing new.
- Produces: `beforeSendSource` keeps its name and its `function (event, context)` shape and still returns `true` or `false`.

- [ ] **Step 1: Confirm the answer keys fail**

Run: `yarn test src/answer-key/MPDX-10483/rumScrub.test.ts`
Expected: the AC1 to AC4 and "every event type" cases fail; AC5, AC6, "missing fields" and "lookbehind" pass.

- [ ] **Step 2: Add the pattern constant and the scrub to `beforeSendSource`**

Define the pattern in TypeScript as a module constant (not exported) and pass only its `.source` into the string with `JSON.stringify`, then build `new RegExp(<source>, 'gi')` inside the function, the way `suppressedErrorPatterns` crosses today. At the top of the function, before `if (event.type !== 'error')`, rewrite each of these only when its current value is a string: `event.view.url`, `event.view.referrer`, `event.resource.url`, `event.error.resource.url`. Guard each parent object (`event.view`, `event.resource`, `event.error`, `event.error.resource`) before reading it. Leave the existing error filtering unchanged below it. Update the comment above `beforeSendSource` only if it would otherwise be wrong.

- [ ] **Step 3: Run the tests**

Run: `yarn test src/answer-key/MPDX-10483/rumScrub.test.ts pages/_document.page.test.tsx`
Expected: all pass.

- [ ] **Step 4: Hand back**

The builder does not commit (CLAUDE.md: the session commits). The session commits `pages/_document.page.tsx` as "MPDX-10483 Scrub invite codes from RUM addresses".

### Task 2: Drop the code from the accept-invite address bar

**Files:**

- Modify: `pages/acceptInvite.page.tsx` (the `useEffect`, and the three `router.push` calls)
- Tests: `src/answer-key/MPDX-10483/acceptInvitePage.test.tsx` (exists, do not edit). `pages/acceptInvite.test.tsx` expects `push`; it will fail after this task, by design. The checker updates it, not the builder.

**Interfaces:**

- Consumes: nothing from Task 1.
- Produces: no new exports.

- [ ] **Step 1: Confirm the answer keys fail**

Run: `yarn test src/answer-key/MPDX-10483/acceptInvitePage.test.tsx`
Expected: all five fail.

- [ ] **Step 2: Clean the address bar in the effect**

In the `useEffect`, after it reads `inviteCode` from `query` and before the `if (accountInviteId && ...)` branching: build a `URL` from `window.location.href`; if its `searchParams` has `inviteCode`, delete it and call `window.history.replaceState({ ...window.history.state, url: clean, as: clean }, '', clean)`, where `clean` is `pathname + search + hash` of that URL. Skip the call entirely when the address has no `inviteCode`. Keep passing the already-read `inviteCode` to `acceptInvite`. Do not use `router.replace` for this: Next's `routeChangeStart` fires for shallow changes too and `_app`'s Loading spinner listens to it.

- [ ] **Step 3: Leave by replacing the page's history entry**

Change the three `router.push` calls (dashboard after an account invite, organization settings after an organization invite, dashboard after an invalid link) to `router.replace` with the same address. Nothing else in the page changes.

- [ ] **Step 4: Run the tests**

Run: `yarn test src/answer-key/MPDX-10483/acceptInvitePage.test.tsx`
Expected: all pass. `pages/acceptInvite.test.tsx` fails on its `push` expectations; report that, do not edit it.

- [ ] **Step 5: Typecheck, lint, hand back**

Run: `yarn lint:ts && yarn eslint pages/_document.page.tsx pages/acceptInvite.page.tsx`
Expected: exit 0.

The builder does not commit. The session commits `pages/acceptInvite.page.tsx` as "MPDX-10483 Drop the invite code from the accept-invite address bar".
