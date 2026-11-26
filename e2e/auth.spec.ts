import { expect, test } from "@playwright/test";
import { createUser, loginAs } from "./fixtures";

test("redirects logged-out users from /bookshelf to /login", async ({
  page,
}) => {
  await page.goto("/bookshelf");
  await expect(page).toHaveURL(/\/login/);
});

test("keeps a logged-in user on /bookshelf without a Login link", async ({
  page,
  context,
}) => {
  const user = await createUser();
  await loginAs(context, user.id);

  await page.goto("/bookshelf");
  await expect(page).toHaveURL(/\/bookshelf/);
  await expect(page.getByRole("link", { name: "Login" })).toHaveCount(0);
});
