# Storefront end-to-end tests (Playwright)

Two projects:

| Project     | File                   | Needs                                    |
|-------------|------------------------|------------------------------------------|
| `guest`     | `e2e/guest.spec.ts`    | storefront + backend + seeded products   |
| `signed-in` | `e2e/signed-in.spec.ts`| the above + a Clerk **development** instance and test users |

`signed-in` skips itself unless its variables are set, so `npx playwright test`
is always safe to run.

## One-time setup

```bash
npm install                     # installs @playwright/test (devDependency)
npx playwright install chromium # or use installed Chrome: E2E_BROWSER_CHANNEL=chrome
```

## Test data

The tests expect these products (override with env vars):

| Slug         | State                          | Env override          |
|--------------|--------------------------------|-----------------------|
| `milk`       | active, MOQ 100, name "Milk"   | `E2E_PRODUCT_SLUG`, `E2E_PRODUCT_NAME`, `E2E_PRODUCT_MOQ` |
| `old-cheese` | inactive (must 404)            | `E2E_INACTIVE_SLUG`   |

Use a local or staging database, never production: the quick-quote test
creates a lead and the signed-in test creates an enquiry.

## Running the guest suite

```bash
# backend on :4105, storefront built with NEXT_PUBLIC_API_URL=http://localhost:4105/api/v1
E2E_BASE_URL=http://localhost:3106 \
E2E_API_URL=http://localhost:4105/api/v1 \
npx playwright test --project=guest
```

The guest suite does not need Clerk to load at all: an unreachable Clerk must
still leave the visitor treated as a guest.

## Running the signed-in suite (Clerk test users)

1. In the Clerk dashboard open the **development** instance (not production).
2. Create test users whose email contains `+clerk_test`, e.g.
   `buyer+clerk_test@example.com`. Clerk never sends real mail to these and
   accepts the verification code `424242`. Give them a password.
   - **buyer**: finish onboarding once (role buyer) so `public_metadata` has
     `portalRole: "buyer"` and `onboardingComplete: true`.
   - **admin**: an email that is in the backend `ADMIN_EMAIL_ALLOWLIST`.
   - **new**: signed up but onboarding not finished.
3. Install the Clerk testing helpers (dev only): `npm i -D @clerk/testing`.
4. Run, with the storefront and backend pointed at that dev instance:

```bash
CLERK_PUBLISHABLE_KEY=pk_test_... CLERK_SECRET_KEY=sk_test_... \
E2E_CLERK_BUYER_EMAIL=buyer+clerk_test@example.com \
E2E_CLERK_ADMIN_EMAIL=admin+clerk_test@example.com \
E2E_CLERK_NEW_EMAIL=new+clerk_test@example.com \
E2E_CLERK_PASSWORD='...' \
npx playwright test --project=signed-in
```

`@clerk/testing` uses a testing token so bot protection does not block the
automated sign-in. Keep these keys out of git (use your shell or CI secrets).

## What is covered

- browse catalogue, product page, real 404 for unknown/inactive products
- `/sign-in` and protected pages redirect to `/login?redirect_url=...`
- guest add-to-cart asks to log in; wishlist add + API error with retry
- quick quote MOQ validation and structured lead payload
- anonymous orders refused by the API (401)
- signed in: MOQ in cart, enquiry sent, shown in My enquiries; admin sees the
  admin notice instead of onboarding; unfinished users go to onboarding;
  sign-out clears the cart
