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

test("adds a comment to a forum post", async ({ page, context }) => {
  const user = await createUser();
  await loginAs(context, user.id);

  await page.goto("/forum/new");
  await page.getByPlaceholder("Titel").fill(`E2E post ${Date.now()}`);
  await page.getByPlaceholder("Beitragstext").fill("Test content");
  await page.getByRole("button", { name: "Posten" }).click();
  await page.waitForURL(/\/forum\/(?!new$)[^/]+$/);

  const comment = `E2E comment ${Date.now()}`;
  await page
    .getByPlaceholder("Beteilige dich an der Unterhaltung")
    .fill(comment);
  await page.getByRole("button", { name: "Kommentieren" }).first().click();

  await expect(page.getByText(comment)).toBeVisible();
});

test("shows an error and keeps the entered values when the post has no content", async ({
  page,
  context,
}) => {
  const user = await createUser();
  await loginAs(context, user.id);
  const title = `E2E post invalid ${Date.now()}`;

  await page.goto("/forum/new");
  await page.getByPlaceholder("Titel").fill(title);
  await page.getByRole("button", { name: "Posten" }).click();

  await expect(page.locator('p[role="alert"]')).toHaveText(
    "Bitte gib einen Beitragstext ein.",
  );
  await expect(page.getByPlaceholder("Titel")).toHaveValue(title);
});
