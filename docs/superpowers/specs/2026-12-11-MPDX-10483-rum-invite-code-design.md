# MPDX-10483: Keep invite codes out of Datadog on the accept-invite page

## Why

When someone is invited to share an account or to be an organization admin,
MPDX emails them a link. The link holds a secret invite code. Anyone who has the
code can accept the invite, so it has to reach only the person invited.

Datadog records the address of every page people visit in MPDX, and the address
of every request those pages make. Today that includes the full invite link, code
and all. Datadog keeps about 15 days of this data. In that window, 108
accept-invite page views had the code in their address (the ticket's 109 counted
30 days, part of which has since expired). Sign-in pages and the page people went
to next had it too. Anyone with Datadog access can read those codes, and an
invite that has not been accepted yet could be accepted by someone else.

The server side already keeps the code out of its mail logs (MPDX-10480). This is
the web app's half.

## What changes for people who use MPDX

- Accepting an invite from the email link works the same as today.
- Once the accept-invite page has read the code from the link, the code drops out
  of the browser's address bar. The rest of the address stays. The page does not
  reload or show the loading spinner for it.
- When the accept-invite page sends the person on (to the dashboard, to the
  organization settings tab, or away from a bad link), it takes its own place in
  the browser's history. So the Back button skips it and goes to wherever the
  person was before opening the link. Today, Back returns to the accept-invite
  page and tries the invite again.
- Because the code has left the address, reloading the accept-invite page (for
  example after a failed accept) no longer tries the invite again. It shows the
  "Invalid invite URL" message and goes to the dashboard, the same as any link
  missing a part. To try again, the person opens the email link again.
- Wherever an address Datadog records holds an invite code, the code shows as
  `[REDACTED]`.

## In scope

- The page and request addresses Datadog's browser monitoring records, on every
  page, wherever an invite code appears in them. This covers the accept-invite
  page, the sign-in page a signed-out person passes through first, the page
  people go to next, and the Google Analytics hits Datadog sees go out.
- Removing the code from the address bar on the accept-invite page.

## Out of scope

- Google Analytics itself. The page's first Google Analytics hit still sends the
  full address, code included, to Google. Only Datadog's copy of that hit is
  cleaned. Proposed as its own ticket.
- Datadog Session Replay recordings. Each recording stores the full page address
  when it starts and at each new page, and the cleaning step this change uses
  cannot reach it. On the sign-in page the code stays in the address the whole
  time, so a recording made there keeps it. One session in five is recorded.
  Proposed as its own ticket.
- Rollbar error reports from the accept-invite page, which carry the page
  address. Not checked.
- Error messages and stack traces Datadog records. None held a code in the 15
  days checked.
- The sign-in page's own address bar. It still holds the code inside its "come
  back to" part until sign-in finishes. Only Datadog's copy is cleaned.
- The browser's own history list, which still holds the full link the person
  opened.
- Old-style invite links (`/account_lists/.../accept_invite/...` and
  `/organizations/.../accept_invite/...`), which carry the code under another
  name. Invite emails no longer use them, and Datadog holds none in the last 15
  days, either as a page or inside a sign-in page's address.
- Removing codes Datadog already holds. They age out with Datadog's retention.
- Server logs and the invite API.

## Acceptance criteria

1. When someone opens an invite link, the page address Datadog records for that
   visit shows the invite code as `[REDACTED]`. Which account or organization and
   which invite stay as they were. This holds for both account invites and
   organization invites, and wherever the code sits in the address.
2. On the next page that person visits, the "came from" address Datadog records
   also shows the code as `[REDACTED]`.
3. When a request's address holds an invite code, Datadog records it with the
   code as `[REDACTED]`. This includes a Google Analytics hit that carries the
   page address inside it.
4. When a signed-out person opens an invite link and is sent to sign in first,
   the sign-in page address Datadog records shows the code as `[REDACTED]`, even
   though there the code sits inside the "come back to" part of the address.
5. Addresses with no invite code reach Datadog unchanged, including an
   accept-invite address with no code.
6. Errors Datadog drops today are still dropped, and errors it keeps are still
   kept.
7. Once the accept-invite page has read the code, the code is gone from the
   address bar. The rest of the address, including anything after a `#`, stays.
   The page does not reload or show the loading spinner for it. This holds
   whether the link is good or is missing a part.
8. The invite is still accepted with the code from the link, once. On success
   the person sees today's success message and goes where they go today (their
   dashboard for an account invite, the organization settings tab for an
   organization invite). On failure they see today's error.
9. A link missing any part still shows today's "Invalid invite URL" error and
   sends the person to their dashboard.
10. After the accept-invite page sends the person on, Back does not return to
    it. Reloading the accept-invite page shows the "Invalid invite URL" error and
    goes to the dashboard. The code never comes back into the address bar.
11. On staging, after opening an invite link with a made-up code, a Datadog
    search for that code finds nothing, and the visit's address in Datadog shows
    `[REDACTED]`.

Risky: no

## Questions for the BA

None.

## Decided by the build pane (overrule any of these)

- The code is replaced with `[REDACTED]`, not removed, the same text the API's
  mail log cleaning uses (MPDX-10480). The address still shows that the link had
  a code.
- Datadog's copy is cleaned on every page, not only the accept-invite page,
  because the code also shows up on the sign-in page and on the page people go to
  next.
- The code leaves the address bar on every visit that carries one, including a
  link missing a part, so no history entry keeps it.
- The page leaves by taking its own place in history, not by adding a new
  entry. Without that, Back from the dashboard would land on the cleaned page,
  which has no code, so it would show "Invalid invite URL" and send the person
  forward again every time.
- One builder agent makes the change, not a multi-agent build: the change is two
  small edits. The roles stay apart: the builder writes no tests, and the
  checker writes no app code.

## Design notes

- RUM's `beforeSend` is `beforeSendSource` in `pages/_document.page.tsx`. It is
  ES5 source text, injected into `dataDogRumScript`, so it can use no imports,
  `const`, arrow functions, optional chaining, or regex lookbehind. Today it
  returns `true` for every non-error event at its first line. The scrub has to
  run first, on every event type, before the existing error filtering. Leave the
  error filtering as it is.
- Scrub these fields, each only when its current value is a string:
  `event.view.url`, `event.view.referrer`, `event.resource.url`,
  `event.error.resource.url`. Verified in browser SDK 5.35.1 (what
  `datadog-rum-v5.js` serves), `assembly.ts` and `limitModification.ts`:
  `beforeSend` may change `view.url` and `view.referrer` on view, error,
  resource, action, long_task and vital events, `resource.url` on resource
  events, and `error.resource.url` on error events. RUM keeps a change only on a
  listed field and only when the new value has the same type. Every event gets
  `view.url` and `view.referrer` from the URL context.
- Pattern, run on 2026-12-11 against every test input below:
  `/(inviteCode(?:=|%(?:25)*3D))[^&#]*?(?=[&#]|%(?:25)*2[36]|$)/gi`, replaced
  with `$1[REDACTED]`. It matches the key with `=` or an encoded `=` (`%3D`,
  `%3d`, `%253D`, ...), then the value up to the next raw or encoded `&` or `#`,
  or the end. Raw form: the page itself. Once encoded: the sign-in page's
  `redirect` value (`loginRedirect` uses `encodeURIComponent`), and the `dl`
  value in a Google Analytics `/g/collect` hit. Twice encoded: a Google
  Analytics `dr` value holding a sign-in address. Running it twice changes
  nothing.
- Define the pattern in TypeScript and pass only its source into
  `beforeSendSource` as data (`new RegExp(${JSON.stringify(source)}, 'gi')`),
  the way `suppressedErrorPatterns` crosses today. A call to an imported helper
  would compile to a module lookup that does not exist in the browser script.
- Why the scrub carries the fix, not the address bar change (SDK 5.35.1,
  `trackViews.ts` `areDifferentLocation` and `urlContexts.ts`): a query-only
  change does not start a new view, view events keep the address the view
  started with, and the next view's `view.referrer` is the previous view's
  starting address.
- Address bar: in the `useEffect` of `pages/acceptInvite.page.tsx`, once it has
  read the query, if the current address (`window.location`) has an `inviteCode`
  parameter, drop it with `window.history.replaceState`. Not `router.replace`:
  `_app`'s global Loading listens to `routeChangeStart`, which Next 15 fires even
  for a shallow replace, so the spinner would flash
  (`src/components/HrTools/MpdSupervisorReport/MpdSupervisorReportContext.tsx`
  avoids it the same way). Unlike that file, write a cleaned state too:
  `{ ...window.history.state, url: <clean>, as: <clean> }`, where `<clean>` is
  the path, query and hash with `inviteCode` removed. Next's pages router reads
  `url` and `as` from `history.state` on Back and Forward and writes `as` back to
  the address bar, so keeping the old state would put the code back. `/acceptInvite`
  is not a dynamic route, so `url` and `as` are the same.
  Keep `__N`, `options` and `key`: on Back, Next 15.0.3 ignores a state without
  `__N` (`router.js:1608`) and reads `state.options` (`1613`, `1641-1645`).
  Next writes its own starting state before the first render
  (`client/index.js:698-726`), so it cannot overwrite ours.
- `router.query` keeps the code in memory, so the effect does not run again
  because of this, and the code passed to `acceptInvite` is the value already
  read. Do it in every branch, before the branch: it is synchronous, so it cannot
  race the invalid-link branch's navigation.
- The page's three ways out (dashboard after an account invite, organization
  settings after an organization invite, dashboard after a bad link) change from
  `router.push` to `router.replace`, so the accept-invite entry leaves history.
- Signed-out path, for reference: `ensureSessionAndAccountList` calls
  `loginRedirect`, which sends the person to
  `/login?redirect=<encodeURIComponent(resolvedUrl)>`.
- Files: `pages/_document.page.tsx` and `pages/acceptInvite.page.tsx`. Neither
  is in `.github/CODEOWNERS`, so Risky is no.
- Test approach. `beforeSend`: evaluate the source the way
  `pages/_document.page.test.tsx` does,
  `new Function('return ' + beforeSendSource)()`, call it with plain event
  objects, and read the mutated event. The accept-invite page: render it the way
  `pages/acceptInvite.test.tsx` does, with `TestRouter` and a router object
  holding `isReady: true`, `pathname: '/acceptInvite'`, `query`, `push` and
  `replace` mocks, and `global.fetch` mocked. `__tests__/util/setup.ts:66-68`
  swaps `window.location` for a frozen copy of `http://localhost/`, so
  `history.replaceState` does not move it. In the test file only: in
  `beforeAll`, `Object.defineProperty(window, 'location', { value: document.location, configurable: true })`;
  put the setup's copy back in `afterAll`; and reset with
  `window.history.replaceState(null, '', '/')` in `afterEach`. Do not change
  `setup.ts`: CODEOWNERS owns it. Before rendering, seed the address with
  `window.history.replaceState(seed, '', <addr>)`, where `seed` is
  `{ url: <addr>, as: <addr>, options: { locale: undefined }, __N: true, key: 'k' }`,
  and afterwards read `window.location` and `window.history.state`. The page
  tests cannot show Back, reload (criterion 10) or the spinner (criterion 7)
  directly: they show the cleaned `history.state`, that the page leaves with
  `replace` and never `push`, and that neither is called before `fetch`
  resolves. Criteria 10 and 11 are checked on staging.
- Test inputs. The fake code is `secret-code-1`. After the scrub, no output
  holds `secret-code-1`, and each holds `[REDACTED]` where the code was:
  - `https://mpdx.org/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=secret-code-1`
    becomes `...&inviteCode=[REDACTED]`.
  - `https://mpdx.org/acceptInvite?inviteCode=secret-code-1&orgId=org-1&orgInviteId=inv-1`
    becomes `?inviteCode=[REDACTED]&orgId=org-1&orgInviteId=inv-1`.
  - `https://mpdx.org/acceptInvite?orgId=org-1&inviteCode=secret-code-1#top`
    becomes `...&inviteCode=[REDACTED]#top`.
  - `https://mpdx.org/login?redirect=%2FacceptInvite%3FaccountListId%3Dal-1%26accountInviteId%3Dinv-1%26inviteCode%3Dsecret-code-1`
    becomes `...%26inviteCode%3D[REDACTED]`.
  - `https://mpdx.org/login?redirect=%2FacceptInvite%3FinviteCode%3Dsecret-code-1%26orgId%3Dorg-1`
    becomes `...%3FinviteCode%3D[REDACTED]%26orgId%3Dorg-1`.
  - Lower-case hex: `https://mpdx.org/login?redirect=%2facceptInvite%3finviteCode%3dsecret-code-1%26orgId%3dorg-1`
    becomes `...%3finviteCode%3d[REDACTED]%26orgId%3dorg-1`.
  - `https://www.google-analytics.com/g/collect?v=2&dl=https%3A%2F%2Fmpdx.org%2FacceptInvite%3ForgId%3Dorg-1%26inviteCode%3Dsecret-code-1&dt=MPDX`
    becomes `...%26inviteCode%3D[REDACTED]&dt=MPDX`.
  - `https://www.google-analytics.com/g/collect?dr=https%3A%2F%2Fmpdx.org%2Flogin%3Fredirect%3D%252FacceptInvite%253FinviteCode%253Dsecret-code-1%2526orgId%253Dorg-1&dt=x`
    becomes `...%253FinviteCode%253D[REDACTED]%2526orgId%253Dorg-1&dt=x`.
  - Unchanged: `https://mpdx.org/accountLists/al-1?redirect=x` and
    `https://mpdx.org/acceptInvite?accountListId=al-1&accountInviteId=inv-1`.
  - `beforeSendSource` holds no `(?<` (lookbehind), since Node would run it but
    older Safari would not.
  - Event shapes: a `view` event with the code in `view.url` and in
    `view.referrer`; a `resource` event with it in `view.url` and
    `resource.url`; an `action` and a `long_task` event with it in `view.url`;
    an `error` event with it in `view.url` and `error.resource.url` whose message
    matches no suppressed pattern (kept, scrubbed). An `error` event whose message
    holds a suppressed pattern is still dropped. Events missing `view`,
    `resource` or `error` do not throw, and gain no new fields.
  - Page, account invite. Address and query
    `/acceptInvite?accountListId=al-1&accountInviteId=inv-1&inviteCode=secret-code-1`.
    After render: `window.location.search` is
    `?accountListId=al-1&accountInviteId=inv-1`; `window.history.state.url` and
    `.as` hold no `inviteCode`, and `window.history.state` equals
    `{ ...seed, url: clean, as: clean }` exactly, where `clean` is
    `/acceptInvite?accountListId=al-1&accountInviteId=inv-1`; `fetch` gets
    exactly one PUT whose body's `data.attributes.code` is `secret-code-1`;
    `push` and `replace` are not called before `fetch` resolves; then today's
    success message and `replace` (never `push`) to `/accountLists/_/`.
  - Page, organization invite. `/acceptInvite?orgId=org-1&orgInviteId=inv-1&inviteCode=secret-code-1#top`:
    the same, with `?orgId=org-1&orgInviteId=inv-1` left, `window.location.hash`
    still `#top`, and `replace` to today's organization settings address.
  - Page, failed accept (`fetch` resolves `ok: false`): today's error, and the
    address still has no code.
  - Page, link missing a part. `/acceptInvite?inviteCode=secret-code-1` with
    query `{ inviteCode: 'secret-code-1' }`: today's invalid-link error, a
    `replace` (never `push`) to `/accountLists/_/`, no `fetch`, and the address
    has no code.
  - Page, no code in the address (today's tests, which leave jsdom at `/`):
    `window.history.replaceState` is not called by the page.
- Staging check (criterion 11): open
  `/acceptInvite?accountListId=<a staging account list>&accountInviteId=x&inviteCode=mpdx10483-check-<random>`
  signed in, and again signed out. The accept fails, which is fine, and the
  page stays. Reload it: expect the invalid-link message and the dashboard.
  Open the link again and click through to another page by hand, so a next view
  exists (criterion 2). Then search RUM by field, since free-text search may
  not scan every field: `@view.url`, `@view.referrer`, `@resource.url` and
  `@error.resource.url` matching `*<the made-up code>*`. Expect no events.
  Expect the accept-invite view's `@view.url` to hold `inviteCode=[REDACTED]`,
  and the sign-in view's to hold `inviteCode%3D[REDACTED]`. Back after a
  successful accept needs a real invite: use one sent to a staging account if
  one is at hand, or leave it to the unit tests.
