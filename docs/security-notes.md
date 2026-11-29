# Security review notes

## Dependency audit

Command: `npm audit --omit=dev` from the repository root on 2026-11-29.

Result: **6 vulnerabilities (4 high, 2 moderate)**. The installed versions were Prisma 6.19.3, `deepmerge-ts` 7.1.5, `effect` 3.21.0, and React Router / `react-router-dom` 6.30.6. The current audit offers Prisma 7.10.1 and React Router 7.18.7, both major-version upgrades.

| Finding | Affected packages | Decision |
|---|---|---|
| [GHSA-ggr8-5vv4-36mx](https://github.com/advisories/GHSA-ggr8-5vv4-36mx), high: stack exhaustion in recursive deep merges | `deepmerge-ts` -> `@prisma/config` -> `prisma` | Leave unchanged. npm audit offers Prisma 7.10.1, a major update. The project pins Prisma 6 and there is no non-breaking update reported. |
| [GHSA-7589-6fvf-x4pw](https://github.com/advisories/GHSA-7589-6fvf-x4pw), high: ReDoS in compiled schema template-literal regular expressions | `effect` -> `@prisma/config` -> `prisma` | Leave unchanged. npm audit offers Prisma 7.10.1, a major update. The project pins Prisma 6 and there is no non-breaking update reported. |
| [GHSA-wrjc-x8rr-h8h6](https://github.com/advisories/GHSA-wrjc-x8rr-h8h6), moderate: backslash open redirect in links and navigation | `react-router` -> `react-router-dom` | Leave unchanged. npm audit offers React Router 7.18.7, a major update. The project pins React Router 6 and there is no non-breaking update reported. |
| [GHSA-337j-9hxr-rhxg](https://github.com/advisories/GHSA-337j-9hxr-rhxg), moderate: constructor injection in SSR error deserialization | `react-router` -> `react-router-dom` | Leave unchanged for the same major-version constraint. The application is a client-rendered Vite app and does not use React Router SSR hydration. |

The audit also lists `@prisma/config`, `prisma`, `react-router-dom`, and their transitive dependencies as affected package nodes. No `npm audit fix` command was run and no dependency versions were changed.

Fresh-clone `npm ci` on 2026-11-29 also reported the same six advisories. It emitted a deprecation warning for the installed ESLint 9.39.5 and Prisma's legacy `package.json#prisma` configuration; the app still generated the Prisma 6 client, migrated and seeded both fresh databases, and passed verification. The pinned Prisma 6 stack is retained; the legacy configuration warning should be addressed before a future Prisma 7 upgrade.

## Repository history scan

On 2026-11-29, scanned all reachable Git history for private-key PEM blocks, AWS access keys, GitHub tokens, Slack tokens, Google API keys, and Stripe live secret keys. The scan found zero matches. This was a targeted local pattern scan, not a guarantee against every secret format.

## Error responses and logs

The Express error handler returns only the generic `INTERNAL_ERROR` body for unexpected failures. Its test checks that response JSON has no stack field or stack trace. The logger redacts cookie, authorization, set-cookie, and request password fields; `logger.test.js` verifies the configured logger options remove those values from output.
