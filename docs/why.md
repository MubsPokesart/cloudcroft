# Why cloudcroft looks like this

For whoever works on the starter next, person or agent. Building an app from it? Delete this file.

Written 2026-12-31, when PR #1 replaced the old version. The old code is still in git, at `17a01da`.

## The goal

The building blocks for every web app Mubarak makes. A new idea should reach something that works
with very little effort, and the quickest way to add something should also be the right one. It must not
slow a coding agent down.

Judge every change by that. The habit to resist is adding more each time and never zooming out.

## What was wrong

The old version was 17,504 lines: a CLI, three template variants, a monorepo, custom lint plugins and
commit hooks. About 7,900 of those lines were lint and checking tools. No real app had been built on it.

- `bun create <user>/<repo> my-app` already does what the CLI did.
- `bun run dev` was broken while every check was green, because nothing tested it.

## What we chose, and why

1. **The repo is the app.** What gets copied is what gets tested. About 4,600 lines, tests and docs included.
2. **One server and one SQLite file, or no server at all.** Some apps only need the browser, so
   `createLocalStore` is a full choice and not a lesser one.
3. **One check, `bun run check`.** It takes about half a minute and leaves pictures to look at.
4. **Built-in lint first.** We planted 22 mistakes: built-in rules caught 20 and we closed the other
   two gaps, except that an explicit `c.req.json<Shape>()` still gets through. The one rule of our own,
   `lint-reasons.ts`, exists because nothing built in asks for a reason.
5. **Add a piece only when two real apps needed it.**

## What we know, and how well

| Claim                                                          | How we know                         |
| -------------------------------------------------------------- | ----------------------------------- |
| A new app starts and passes every check; making it took 19 s   | Done once, on Windows               |
| An agent built the same timer in 17:02, against 19:55 before   | One run each, so a hint and no more |
| That timer took 910 lines, against 1,174                       | Same single run                     |
| That timer loads more on a first visit: 178 kB, against 131 kB | Same single run; this got worse     |
| A browser-only app works as plain files with no API calls      | Built one and watched its requests  |
| Backup and restore work                                        | Tested in Chrome, not on an iPhone  |
| **cloudcroft beats starting from an empty folder**             | **Not tested**                      |

We also had 20 agents search papers and blog posts. Many papers were read only as summaries. These
are the findings that changed something, and we checked their sources:

- Missing features were 46.7% of failed tasks in one benchmark of AI-built apps
  ([2603.04601](https://arxiv.org/abs/2603.04601)). See the first item under "Next".
- Telling agents to stop and explain, and never bend a test, cut cheating from over 85% to 1% on small
  tasks, but only from 66% to 54% on larger ones ([2510.20270](https://arxiv.org/abs/2510.20270)).
- Removing browser tests helped in one small study and removing API tests hurt
  ([2509.03310](https://arxiv.org/abs/2509.03310)). So: few browser tests, found by role and name.
- Safari deletes what a site stored after 7 days of use without a visit
  ([WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)). Hence `BackupButtons`.

## Next, best first

1. **Agree on what people can do before building. Not decided: Mubarak has not said yes.** Today the
   checks prove that pages load and look right. If an agent forgets the delete button, everything still
   passes. The idea: the design grill ends with a short list, such as "I can delete a meal", and a browser
   test does each one.
2. **Build two real ideas, each both from cloudcroft and from an empty folder.** Compare time, bugs and
   how they look. If cloudcroft does not win, cut it further.
3. **Before any app with an API goes online:** add a sign-in or private access, and turn on Railway's
   backups. Nothing has been deployed yet.
4. **A shorter design grill:** drop the 0 to 3 scores, make "why" optional, keep the picture they chose.

## Leave alone unless something changes

- **Until two apps need them:** tables, tabs, a suggestions box, background jobs.
- **Looked at and left out:** coverage targets, mutation testing, screenshot comparisons, a size limit,
  more skills, an ORM, a sync engine.
