import { expect, test } from "@playwright/test";
import { createUser } from "./fixtures";

test("shows a public profile without logging in", async ({ page }) => {
  const user = await createUser();

  const response = await page.goto(`/user/${user.username}`);
  expect(response?.status()).toBe(200);
  await expect(page.getByText(user.username).first()).toBeVisible();
});

test("returns 404 for an unknown username", async ({ page }) => {
  const response = await page.goto("/user/e2e-does-not-exist");
  expect(response?.status()).toBe(404);
});
