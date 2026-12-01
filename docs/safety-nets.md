# Safety nets: alerts, self-healing, rollback, smoke test

What catches a bad deploy, who hears about it, and how to undo it.

## Who gets told

| What breaks                             | What notices                                             | Who hears                                |
| --------------------------------------- | -------------------------------------------------------- | ---------------------------------------- |
| Users hit errors on mpdx.org            | Datadog RUM monitors `MPDX React ... [prod]`             | Caleb Cox, by email                      |
| One prod page makes users rage-click    | `MPDX React frustration rate by page [prod]`             | Caleb, plus the self-healing agent       |
| Someone runs the alert-path check below | `MPDX React safety-net test [stage]`                     | Caleb, plus the self-healing agent       |
| mpdx.org sign-in or main pages break    | Datadog synthetic `MPDX React Production Synthetic Test` | PagerDuty `MPDX`                         |
| A stage deploy breaks sign-in           | GitHub workflow `Stage smoke test`                       | Whoever started the run, by GitHub email |

Real stage errors (about a dozen a day, mostly hydration warnings and crawlers) alert no one. The stage monitor only fires on the test error, so it proves the alert path without daily noise.

The RUM monitors live in `cru-terraform` at `applications/mpdx/web-react/datadog.tf`. Change who gets told there (`local.rum_alert_handle`), not in the Datadog UI. The prod synthetic is not in Terraform: it is managed in the Datadog UI as test [`dbu-dqa-6nj`](https://app.datadoghq.com/synthetics/details/dbu-dqa-6nj).

For mpdx.org, Datadog sees front-end errors only through the browser RUM SDK (`pages/_document.page.tsx`), and the monitors read RUM. The app also reports errors to Rollbar (`pages/_app.page.tsx`, `pages/api/utils/rollBar.ts`), but those stay in Rollbar: the Rollbar alerts Datadog gets come from the `mpdx_api` project, not this app. Thresholds come from `yarn calibrate-safety-nets`; see `scripts/safety-nets/README.md`.

## Self-healing agent

Caleb's agent runs outside this repo. Monitors that mention `@webhook-self-healing-agent` send it the alert. It looks into the cause and opens a PR here as `app/cru-self-healing-agent`, with the safety-net monitor id in its title. Review those PRs like any other.

## Check the alert path

Run this after changing a monitor, a webhook, or the RUM setup.

The `MPDX React safety-net test [stage]` monitor comes from [CruGlobal/cru-terraform#13703](https://github.com/CruGlobal/cru-terraform/pull/13703). Until that PR is applied, step 3 below gets no email and no agent PR.

1. Open https://stage.mpdx.org/login.
2. In the browser console run `DD_RUM.addError(new Error('Safety net test'))`.
3. Within 5 minutes Caleb gets a `MPDX React safety-net test [stage]` email and the agent opens one PR. Close that PR without merging.

The monitor matches the words `Safety net test` exactly (`local.rum_canary_search` in `datadog.tf`). Change both together.

## Smoke test after each stage deploy

`.github/workflows/stage-smoke-test.yml` runs after every staging update. It waits for stage.mpdx.org to serve the new commit (Amplify takes about 10 minutes), then runs `scripts/stage-smoke-test.sh`, which checks:

- `/login` renders a Sign In button
- the build's JavaScript loads
- Okta sign-in is offered
- the stage GraphQL API answers

Run it by hand from the Actions tab, or locally:

```bash
scripts/stage-smoke-test.sh "$(git ls-remote origin refs/heads/staging | cut -f1)"
```

It stops at the Okta button because CI has no test account. The prod synthetic signs in and opens Contacts, Tasks and Donations every 15 minutes, so a broken logged-in page is caught within 15 minutes of reaching mpdx.org.

## Roll back

Amplify (app `d3dytjb8adxkk5`) builds `main` to mpdx.org and `staging` to stage.mpdx.org. Each push builds and deploys in about 10 minutes.

**Fastest: redeploy the last good build.** Needs AWS console access to the Amplify account.

1. AWS console > Amplify > mpdx-react > the `main` (or `staging`) branch.
2. Open the last build that worked and choose **Redeploy this version**.
3. The site serves the old build in a few minutes. `main` still has the bad commit, so revert it next or the next merge ships it again.

**Always works: revert the commit.** Anyone who can merge a PR can do this.

1. On a new branch, revert the commit the PR landed as: `git revert <commit>` for a squash merge, or `git revert -m 1 <merge commit>` for a merge commit. Push and open a PR.
2. Once it merges to `main`, Amplify rebuilds mpdx.org and `update-staging.yml` carries the revert to stage.

**Stage only.** If the bad change only went to stage through the `On Staging` label, remove the label and revert its merge on `staging`:

```bash
git switch staging && git pull
git revert -m 1 <merge commit of the PR into staging>
git push origin staging
```

Stage is a shared branch. Revert only the merge you mean to, and never force-push it.

To bring the change back to stage later, revert the revert (`git revert <revert commit>`) and push. Re-adding the label does not work: git sees the PR as already merged.

## Drill log

| Date       | Env   | What                                                                                                       | Time to roll back                                                                             | Notes                                                                                        |
| ---------- | ----- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| 2026-11-30 | stage | `git revert` of the latest AIGS-26 merge on `staging` (6594f88b4), then a revert of the revert (34ad2b97d) | 9 min to live (17:38:54 push, 17:47:57 live and smoke test passed, UTC). Restore took 8.5 min | Both "Stage smoke test" workflow runs passed on their own. No Amplify console access needed. |
