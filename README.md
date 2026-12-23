# Zox web

The website for Zox, the WhatsApp-native AI agent by SAMKIEL Studio: the public landing page, the public invite page (`/ref`) and the signed-in dashboard (Home, Usage, Billing, Referrals, Help and Settings, with Privacy & data inside Settings).

It is a Next.js app. Every figure in the dashboard comes from the Zox backend, which is a separate service. There are no demo balances in the application.

## Run locally

```powershell
pnpm install
pnpm run dev
```

Open http://localhost:3002. To change a setting, copy `.env.example` to `.env.local`.

| Variable | What it is | Default |
|---|---|---|
| `ZOX_BACKEND_URL` | Where the Zox backend answers | `http://localhost:3000` |
| `SAMKIEL_ID_URL` | The SAMKIEL ID service | `https://id.samkiel.tech` |
| `APP_ORIGIN` | This site's public origin. Set it in production. | The request's own host |
| `NEXT_PUBLIC_ZOX_WHATSAPP_NUMBER` | Zox's WhatsApp number, for the landing page's chat buttons | Unset: those buttons go to sign-in |
| `NEXT_PUBLIC_ZOX_X_URL`, `NEXT_PUBLIC_ZOX_INSTAGRAM_URL` | Profile links in the footer | Unset: the icon is hidden |
| `NEXT_PUBLIC_SAMKIEL_ACCOUNTS_URL` | The accounts site, when running one locally | `https://accounts.samkiel.tech` |
| `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_DISPUTES_EMAIL`, `NEXT_PUBLIC_CONTACT_PHONE`, `NEXT_PUBLIC_REGISTERED_ADDRESS` | Contact details on the Contact, Refunds, Terms and Privacy pages and the dashboard's Help page | Unset: that line is left out |

`NEXT_PUBLIC_` values are read when the site is built, so changing one needs a rebuild. None of them is secret, and this app holds no secret at all.

`pnpm run dev` and `pnpm run start` go through a small launcher that refuses to start a second copy on the same port.

## Deploy

The app runs anywhere Next.js runs.

- **Vercel:** import the repository and set the variables above. `vercel.json` gives the build command.
- **A web service elsewhere:** build with `pnpm install --frozen-lockfile --prod=false && pnpm run build`, start with `pnpm exec next start -p $PORT`.

It cannot be a static site: sign-in and the `/api` routes need the server.

It must be served from a host under `samkiel.tech`. Sign-in depends on cookies that SAMKIEL ID sets for that domain. On any other address, a preview URL for example, nobody can sign in.

Deploy the backend first when a release adds account requests: a backend that does not know a request answers in a way the dashboard reports as "unavailable".

The Privacy Policy states how long a payment provider's notice of a payment is kept whole (`PAYMENT_NOTICE_DAYS` in `lib/privacy.ts`, 90 days). The dashboard's delete note takes that number from the backend, but the policy is a static page, and the test compares the constant with the backend's default only. If the backend runs with another `PAYMENT_PAYLOAD_RETENTION_DAYS`, or with `RETENTION_ENABLED=false`, change the constant and the policy's two sentences that use it.

## Invite links

A person's invite link is built by the backend (its `REFERRAL_LINK_BASE`, by default `https://zox.samkiel.tech/ref`, this app's own address) and looks like `https://zox.samkiel.tech/ref?=sam`: the query has an empty key, and its value is the inviter's SAMKIEL ID username. The dashboard's Referrals page shows the link exactly as the backend returns it.

`/ref` is this app's public page for those links. It reads the code in the browser (`lib/invite.ts`; `?u=sam` works too), then opens WhatsApp with the first message "Hi Zox, my invite code is sam", which the backend recognises. The page is static: a small inline script built by `inviteScript` in `lib/invite.ts` puts the code on every chat link while the page loads, so a tap before the app has started still carries it. It needs no sign-in, so unlike the dashboard it works on any host: whichever domain the backend's links use must be added to this deployment. It is kept out of search results and out of the sitemap.

## Sign-in

- Sign-in is SAMKIEL ID's. **Continue with SAMKIEL ID** on `/login` goes to the accounts site (`accounts.samkiel.tech/login?redirect=...`), which signs the person in and sends them back. There is no password form here. Registration and password recovery are on the accounts site too.
- SAMKIEL ID sets two HTTP-only cookies for all of `samkiel.tech`: `sk_access_token` (15 minutes) and `sk_refresh_token` (30 days). This app keeps no session of its own. Its `/api` routes read the access cookie and pass it to the backend as a bearer token. When it runs out, the browser calls `POST /api/session/refresh`, which swaps the refresh cookie for a new pair, and repeats the request.
- SAMKIEL ID ends a session when a refresh token reaches it twice. Renewals therefore go one at a time: one per tab, one across tabs (a browser lock), and one per server instance for requests that were already on their way.
- Signing out ends the SAMKIEL ID session and clears both cookies, so it signs the person out of every `samkiel.tech` site in that browser.
- The cookies are `SameSite=None`, so browsers send them on requests from other sites. Every request that changes something is rejected unless its Origin is this site. When `APP_ORIGIN` is unset, the request's own Host decides what "this site" is.
- Local sign-in needs SAMKIEL ID and the accounts site running locally as well, with `NEXT_PUBLIC_SAMKIEL_ACCOUNTS_URL` pointing at the local accounts site.

## What the server side does

- `proxy.ts` sends signed-out visitors from `/dashboard/*` to `/login` and remembers where they were going, so a payment page survives sign-in.
- `/api/account/*` passes a fixed list of account requests on to the backend with the person's access token. Anything not on the list is refused, and so is a data export request without the `X-Zox-Dashboard` header that the dashboard's own script puts on every call, so another site cannot start one. The list is in `lib/accountRoutes.ts`.
- `DELETE /api/session` signs out. `POST /api/session/refresh` renews a session.

The backend checks every token with SAMKIEL ID and answers only for that identity. Credits are granted by the backend alone, from a signed payment-provider webhook. The payment page here only reads a purchase's status: a redirect never grants anything.

## Design

`DESIGN.md` is the source of truth for tokens, type, layout, components, states, voice and motion. The brand pack is in `docs/brand/`, and the landing page's design reference is in `docs/design/landing-reference/`.

## Checks

- `pnpm run typecheck`
- `pnpm run build`: the production build.
- `pnpm test`: the launcher, the brand wordmark, the list of account requests the server passes on (and the header a data export must carry), invite links (the code in a link, the first message, and the invite page's inline script, run against the same addresses), how the data export is gathered a page at a time (`lib/exportList.ts`), what each answer to a delete request means (`lib/deleteAttempt.ts`), the Usage charts' arithmetic and that every tool the backend can log has a name and a color there (`lib/usageCharts.ts`), and the numbers the dashboard repeats from the backend (the invite window, the wait after linking a number, the help form's limits and topics, the data export's page cursor, the word that confirms a deletion, the hours an unfinished payment holds deleting back, and the days a payment provider's notice is kept whole). The checks on invite links and on those numbers compare this app with the backend's source when it is beside this repository, or at `ZOX_BACKEND_DIR`; without it they are skipped.
- `pnpm run test:pricing`: compares the pack names, credits and prices in `lib/pricing.ts` with the backend's. It needs a backend checkout beside this repository, or `ZOX_BACKEND_DIR`. Without one it says so and passes.
