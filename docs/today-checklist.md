# Frontend completion checklist

30 November 2026. This checklist follows `docs/PROGRESS-frontend.md` on upstream main. The release branch starts from upstream commit `e169997`, which already has the analytics API. The earlier deployment worktree has local edits and was left in place. GitHub lists the frontend fork as `prateeekbuilds/skilllBridge`. No Stitch exports were in the repository, so the trends page uses the existing Tailwind palette, page layout and shared components.

- [x] Day 6. Confirm Vercel deployment and the live API rewrite. The existing deployment served the SPA deep link and returned HTTP 200 for health. Registration and login set an HttpOnly, Secure, SameSite=Lax session cookie through the Vercel origin.
- [x] Day 7. Review merged changes and resolve frontend leftovers. Compared the current frontend with its contracts and plan. The trends page, fixes and documentation are recorded below.
- [x] Day 15. Complete the trends page. The protected `/trends` route reads the real analytics API and displays all three counts in server order. It has loading, empty, error with Retry, and success states. The dashboard was already complete.
- [x] Day 18. Run live regression. Two Chrome sessions exercised registration, sign-in, profiles, discovery, project draft/edit/publish, owner-only matching, apply/withdraw/reapply/accept, team membership, exchange request/accept/complete and notification reads. The deployed client required a refresh after logout. Profile link verification was completed against the fixed branch. The QA project was archived.
- [x] Day 19. Fix frontend defects. Fixed logout, session-expiry feedback, and restoration of protected URLs with filters and fragments. Mapped profile link types to the API enum, validated HTTPS links and duplicates, preserved unsaved sections during refetch, and removed the unsupported skill level. Added the documented status filter, clarified the exchange cancellation confirmation, and fixed navbar overflow at tablet widths.
- [x] Day 20. Finish README and screenshots. Captured project discovery, teammate matching and skill trends at desktop and mobile widths with real local demo records. Updated [README](../README.md), [frontend specification](07_FRONTEND_SPEC.md) and [client code tour](CODE_TOUR_CLIENT.md).
- [ ] Day 21. Feature freeze and production rollout. The submission branch is ready for review. The existing Vercel production project is owned by the teammate's account and deploys upstream main. The branch needs a merge or a deployment by an authorized project member before production can serve these changes.
- [ ] Days 22–31. Buffer, rehearsal, code defence and final checks.
  - [ ] Day 22. Repeat live regression after the new build is deployed.
  - [x] Day 23. Review available project feedback and resolve the frontend issues found. No teacher feedback was recorded in the repository.
  - [x] Day 24. Check copy and layout in Chrome at 360, 768, 1024, 1280 and 1440 px across all 18 routes. Axe reported no WCAG A/AA violations on the trends screen at 360 and 1280 px. Mobile widths were simulated in Chrome.
  - [x] Day 25. Refresh the client code tour and defence questions for trends and the session flow.
  - [ ] Day 26. Practise the viva with the teammate. The written walkthrough is ready.
  - [x] Day 27. Run a technical rehearsal with two browser sessions on the existing live release.
  - [ ] Day 28. Deploy the final release. The upstream `v1.0.0` and `v1.0.0-rc` tags are already in place.
  - [x] Day 29. Repeat the browser workflow locally and verify installation from a fresh checkout with Node 22 and PostgreSQL 16.
  - [ ] Day 30. Inspect the final live UI after deployment. The current Vercel origin and proxied API are responding.
  - [ ] Day 31. Submit the capstone on 2 December after the final production check.

## Verification

- `npm run verify` passed on Node 22 with PostgreSQL 16. 177 server tests and 112 client tests passed. ESLint, oxlint and the Vite production build passed.
- Local Chrome also covered the project status lifecycle, category and skill filters, empty results, pagination, application rejection, exchange rejection and cancellation, modal keyboard focus, session expiry, and analytics loading and retry. The empty analytics response is covered by a client test.
- The first local server test run used the development database despite the separate test env file. The catalogue was reseeded. Pre-existing development records could not be verified. Later runs passed the test database URL explicitly and used a disposable PostgreSQL instance. The README includes the explicit test command.
- The existing production release was tested with disposable accounts ending in `62db91@qa.skillbridge.test` and `520e52@qa.skillbridge.test`. The QA project was archived. The four accounts remain because there is no self-service deletion in the app.

## Files

- Added `client/src/api/analytics.js`, `client/src/pages/TrendsPage.jsx` and `client/src/pages/TrendsPage.test.jsx`.
- Updated the app, auth context, protected route and both layouts. The affected pages are Login, Register, Edit Profile and Projects. Shared changes are in ExchangeCard, ProjectFilters and SkillPicker. The app, exchange, profile and project suites include regression coverage.
- Added this checklist and four images in `docs/screenshots/`. Updated `README.md`, `docs/07_FRONTEND_SPEC.md`, `docs/CODE_TOUR_CLIENT.md`, `docs/PROGRESS.md` and `docs/PROGRESS-frontend.md`.

## Backend gaps

No endpoint is missing for the requested frontend. The trends integration uses authenticated `GET /api/analytics/skill-demand` with no parameters or request body. The server returns up to 20 rows sorted by open-project demand.

```ts
{
  data: Array<{
    id: number;
    name: string;
    openProjectsNeedingIt: number;
    studentsWhoKnowIt: number;
    studentsWhoWantIt: number;
  }>;
}
```

There are no mock services in the release.
