import { expect, test } from "@playwright/test";
import { createUser, loginAs } from "./fixtures";

test("shows the landing page with a login button to visitors", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("link", { name: "Jetzt anmelden" }),
  ).toHaveAttribute("href", "/login");
});

test("sends logged-in users from / to /home", async ({ page, context }) => {
  const user = await createUser();
  await loginAs(context, user.id);

  await page.goto("/");
  await expect(page).toHaveURL(/\/home/);
});
