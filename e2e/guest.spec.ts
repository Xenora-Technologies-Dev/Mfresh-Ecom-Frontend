import { expect, test, type Page } from "@playwright/test";

/**
 * Guest journeys. Works with or without a reachable Clerk instance: if Clerk
 * never loads, the storefront must still treat the visitor as a guest.
 */
const PRODUCT = process.env.E2E_PRODUCT_SLUG ?? "milk";
const PRODUCT_NAME = process.env.E2E_PRODUCT_NAME ?? "Milk";
const PRODUCT_MOQ = Number(process.env.E2E_PRODUCT_MOQ ?? 100);
const INACTIVE = process.env.E2E_INACTIVE_SLUG ?? "old-cheese";

async function dismissWelcome(page: Page) {
  const modal = page.getByTestId("get-started-modal");
  if (await modal.isVisible().catch(() => false)) {
    await page.getByRole("button", { name: "Close welcome" }).click();
  }
}

test("browse: catalogue lists the product and opens its page", async ({ page }) => {
  await page.goto("/products");
  await dismissWelcome(page);
  const card = page.getByRole("link", { name: new RegExp(PRODUCT_NAME, "i") }).first();
  await expect(card).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(new RegExp(`/products/${PRODUCT}$`));
  await expect(page.getByRole("heading", { name: PRODUCT_NAME }).first()).toBeVisible();
});

test("product pages: unknown and inactive slugs return a real 404", async ({ request }) => {
  const ok = await request.get(`/products/${PRODUCT}`);
  expect(ok.status()).toBe(200);
  const missing = await request.get("/products/e2e-does-not-exist");
  expect(missing.status()).toBe(404);
  const inactive = await request.get(`/products/${INACTIVE}`);
  expect(inactive.status()).toBe(404);
});

test("old /sign-in links and protected pages go to /login with a return path", async ({
  request,
}) => {
  const signIn = await request.get("/sign-in?redirect_url=/buyer", { maxRedirects: 0 });
  expect([307, 308]).toContain(signIn.status());
  expect(signIn.headers()["location"]).toContain("/login?redirect_url=%2Fbuyer");

  const buyer = await request.get("/buyer", { maxRedirects: 0 });
  expect([307, 308]).toContain(buyer.status());
  expect(buyer.headers()["location"]).toMatch(/\/login\?redirect_url=/);
});

test("add to cart as a guest asks to log in instead of filling a cart", async ({ page }) => {
  await page.goto(`/products/${PRODUCT}`);
  await dismissWelcome(page);
  await page.getByTestId("add-to-cart").click();
  await expect(page.getByRole("dialog", { name: /login/i })).toBeVisible();
  // Nothing was put in the cart.
  const cart = await page.evaluate(() => localStorage.getItem("mfresh-cart"));
  expect(cart ?? "").not.toContain(`"slug":"${PRODUCT}"`);
});

test("wishlist: add, see it listed, and recover from an API error", async ({ page }) => {
  await page.goto(`/products/${PRODUCT}`);
  await dismissWelcome(page);
  await page.getByRole("button", { name: "Add to wishlist" }).first().click();
  await expect(page.getByRole("button", { name: "Remove from wishlist" }).first()).toBeVisible();

  // API failure shows an error with Retry, not an endless spinner (F30).
  await page.route(/\/api\/v1\/products\?.*ids=/, (route) => route.abort());
  await page.goto("/wishlist");
  await expect(page.getByTestId("error-state")).toBeVisible();
  await page.unroute(/\/api\/v1\/products\?.*ids=/);
  await page.getByRole("button", { name: /try again|retry/i }).click();
  await expect(page.getByRole("link", { name: new RegExp(PRODUCT_NAME, "i") }).first()).toBeVisible();
});

test("quick quote: validates MOQ and numbers, then creates a structured lead", async ({
  page,
}) => {
  await page.goto(`/products/${PRODUCT}`);
  await dismissWelcome(page);
  await page.getByTestId("quick-quote").click();
  const dialog = page.getByRole("dialog", { name: "Quick Quote" });
  await expect(dialog).toBeVisible();

  await dialog.getByLabel("First Name *").fill("E2E");
  await dialog.getByLabel("Last Name *").fill("Guest");
  await dialog.getByLabel("Company Name *").fill("E2E Foods");
  await dialog.getByLabel("Email *").fill("e2e.guest@example.com");
  await dialog.getByLabel("Phone Number *").fill("501234567");

  // Below MOQ is rejected client-side, without a request.
  await dialog.getByLabel(/^Quantity/).fill(String(Math.max(1, PRODUCT_MOQ - 1)));
  let sent = false;
  page.on("request", (r) => {
    if (r.url().includes("/public/leads") && r.method() === "POST") sent = true;
  });
  await dialog.getByTestId("quick-quote-submit").click();
  const qty = dialog.getByLabel(/^Quantity/);
  // Native min= validation or the form's own MOQ message stops the submit.
  const blocked =
    (await qty.evaluate((el) => !(el as HTMLInputElement).validity.valid)) ||
    (await page.getByText(/Minimum order is/i).isVisible());
  expect(blocked).toBe(true);
  await page.waitForTimeout(500);
  expect(sent).toBe(false);

  await dialog.getByLabel(/^Quantity/).fill(String(PRODUCT_MOQ + 20));
  await dialog.getByLabel(/^Target Price/).fill("9.5");
  const [response] = await Promise.all([
    page.waitForResponse((r) => r.url().includes("/public/leads") && r.request().method() === "POST"),
    dialog.getByTestId("quick-quote-submit").click(),
  ]);
  expect(response.status()).toBe(201);
  const body = response.request().postDataJSON() as {
    type: string;
    details: { quantity: unknown; targetPrice: unknown; product: { slug: string } };
  };
  expect(body.type).toBe("quote");
  expect(body.details.quantity).toBe(PRODUCT_MOQ + 20);
  expect(body.details.targetPrice).toBe(9.5);
  expect(body.details.product.slug).toBe(PRODUCT);
  await expect(page.getByText(/Quote request sent/i)).toBeVisible();
});

test("guest enquiry submit is impossible: the API refuses an anonymous order", async ({
  request,
}) => {
  const api = process.env.E2E_API_URL ?? "http://localhost:4105/api/v1";
  const res = await request.post(`${api}/orders/buyer`, {
    data: {
      userName: "x",
      userEmail: "x@example.com",
      items: [{ productId: "p1", productName: "x", quantity: PRODUCT_MOQ }],
    },
  });
  expect(res.status()).toBe(401);
});
