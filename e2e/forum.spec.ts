import { expect, test } from "@playwright/test";
import { createUser, loginAs } from "./fixtures";

test("creates a forum post when logged in", async ({ page, context }) => {
  const user = await createUser();
  await loginAs(context, user.id);
  const title = `E2E post ${Date.now()}`;

  await page.goto("/forum/new");
  await page.getByPlaceholder("Titel").fill(title);
  await page.getByPlaceholder("Beitragstext").fill("Test content");
  await page.getByRole("button", { name: "Posten" }).click();

  // Redirects to /forum/<id>, not back to /forum/new
  await page.waitForURL(/\/forum\/(?!new$)[^/]+$/);
  await expect(page.getByText(title).first()).toBeVisible();
});
