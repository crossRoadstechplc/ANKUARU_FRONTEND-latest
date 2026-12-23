# Google Analytics

ANKUARU reports to Google Analytics 4 through Google's `gtag.js`, loaded by our
own code. There are two GA4 properties:

| Property              | Measurement ID | Used by                                                    |
| --------------------- | -------------- | ---------------------------------------------------------- |
| Ankuaru - Production  | `G-PEKG5Z48Q8` | Only the live site, `https://ankuaru-frontend.vercel.app/` |
| Development (testing) | `G-CEC9B6Z5BH` | `npm run dev` on a developer's machine, optional QA builds |

Nothing else is installed:
no Tag Manager container, no npm package. The backend's admin analytics stays
the official source of business totals (accounts, listings, inquiries, KYC);
GA adds traffic sources, behaviour before sign-in and where people drop out.

| File                                                | Role                                                        |
| --------------------------------------------------- | ----------------------------------------------------------- |
| `src/shared/lib/analytics.ts`                       | Loader, consent, sanitising, the typed event list (`track`) |
| `src/app/use-analytics.ts`                          | Page views from the router; the signed-in account's role    |
| `src/features/marketplace/lib/listing-analytics.ts` | Live / in-review / draft classification of saved listings   |

## When anything is collected

All of these must hold; otherwise no script is loaded and nothing is sent:

1. `VITE_GA_MEASUREMENT_ID` is set for the build.
2. The page's hostname is in `VITE_GA_HOSTNAMES`. A built site with no list
   reports nowhere; only `npm run dev` may leave it empty to test from any address.
   This is what keeps localhost, preview deployments and deployment-specific
   `*.vercel.app` URLs out of production.
3. Analytics consent: the visitor's saved choice, or `VITE_GA_CONSENT_DEFAULT=granted`.
4. The page is not `/admin/*`, `/themes` or `/trade`, and the visitor is not signed
   in with a staff account.

`gtag.js` loads only once consent is given, with advertising storage, ad user
data, ad personalisation and Google signals off.

## Environment variables

| Variable                  | Values                    | Default                 | Purpose                                                       |
| ------------------------- | ------------------------- | ----------------------- | ------------------------------------------------------------- |
| `VITE_GA_MEASUREMENT_ID`  | `G-…`                     | unset (analytics off)   | The GA4 web data stream                                       |
| `VITE_GA_HOSTNAMES`       | comma-separated hostnames | unset (see above)       | Only these hosts report: keeps staging and previews out       |
| `VITE_GA_CONSENT_DEFAULT` | `denied`, `granted`       | `denied`                | Consent before the visitor has chosen                         |
| `VITE_GA_DEBUG`           | `true`, `false`           | `true` in `npm run dev` | Sends `debug_mode` (DebugView) and logs events to the console |

Hostnames may be written as URLs (`https://ankuaru-frontend.vercel.app/` works the
same as `ankuaru-frontend.vercel.app`); the protocol, port and path are ignored.

These are **build-time** values: Vite copies every `VITE_*` variable into the
JavaScript bundle when it is built, so they are not secret and changing one needs a
new build (a redeploy). Vite reads, in increasing priority, `.env`,
`.env.production` (only `npm run build`), `.env.local` (git-ignored, every mode),
then variables already set in the process environment, which is how Vercel's
Environment Variables reach the build. `npm run dev` and `npm run build:dev` do not
read `.env.production`.

### Per environment

- **Development** (`.env.local`, never committed or deployed):
  ```sh
  VITE_GA_MEASUREMENT_ID=G-CEC9B6Z5BH
  VITE_GA_HOSTNAMES=localhost,127.0.0.1
  VITE_GA_CONSENT_DEFAULT=denied
  VITE_GA_DEBUG=true
  ```
  Nothing is sent until you opt in once in your browser (DevTools console):
  `localStorage.setItem("ankuaru-analytics-consent", "granted"); location.reload()`.
  Events print to the console as `[analytics]` and appear in DebugView. Never put
  the production ID in `.env.local`.
- **Vercel Preview**: no GA variables, so previews send nothing. For a QA round,
  you may add the development ID with the preview's hostname to the **Preview**
  scope; never the production ID.
- **Production**: set only in Vercel (below). `.env.production` keeps the values as
  comments for reference.

### Vercel

Vercel → Project → Settings → Environment Variables. Add each with **only the
Production** environment ticked (not Preview, not Development):

| Key                       | Value                         |
| ------------------------- | ----------------------------- |
| `VITE_GA_MEASUREMENT_ID`  | `G-PEKG5Z48Q8`                |
| `VITE_GA_HOSTNAMES`       | `ankuaru-frontend.vercel.app` |
| `VITE_GA_CONSENT_DEFAULT` | `denied`                      |

Do not add `VITE_GA_DEBUG` (unset means off in a build). If a custom domain is added
later, append it to `VITE_GA_HOSTNAMES` (for example
`ankuaru-frontend.vercel.app,ankuaru.com,www.ankuaru.com`). Variables apply to the next
build: after adding or changing one, redeploy the latest production deployment
(Deployments → … → Redeploy, without the build cache).

After deploying, check in the browser on the production URL:

1. View the page source: no `googletagmanager.com` script in the server HTML.
2. DevTools → Network, filter `collect`: nothing while consent is not granted.
3. Console: `localStorage.setItem("ankuaru-analytics-consent","granted"); location.reload()`,
   then one `gtag/js?id=G-PEKG5Z48Q8` request and one `collect?…en=page_view` per page.
   Remove the item afterwards (`localStorage.removeItem("ankuaru-analytics-consent")`).
4. The same steps on a preview URL and on a `ankuaru-frontend-<hash>.vercel.app`
   deployment URL: no gtag request at all.

## Consent

Visitors choose in a banner (`src/shared/components/layout/analytics-consent.tsx`,
mounted in `AppRoot`) with **Accept** and **Decline**. It appears only where
analytics runs (measurement ID set, hostname listed), never on `/admin`, `/themes`
or `/trade`, and only until the visitor has chosen. "Cookie settings" in the footer
(shown only where analytics runs) reopens it to change or withdraw the choice.

- **Accept**: `setAnalyticsConsent("granted")` loads gtag.js and counts the current page.
- **Decline / withdraw**: `setAnalyticsConsent("denied")` stops all further hits at
  once: the app sends nothing more, gtag.js (if already loaded) is switched off with
  Google's `window["ga-disable-<ID>"]` flag and told `analytics_storage: denied`, and
  the `_ga` / `_ga_*` cookies are removed.
- The choice is kept in `localStorage` (`ankuaru-analytics-consent`), so it survives
  refreshes in that browser. Clearing site data asks again.
- Keep `VITE_GA_CONSENT_DEFAULT=denied`: `granted` would collect before anyone chose.
- Sign-in, posting, inquiries and browsing never depend on the choice: every
  analytics call is a no-op without consent.

## What is never sent

Phone numbers, OTP codes, PINs, emails, names, business names, KYC details (ID
numbers, TIN, licences), inquiry and contact messages, search text, quantities
and prices. Event values are enums or catalog keys; anything else becomes `other`.
Page URLs keep only `utm_*` parameters plus `intent` and `category` when they
are plain keys: `?q=`, `?next=` and the hash are dropped. Referrers keep origin
and path only. Listing pages report the title "Listing" (product names can be
free text). `gclid` is dropped; add it to `ATTRIBUTION_PARAMS` if Google Ads
auto-tagging is used later.

## Events

| Event                 | Fires when                                                               | Parameters                                                                                                                                           | Key event |
| --------------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| `page_view`           | A different path opens (not query changes such as filters, sort, paging) | `page_location`, `page_referrer`, `page_title`, `content_group`                                                                                      | no        |
| `sign_in_prompt`      | The sign-in modal opens (not while already open)                         | `reason`: `sign_in_link`, `gated_page`, `contact`, `post_listing`, `forex_history`                                                                   | no        |
| `login`               | A trader finishes signing in                                             | `method`: `pin`, `sms_code`; `pin_setup`: `none`, `first`, `reset`                                                                                   | no        |
| `sign_in_error`       | The API refuses a sign-in step, or it gets no answer                     | `step`: `phone`, `pin`, `code`, `set_pin`; `error_code`: HTTP status or `network`                                                                    | no        |
| `view_item`           | A listing page shows (once per listing per page)                         | `listing_intent`, `item_category`, `items[]` (listing id, catalog product key, intent)                                                               | no        |
| `contact_click`       | "Contact seller" / "Submit a quotation" is pressed                       | `listing_intent`, `item_category`, `outcome`: `form`, `needs_verification`, `needs_sign_in`                                                          | no        |
| `generate_lead`       | The API accepted an inquiry or quotation                                 | `listing_intent`, `item_category`                                                                                                                    | **yes**   |
| `post_listing_start`  | The posting form opens (modal or page)                                   | `entry`: `modal`, `page`; `signed_in`                                                                                                                | no        |
| `post_listing_step`   | The form moves forward to a step                                         | `step_number` (2–4), `step_name`: `product`, `details`, `review`                                                                                     | no        |
| `listing_submitted`   | The API accepted listings that are live or sent for review               | `listing_intent`, `item_category`, `product_count`, `listing_status`: `active`, `pending_review`; `submission_source`: `posting_form`, `my_listings` | **yes**   |
| `listing_draft_saved` | The API saved the listings as drafts (never counted as submitted)        | `listing_intent`, `item_category`, `product_count`, `guest_started`                                                                                  | no        |
| `kyc_submitted`       | The API accepted a verification request                                  | `verification_type`: `individual`, `business`                                                                                                        | **yes**   |
| `filter_listings`     | A marketplace filter changes (not sort or page)                          | `listing_intent`, `item_category`, `product`, `region`, `verified_only`                                                                              | no        |
| `add_to_wishlist`     | A listing is saved (not un-saved)                                        | `item_category`, `items[]` (listing id, category)                                                                                                    | no        |

User properties: `user_type` (`guest`, `trader`), `trader_role` (`buyer`, `seller`,
`both`), `verification_tier` (`registered`, `individual`, `business`).

`sign_up` is **not** sent: the API does not say whether a sign-in created the
account, and staff-created or claimed profiles also start without a PIN, so a
"first PIN" is not proof of a new account. `login` with `pin_setup = first` is the
closest signal. Reporting real sign-ups needs the API to return a flag such as
`is_new_account` from `/api/auth/phone-login`.

To add an event, add its name and parameters to `AnalyticsEvents` in
`src/shared/lib/analytics.ts` and call `track()` after the API confirms success.

## Google Analytics settings (Admin)

Data stream (Admin → Data streams → web stream):

- **Enhanced measurement**: turn **off** "Page changes based on browser history
  events" (the app sends its own page views), "Site search" and "Form
  interactions". Turn off scrolls, outbound clicks, video and file downloads as well:
  the app does not control them, so they would also fire on admin pages.
- **Configure tag settings → List unwanted referrals**: none needed.

Property:

- **Data collection**: Google signals off; ads personalisation off for all regions.
- **Data retention**: 14 months.
- **Data filters**: activate "Developer traffic" (drops `debug_mode` hits), and add
  an "Internal traffic" rule for office IP addresses, then activate it.
- **Key events**: mark `generate_lead`, `listing_submitted`, `kyc_submitted`. They
  appear once each event has been received at least once.
- **Custom definitions → Custom dimensions**: a parameter is collected without one,
  but cannot be used in standard reports or explorations until it is registered,
  and registration is not retroactive. If only ten are registered, these ten serve
  the eight reports: `listing_intent`, `item_category`, `reason`, `outcome`,
  `listing_status`, `submission_source`, `verification_type`, `step_name`,
  `method` (event scope) and `user_type` (user scope). The full set (event scope): `reason`, `method`,
  `pin_setup`, `step`, `error_code`, `listing_intent`, `item_category`, `outcome`,
  `entry`, `signed_in`, `step_name`, `listing_status`, `submission_source`,
  `guest_started`, `verification_type`, `product`, `region`, `verified_only`.
  (User scope): `user_type`, `trader_role`, `verification_tier`.
  Custom metrics: `product_count`, `step_number` (standard unit).
  `content_group` needs no definition.

### Google Tag Manager

The container `GTM-WPX4979G` is **not used**, so tracking is not doubled. Do not
publish a GA4 / Google tag for `G-PEKG5Z48Q8` or `G-CEC9B6Z5BH` in it, and do not add the GTM
snippet to the site, while `gtag.js` is used directly. If marketing later needs
GTM, swap the loader in `analytics.ts` for the GTM snippet and push the same events
to `dataLayer`, rather than running both.

## Testing

1. Use the development settings above, opt in with the `localStorage` line, then
   `npm run dev`. Events print to the console as `[analytics]`.
2. **Tag Assistant** (tagassistant.google.com): connect to `http://localhost:8080`;
   check one `page_view` per page, none for filter clicks, sorting or paging, and
   nothing on `/admin`.
3. **DebugView** (Admin → DebugView): the same session's events with their
   parameters, because debug mode is on in development.
4. **Realtime** (production property): only after the Vercel check above, with
   consent granted in your own browser; debug traffic never reaches production.
5. Check one failure of each conversion (e.g. an inquiry refused while
   unverified): no `generate_lead`, `listing_submitted` or `kyc_submitted` appears.

`src/test/analytics.test.tsx` covers the same rules automatically.

## Reports to build (Explore)

1. **Acquisition**: Traffic acquisition by session source / medium, with key
   events. Tag channel links: `?utm_source=telegram&utm_medium=social&utm_campaign=…`
   (Telegram and WhatsApp often send no referrer and show as Direct otherwise).
2. **Guest → trader**: funnel `sign_in_prompt` → `login`, broken down by `reason`
   and `user_type`.
3. **Sign-in friction**: `sign_in_error` by `step` and `error_code`; `login` by
   `method` and `pin_setup`.
4. **Listing creation**: funnel `post_listing_start` → `post_listing_step`
   (`step_name` product → details → review) → `listing_submitted`; drafts via
   `listing_draft_saved` (`guest_started`) and later `listing_submitted`
   (`submission_source = my_listings`).
5. **Contact and verification**: funnel `view_item` → `contact_click` (by
   `outcome`) → `generate_lead`; and `contact_click` (`needs_verification`) →
   `kyc_submitted` (open funnel, within 7 days).
6. **Trade inquiries**: `generate_lead` by `listing_intent`, `item_category` and
   first user source.
7. **Commodity demand**: `view_item`, `add_to_wishlist`, `filter_listings` and
   `generate_lead` by `item_category` (and `region`), beside the admin console's
   listings per category.
8. **Devices and market information**: Pages and screens by `content_group`
   (forex, news, tenders, events, resources) and device category.

## Known limits

- GA undercounts (blocked scripts, declined consent): use it for trends and ratios.
- Deals, approvals, KYC decisions and SMS delivery happen outside the browser.
- Free-text search opens only with Ctrl/⌘+K, so search is not measured yet.
- After moving from a public page to `/admin` in the same tab, gtag's own
  engagement-time ping can still credit that time to the last public page.
