# MPDX-10417 Same-site sign-in redirects Implementation Plan

> **For agentic workers:** this repo's /implement rules apply. Builders write app code only:
> never write or edit a test, and touch nothing in `src/answer-key/`. Do not special-case
> inputs to make tests pass. The checker writes the unit tests afterwards.

**Goal:** The login page and the NextAuth `redirect` callback send people only to addresses on
this site.

**Architecture:** One helper module in `pages/api/auth/` (code-owned) parses each value with the
WHATWG URL parser and compares origins. The login page and the callback both call it.

**Tech Stack:** Next.js 15 Pages Router, next-auth 4.24.15, TypeScript, Jest.

**Spec:** `docs/superpowers/specs/2026-12-02-MPDX-10417-login-open-redirect-design.md`
(read its Design notes and Test inputs in full).

## Global Constraints

- Named exports only. No default export in the new module.
- No user-visible text changes, so no new `t()` strings.
- Comments only for invariants the code cannot show (global rule): no ticket numbers or
  incident narration in app code.
- `pages/login.page.tsx` must not read `NEXTAUTH_URL` at module load: read it when
  `getServerSideProps` runs, so a changed env in tests and previews is honoured.

## Review Focus

1. `NEXTAUTH_URL` with a trailing slash or path (`https://mpdx.org/`): compare `.origin`, never
   the raw string.
2. CR or LF inside `?redirect=`: the parser strips them; the destination must never carry a raw
   CR or LF into the `Location` header.
3. Non-ASCII or percent-encoded paths (`/contacts/é`, `/%5C%5Cevil.com`): stay on site and come
   back as the parser's encoded path.
4. A repeated `?redirect=` (array): the first value is checked, as `getQueryParam` already does.
5. Sign-in return trip from `RouterGuard` with a full address that has its own encoded query
   (`https://mpdx.org/accountLists/abc/contacts?filters=%7B%22a%22%3A1%7D`): lands on that path
   with the query intact.

---

### Task 1: Same-site redirect helper and both call sites

**Files:**

- Create: `pages/api/auth/sameSiteRedirect.ts`
- Modify: `pages/login.page.tsx:114-122` (the `session && !impersonateCookie` branch)
- Modify: `pages/api/auth/[...nextauth].page.ts:189-202` (the `redirect` callback)
- Modify: `.claude/review/rules/security.md:80-84` (the NextAuth `redirect` callback bullet)

**Interfaces:**

- Produces, in `pages/api/auth/sameSiteRedirect.ts`:
  - `sameSitePath(value: string | undefined, siteUrl: string | undefined): string | undefined`
    Returns the parsed `pathname + search + hash` when `value` is safe per the spec's login-page
    rule (a leading-`/` path on the site origin, or a placeholder origin when `siteUrl` is unset
    or unparsable; or a full address, parsed with no base, whose origin equals
    `new URL(siteUrl).origin`). Returns `undefined` otherwise, including parse errors and an
    output that, parsed again against the same origin, leaves it.
  - `sameOriginUrl(url: string, baseUrl: string): string | undefined`
    Returns the parsed `href` when `url` is a leading-`/` path that resolves on
    `new URL(baseUrl).origin`, or a full address (no base) with that exact origin. Returns
    `undefined` otherwise, including parse errors.

- [ ] **Step 1: Create `pages/api/auth/sameSiteRedirect.ts`** with the two functions above. Use
      try/catch around every `new URL()`. One short comment on `sameSitePath` stating the invariant:
      the returned value is always a path that stays on the site origin when a browser resolves it,
      so it never starts with `//` or `/\`.

- [ ] **Step 2: Login page.** In the signed-in branch, the destination becomes
      `sameSitePath(redirectCookie, siteUrl) ?? sameSitePath(queryRedirectUrl, siteUrl) ?? '/accountLists'`,
      with `siteUrl = process.env.NEXTAUTH_URL` read inside `getServerSideProps`. Keep
      `permanent: false`. Nothing else in the file changes.

- [ ] **Step 3: NextAuth callback.** Order: `url === 'signOut'` returns the Okta sign-out
      address exactly as today; else `sameOriginUrl(url, baseUrl) ?? baseUrl`.

- [ ] **Step 4: Review rule.** Rewrite the callback bullet in `.claude/review/rules/security.md`
      to say: the callback returns only same-origin addresses (a leading-`/` path or a full address
      whose origin equals `baseUrl`'s), parsed with the URL parser, plus the `signOut` special case;
      everything else falls back to `baseUrl`; the login page's `?redirect=` and handoff cookie go
      through the same helper; any new branch needs scrutiny. Keep the bullet's length about the
      same. Draft PR #2330 edits this bullet too; keep the `AUTH_PROVIDER === 'OKTA'` wording out
      of the new text so the later rebase is trivial.

- [ ] **Step 5: Verify.**
      Run: `yarn lint:ts` → no errors.
      Run: `yarn eslint pages/login.page.tsx 'pages/api/auth/[...nextauth].page.ts' pages/api/auth/sameSiteRedirect.ts` → no errors.
      Run: `yarn test pages/login.page.test.tsx 'pages/api/auth/'` → all pass (existing tests are
      not edited; report any that fail instead of changing them).

- [ ] **Step 6: Commit** the four files as `MPDX-10417 Send sign-in redirects only to this site`
      with the `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer.
