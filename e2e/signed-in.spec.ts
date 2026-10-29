import { expect, test, type Page } from "@playwright/test";

/**
 * Signed-in journeys against a Clerk DEVELOPMENT instance (never production).
 * Skipped unless the E2E_CLERK_* variables are set. See e2e/README.md.
 *
 *   CLERK_PUBLISHABLE_KEY / CLERK_SECRET_KEY  dev instance keys (for @clerk/testing)
 *   E2E_CLERK_BUYER_EMAIL     onboarded buyer   (e.g. buyer+clerk_test@example.com)
 *   E2E_CLERK_ADMIN_EMAIL     allow-listed admin (e.g. admin+clerk_test@example.com)
 *   E2E_CLERK_NEW_EMAIL       user who has not finished onboarding
 *   E2E_CLERK_PASSWORD        password shared by the test users
 */
const BUYER = process.env.E2E_CLERK_BUYER_EMAIL;
const ADMIN = process.env.E2E_CLERK_ADMIN_EMAIL;
const NEW_USER = process.env.E2E_CLERK_NEW_EMAIL;
const PASSWORD = process.env.E2E_CLERK_PASSWORD;
const PRODUCT = process.env.E2E_PRODUCT_SLUG ?? "milk";
const PRODUCT_MOQ = Number(process.env.E2E_PRODUCT_MOQ ?? 100);

const enabled = Boolean(
  process.env.CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY && PASSWORD && BUYER,
);
test.skip(!enabled, "Set CLERK_* and E2E_CLERK_* to run signed-in tests (see e2e/README.md)");

type ClerkTesting = {
  clerkSetup: () => Promise<void>;
  setupClerkTestingToken: (o: { page: Page }) => Promise<void>;
  clerk: {
    signIn: (o: {
      page: Page;
      signInParams: { strategy: "password"; identifier: string; password: string };
    }) => Promise<void>;
    signOut: (o: { page: Page }) => Promise<void>;
  };
};

// Loaded lazily so the guest suite and `tsc` work without @clerk/testing.
const CLERK_TESTING = "@clerk/testing/playwright";
let ct: ClerkTesting;

test.beforeAll(async () => {
  ct = (await import(CLERK_TESTING)) as ClerkTesting;
  await ct.clerkSetup();
});

async function signIn(page: Page, email: string) {
  await ct.setupClerkTestingToken({ page });
  await page.goto("/");
  await ct.clerk.signIn({
    page,
    signInParams: { strategy: "password", identifier: email, password: PASSWORD! },
  });
}

test("buyer: add to cart at MOQ, send enquiry, see it in My enquiries", async ({ page }) => {
  await signIn(page, BUYER!);
  await page.goto(`/products/${PRODUCT}`);
  await page.getByTestId("add-to-cart").click();

  await page.getByRole("button", { name: "Cart" }).first().click();
  await expect(page.getByTestId("cart-totals")).toBeVisible();
  // The cart never holds less than the product MOQ.
  const qty = page.getByRole("spinbutton").first();
  expect(Number(await qty.inputValue())).toBeGreaterThanOrEqual(PRODUCT_MOQ);

  const [res] = await Promise.all([
    page.waitForResponse((r) => r.url().includes("/orders/buyer") && r.request().method() === "POST"),
    page.getByTestId("send-enquiry").click(),
  ]);
  expect(res.status()).toBe(201);
  const number = (await page.getByTestId("enquiry-number").textContent())?.trim();
  expect(number).toBeTruthy();

  await page.getByRole("link", { name: "View my enquiries" }).click();
  await expect(page).toHaveURL(/\/buyer\/enquiries/);
  await expect(page.getByText(number!)).toBeVisible();
});

test("admin on the storefront sees the admin notice, not onboarding (original bug)", async ({
  page,
}) => {
  test.skip(!ADMIN, "E2E_CLERK_ADMIN_EMAIL not set");
  await signIn(page, ADMIN!);
  for (const path of ["/buyer", "/seller"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: /signed in as an administrator/i })).toBeVisible();
    await expect(page).not.toHaveURL(/\/onboarding/);
  }
  // Back navigation must not land in onboarding either.
  await page.goBack();
  await expect(page).not.toHaveURL(/\/onboarding/);
});

test("user who has not finished onboarding is sent to /onboarding, cannot send", async ({
  page,
}) => {
  test.skip(!NEW_USER, "E2E_CLERK_NEW_EMAIL not set");
  await signIn(page, NEW_USER!);
  await page.goto("/buyer");
  await expect(page).toHaveURL(/\/onboarding/);
});

test("signing out clears the cart", async ({ page }) => {
  await signIn(page, BUYER!);
  await page.goto(`/products/${PRODUCT}`);
  await page.getByTestId("add-to-cart").click();
  await ct.clerk.signOut({ page });
  await page.reload();
  await expect
    .poll(async () => page.evaluate(() => localStorage.getItem("mfresh-cart") ?? ""))
    .not.toContain(`"slug":"${PRODUCT}"`);
});
