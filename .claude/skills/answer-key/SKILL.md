---
name: answer-key
description: Write answer-key tests from the spec, before any code exists. Run after /spec.
argument-hint: '[path-to-spec]'
disable-model-invocation: true
---

Write answer-key tests for the spec at $ARGUMENTS.

If the spec says "Risky: yes" and this session wrote the spec or saw the code
discussion, do not write the tests yourself. Start a fresh agent (Agent tool,
not a fork), give it only the ticket, the spec and this skill, and keep its
id. Whoever writes the tests for a risky spec, that agent or a fresh session,
commits them on a new branch answer-key/<KEY>, then switches back to the
ticket branch, so the builders never see them.

1. Read the ticket and the spec. Do not plan the build yet.
2. Write tests that prove the spec has been implemented. Do not implement
   anything. Write at least one test per acceptance criterion. If the spec
   names a feature flag, test with the flag on and off.
3. Test what the user sees and what the system does, not how it is built:
   - no class, method or helper names, unless the spec fixes them
   - for layout, test the spec's rules, not exact pixel positions
4. Put them in src/answer-key/<KEY>/, where the test runner finds them. Check the folder and file names
   don't trip the repo's own checks (linters, scanners, tests that search file
   names or contents).
5. Run them. They must fail because the feature is missing, not because of
   a typo or a bad import. Every answer key must pass `yarn lint:ts` today:
   import only modules, exports and props that exist now, so ESLint passes at
   commit and the typecheck passes at push and in the /implement preflight: test a new module through
   the existing page, route or component that will use it. If a criterion has
   no such entry point, say so in the commit message and leave it to the
   checker's unit tests. Do not push until /pr: pre-push runs the typecheck and
   the tests next to changed files.
6. Commit them. Then read .claude/skills/implement/SKILL.md and follow it for
   this spec, without stopping. (Risky change: whoever wrote the tests stops
   here. A fresh agent tells the session only the commit SHA, the test file
   paths and any question only the developer or the BA can answer; the
   session then reads .claude/skills/implement/SKILL.md and follows it. A
   fresh session tells the developer to run /implement in their main
   session.)

Do not write a plan or app code.
