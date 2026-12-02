# MPDX-10417 Send people only to MPDX pages after sign-in

Ticket: https://jira.cru.org/browse/MPDX-10417

Risky: yes

It changes sign-in code, which has a code owner. Everything above "Design notes" is written
for the developer to approve. "Design notes" is for the agents that build and test it.

## Why

A link to mpdx.org can send a person on to a different website. Someone could share a real
mpdx.org link that lands people on a fake site that looks like MPDX and asks for their
password. This happens in two places: when a signed-in person opens a login link, and right
after a person signs in with Okta.

## What changes for people who use MPDX

- MPDX only sends people to pages on MPDX. When a link points anywhere else, the person
  lands on their dashboard (or the MPDX home page right after sign-in) instead. There is no
  message when this happens.
- Nothing else changes. Signing in from a page that asked you to sign in still brings you
  back to that page, including when your sign-in runs out in a tab you left open. Signing
  out still goes through Okta's sign-out page. Admins who impersonate someone still land on
  the account list, signed in as that person.

## In scope

- The login page, when a person who is already signed in opens a login link.
- The step right after Okta sign-in and sign-out that decides where to send the person.
- The note that tells the review bot how that step works, so it reviews future changes
  against the new rules.

## Out of scope

- Where Okta's own sign-out page sends people. That comes from a setting, not a link.
- Sending people to other Cru websites after sign-in. Only MPDX pages are allowed.
- The MPDX API.

## Acceptance criteria

1. A signed-in person who opens a login link that points to an MPDX page (for example the
   contacts page with filters) lands on that page, with the same filters. This works whether
   the link names just the page or the full MPDX address.
2. A signed-in person who opens the login page with no page in the link lands on the
   dashboard, as today.
3. A signed-in person who opens a login link that points to another website lands on the
   dashboard, never on the other site. This holds for tricky spellings made to fool a
   simple check, and for look-alike addresses such as mpdx.org.evil.com.
4. A person who is not signed in and opens any login link sees the sign-in page, as today.
5. Right after Okta sign-in, MPDX sends the person to an MPDX page, never to another
   website, whatever the sign-in link asked for. Tricky spellings and look-alike addresses
   count as another website.
6. Signing in from a page that asked you to sign in brings you back to that page, as today.
   This includes when your sign-in runs out in a tab you left open.
7. Signing out still ends on Okta's sign-out page, as today.
8. An admin who starts impersonating someone lands on the account list, signed in as that
   person, as today.

## Questions for the BA

None.

## Design notes

### Where the problem is today

1. `pages/login.page.tsx`, `getServerSideProps`: when there is a session and no
   `mpdx-handoff.impersonate` cookie, it redirects to
   `redirectCookie ?? queryRedirectUrl ?? '/accountLists'` with no check on either value.
2. `pages/api/auth/[...nextauth].page.ts`, the `redirect` callback:
   - `url.startsWith(baseUrl)` lets `https://mpdx.org.evil.com` through.
   - `url.startsWith('/')` then `new URL(url, baseUrl)` turns `//evil.com` and `/\evil.com`
     into `https://evil.com/`.

### What the app sends today (checked on origin/main bce1888b2)

- `loginRedirect` in `pages/api/utils/pagePropsHelpers.ts` (server side) sends
  `/login?redirect=<context.resolvedUrl>`, a path.
- `RouterGuard` (`src/components/RouterGuard/RouterGuard.tsx:18`, wraps every page that
  needs sign-in) sends `/login?redirect=<window.location.href>`, a full address on this
  site, when the session comes back signed out (for example an expired API token in an open
  tab). Its test pins this. This is why full same-site addresses must keep working
  (criteria 1 and 6).
- The login page calls `signIn('okta')` with no `callbackUrl`, so NextAuth returns to the full
  login page address (`https://<site>/login?redirect=...`), which is on this site.
- next-auth 4.24.15 passes `baseUrl` as an origin only (built from `NEXTAUTH_URL`) and runs
  the `redirect` callback on both the `callbackUrl` value and the stored callback-url cookie.
- All five sign-out callers pass `callbackUrl: 'signOut'`.
- The `mpdx-handoff.redirect-url` cookie is set by our code only in
  `pages/api/auth/impersonate/impersonateHelper.ts`, always to `/`. Treat it as untrusted
  anyway and check it like `?redirect=`: `extractCookie` matches the name as plain text, and
  a sibling `*.mpdx.org` site could plant a same-name cookie.
- `NEXTAUTH_URL` is set on every deploy: `amplify.yml` sets it to the preview URL on preview
  branches, and `next.config.ts` exposes it.
- mpdx_api has no link to `/login?redirect=`.

### Approaches

1. **Parse with the URL parser and compare origins (chosen).** Read the value with
   `new URL(value, <base>)` and keep it only if the result has the same origin (scheme,
   host and port). The parser follows the same rules as browsers, so it catches the tricks a
   string check misses: `//host`, `/\host`, tabs or newlines inside the value, and
   `user@host`.
2. String checks such as "starts with `/` and not `//`". Misses the backslash, tab and
   newline tricks, and the next editor has to know all of them.
3. A list of allowed pages. Every new page would need adding, and a missing one would quietly
   send people to the dashboard.

### Design

- One shared helper in `pages/api/auth/` (so it stays under code-owner review; the login page
  itself has no CODEOWNERS entry). Its name is left to the builder.
- Login page:
  - Site origin: `NEXTAUTH_URL` read the way next-auth's `utils/parse-url` reads it (prefix
    `https://` when it does not start with `http`), then parsed for its scheme, host and port.
    If `NEXTAUTH_URL` is unset or does not parse, there is no site origin, and only paths are
    accepted.
  - A value is safe when it either starts with `/` and resolves on the site origin (or on a
    placeholder origin when there is no site origin), or is a full address (it parses with
    `new URL(value)`, no base) whose origin is exactly the site origin. A value with neither
    shape, such as `evil.example.com` or `accountLists`, is not safe.
  - For a safe value, send only the parsed path, query and hash. That output, parsed again
    against the same origin, must still land on that origin, so it never starts with `//`
    or `/\` (inputs like `/.//evil.com` normalize to `//evil.com`). Otherwise it is not safe.
  - A parse error means not safe (wrap `new URL()` in try/catch).
  - Destination: the cookie value if safe, else the `?redirect=` value if safe, else
    `/accountLists`. The cookie keeps winning over `?redirect=`, as today.
- NextAuth callback, in this order:
  1. `url === 'signOut'`: the Okta sign-out address, as today.
  2. `url` starts with `/` and resolves on the same origin as `baseUrl`: the resolved `href`.
  3. `url` is a full address (it parses with `new URL(url)`, no base) on the same origin as
     `baseUrl`: the parsed `href` (not the raw `url`, so the value checked is the value used).
  4. Anything else, including parse errors (try/catch): `baseUrl`.
- Update the callback bullet in `.claude/review/rules/security.md` (around line 80) to
  describe the same-origin check. Draft PR #2330 edits the same bullet; whichever PR merges
  second rebases.

### Test inputs

Login page, `getServerSideProps`, signed in, no `mpdx-handoff.impersonate` cookie,
`NEXTAUTH_URL=https://mpdx.org` unless a line says otherwise (criteria 1 to 3):

- `?redirect=/accountLists/abc/contacts?filters=%7B%7D#top` redirects to exactly that path,
  with its query and hash.
- `?redirect=https://mpdx.org/accountLists/abc/contacts?filters=%7B%7D` redirects to
  `/accountLists/abc/contacts?filters=%7B%7D`.
- No `?redirect=` and no cookie redirects to `/accountLists`.
- Each of these `?redirect=` values redirects to `/accountLists`:
  `https://evil.example.com/path`, `http://evil.example.com`, `//evil.example.com`,
  `/\evil.example.com`, `/` + tab + `/evil.example.com`, `/` + newline + `/evil.example.com`,
  `/.//evil.example.com`, `/%2e//evil.example.com`, `/x/..//evil.example.com`,
  `https://mpdx.org.evil.example.com/`, `https://mpdx.org@evil.example.com/`,
  `http://mpdx.org/x` (other scheme), `evil.example.com`, `accountLists`,
  `javascript:alert(1)`, `//[`.
- `?redirect=https://evil.example.com&redirect=/contacts` (two values; the first is used)
  redirects to `/accountLists`.
- With `NEXTAUTH_URL` unset: `?redirect=https://mpdx.org/contacts` redirects to
  `/accountLists`, and `?redirect=/contacts` redirects to `/contacts`.
- The redirect is never permanent (`permanent: false`).
- Cookie `mpdx-handoff.redirect-url=/` redirects to `/`, even with a `?redirect=` path.
- Cookie `mpdx-handoff.redirect-url=https://evil.example.com` is ignored: with
  `?redirect=/contacts` it redirects to `/contacts`; with no `?redirect=` it redirects to
  `/accountLists`.

Login page, other states (criteria 4 and 8):

- Not signed in: the page renders and does not redirect, whatever `?redirect=` holds.
- With the `mpdx-handoff.impersonate` cookie: the page renders and does not redirect.

NextAuth `redirect` callback, `baseUrl` `https://mpdx.org` (criteria 5 to 7):

- `https://mpdx.org/accountLists?x=1` returns `https://mpdx.org/accountLists?x=1`.
- `https://mpdx.org/login?redirect=%2FaccountLists` returns that same address.
- `/accountLists/abc?x=1#y` returns `https://mpdx.org/accountLists/abc?x=1#y`.
- Each of these returns `https://mpdx.org`: `https://mpdx.org.evil.example.com/`,
  `https://mpdx.org@evil.example.com/`, `https://evil.example.com/?next=https://mpdx.org`,
  `//evil.example.com`, `/\evil.example.com`, `/` + tab + `/evil.example.com`,
  `http://mpdx.org/accountLists` (other scheme), `https://mpdx.org:8443/accountLists`
  (other port), `javascript:alert(1)`, `accountLists` (no leading slash), `//[`, and an
  empty string.
- `signOut` returns the Okta sign-out address, as the existing test checks.
