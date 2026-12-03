# GitHub sign-in

SkillBridge can let a student sign in with GitHub. OAuth 2.0 is a standard way for an application to ask a person to authorize limited access to an account at another service. SkillBridge requests the GitHub profile and email scopes, reads an identity and a verified primary email, then creates or finds a SkillBridge account. It does not use GitHub as the app's session system.

## Authorization Code flow

The browser follows a normal link to SkillBridge. The server creates a random state value, saves it in a short-lived cookie, and redirects the browser to GitHub. GitHub asks the student to approve access and sends the browser back to the callback with a temporary authorization code and the state value. The server compares that value with its cookie, exchanges the code directly with GitHub using the server-only client secret, and reads the profile and verified email. SkillBridge links or creates the user, creates its own session, and redirects the browser to the app home page.

The OAuth roles in this implementation are:

| OAuth role | SkillBridge part | What it does |
|---|---|---|
| Resource owner | Student using the browser | Chooses whether to authorize the requested GitHub access. |
| Client | SkillBridge Express OAuth module | Requests authorization and exchanges the code using its client credentials. |
| Authorization server | GitHub OAuth service | Asks for consent and issues the temporary code and access token. |
| Resource server | GitHub REST API | Returns the GitHub user profile and email records for the access token. |

The browser acts as the user agent that carries the redirects between SkillBridge and GitHub.

```mermaid
sequenceDiagram
  actor Student
  participant Browser
  participant Client as SkillBridge React client
  participant API as SkillBridge Express API
  participant GitHub as GitHub authorization server
  participant Profile as GitHub REST API
  participant DB as PostgreSQL

  Student->>Browser: Select Continue with GitHub
  Browser->>Client: Open login or register page
  Client->>API: GET /api/auth/oauth/providers
  API-->>Client: { data: { github: true } }
  Browser->>API: GET /api/auth/oauth/github
  API->>API: createState()
  API-->>Browser: Set oauth_state cookie; 302 to /login/oauth/authorize
  Browser->>GitHub: GET /login/oauth/authorize with client_id, redirect_uri, scope, state
  GitHub-->>Browser: Consent screen
  Student->>Browser: Approve access
  Browser->>API: GET /api/auth/oauth/github/callback?code=...&state=...
  API->>API: Compare callback state with oauth_state cookie
  API->>GitHub: POST /login/oauth/access_token with code and server secret
  GitHub-->>API: access_token response
  API->>Profile: GET /user and GET /user/emails with Bearer token
  Profile-->>API: Profile and verified email list
  API->>DB: Find or create user; link oauth_accounts; create session
  DB-->>API: User and session row
  API-->>Browser: Set sid cookie; 302 to CLIENT_ORIGIN + /
  Browser->>API: GET /api/auth/me with sid cookie
  API-->>Browser: Current SkillBridge user
```

GitHub's endpoint and parameter details are documented in [Authorizing OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps). Its docs recommend an exact callback URL and describe the `state` check on return.

## Where each part is written

| Flow step | File | Function or code |
|---|---|---|
| Button asks whether GitHub is available | `client/src/api/oauth.js` | `getOAuthProviders()` |
| Button and full-page navigation | `client/src/components/OAuthButtons.jsx` | `OAuthButtons`; normal anchor to `/api/auth/oauth/github` |
| Login and register show the button | `client/src/pages/LoginPage.jsx`, `client/src/pages/RegisterPage.jsx` | `OAuthButtons` use |
| Start route and rate limit | `server/src/modules/oauth/oauth.routes.js` | `GET /:provider`; `authLimiter`; `requireEnabledGitHub` |
| Create random state | `server/src/modules/oauth/oauth.state.js` | `createState()` |
| Set the state cookie | `server/src/modules/oauth/oauth.controller.js` | `start()` and `stateCookieOptions()` |
| Build authorization redirect | `server/src/modules/oauth/github.provider.js` | `buildAuthorizeUrl(state)` |
| Callback route and rate limit | `server/src/modules/oauth/oauth.routes.js` | `GET /:provider/callback`; `authLimiter` |
| Clear cookie and handle denial | `server/src/modules/oauth/oauth.controller.js` | `callback()` and `clearStateCookie()` |
| Compare state | `server/src/modules/oauth/oauth.state.js` | `isStateValid(received, expected)` |
| Exchange code for access token | `server/src/modules/oauth/github.provider.js` | `exchangeCodeForToken(code)` |
| Fetch profile and verified email | `server/src/modules/oauth/github.provider.js` | `fetchProfile(accessToken)` |
| Find existing account/user or link/create | `server/src/modules/oauth/oauth.service.js` | `loginWithOAuthProfile(...)` |
| Create the session in the same transaction | `server/src/modules/auth/auth.service.js`, `server/src/modules/oauth/oauth.service.js` | `createSession(userId, database)` called with the transaction client |
| Set `sid` and redirect home | `server/src/modules/oauth/oauth.controller.js` | successful path in `callback()` |
| Store provider identity | `server/prisma/schema.prisma`, `server/prisma/migrations/20261203055243_add_oauth_accounts/migration.sql` | `OAuthAccount` model and migration |
| Configure OAuth | `server/src/config/env.js`, `server/.env.example` | `OAUTH_GITHUB_CLIENT_ID`, `OAUTH_GITHUB_CLIENT_SECRET` |
| Show OAuth error messages and remove query code | `client/src/pages/LoginPage.jsx` | `oauthErrorMessages` and query cleanup effect |
| Exercise the flow without GitHub | `server/src/modules/oauth/oauth.test.js`, `client/src/pages/AuthPages.test.jsx` | Database-backed server cases and mocked client/API cases |

## Security decisions

- The random 32-byte `state` value is tied to an `httpOnly`, `SameSite=Lax` cookie with a ten-minute lifetime. The callback compares it with `timingSafeEqual`; missing or different-length values fail safely. This binds the callback to the browser that started the flow and helps prevent CSRF.
- The GitHub client secret is read only by the Express server. It belongs in the API host's private environment settings and is never sent to the browser.
- The server exchanges the authorization code directly with GitHub. It does not send the client secret or exchange through browser JavaScript.
- The GitHub access token is used to request `/user` and `/user/emails`, then discarded. SkillBridge stores only the provider name, GitHub account ID and SkillBridge user ID.
- Only a primary, verified GitHub email is accepted. A missing verified email does not create an account or session.
- SkillBridge creates its usual random session token, stores only the token hash, and sends the token in the existing `httpOnly` `sid` cookie.
- OAuth start and callback routes use the existing authentication rate limiter. Callback failures use fixed short error codes; provider response text is not placed in the redirect URL. Request logging removes query strings from OAuth URLs so authorization codes and state values are not logged.
- The client uses a regular anchor because the browser must leave the app and follow GitHub's redirects. No new package is required; Node 22 provides `fetch` and `node:crypto`.
- This implementation does not add PKCE because its specified confidential-client flow keeps the secret and code exchange on the server. PKCE adds a one-time verifier/challenge pair that makes an intercepted code harder to redeem. GitHub.com now documents S256 PKCE support and recommends it; adding it would be useful defense in depth. This implementation currently relies on the server-held secret and `state` check.

## Questions for the code defence

1. **What is OAuth 2.0, and what problem does it solve?** It lets an app request limited access from another service with the user's approval, without asking for that service's password.
2. **Why use Authorization Code instead of Implicit?** The temporary code is exchanged by the server, so the client secret stays private and the access token does not need to appear in a browser URL.
3. **What does `state` prevent?** It ties the callback to the browser's sign-in attempt and helps stop a forged callback (CSRF).
4. **Why must the client secret stay on the server?** Anyone who can inspect browser code or network traffic could copy a secret shipped to the client and impersonate SkillBridge.
5. **What is the redirect URI, and why must it match exactly?** It is `/api/auth/oauth/github/callback` on the configured client origin. GitHub checks it so the authorization response returns to the registered app endpoint.
6. **What are scopes?** They name the access requested from GitHub. SkillBridge asks for `read:user` and `user:email` to read the profile and email records.
7. **How do authentication and authorization differ, and how does OAuth differ from OpenID Connect?** Authentication identifies who signed in; authorization grants access. OAuth 2.0 is an authorization framework; OpenID Connect adds a standard identity layer and ID token. This app reads the GitHub profile API to obtain sign-in identity.
8. **Why create a SkillBridge session after GitHub sign-in?** Protected SkillBridge routes already use SkillBridge's own session cookie and database session, independent of GitHub.
9. **Why is the GitHub token not stored?** It is needed only to read the profile and email for this sign-in, so retaining it would add risk without a current feature need.
10. **What happens if the email already belongs to a SkillBridge user?** The verified email is compared without case sensitivity, the GitHub account is linked to that user, and the existing password remains usable.
11. **What happens when a user denies access?** SkillBridge clears the state cookie and redirects to `/login?oauth_error=access_denied`; the page shows a short message.
12. **Why use a normal link instead of AJAX?** OAuth requires a full browser navigation to GitHub's authorization page and back to SkillBridge.
13. **Why is PKCE not used, and what does it add?** The current flow keeps a confidential client secret and the code exchange on the server, and its scoped implementation uses `state`. PKCE adds a verifier and challenge to bind code redemption to the original request; GitHub.com supports S256 PKCE, so it could strengthen this flow further.
14. **How does this work behind the Vercel rewrite?** GitHub redirects to the public client origin and callback path. Vercel rewrites `/api/*` to Render, and the API sends the browser back to the client origin after it sets `sid`.
15. **How is it tested without calling GitHub?** Server integration tests replace Node's `fetch` with fake token/profile/email responses and use the real test database. Client tests mock the providers API and check button and error rendering.
