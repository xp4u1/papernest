import { expect, test } from "@playwright/test";
import { createUser, loginAs } from "./fixtures";

test("deletes the account and logs the user out", async ({ page, context }) => {
  const user = await createUser();
  await loginAs(context, user.id);

  await page.goto("/home");
  await page.getByRole("button", { name: "Profil-Menü" }).click();
  await page.getByRole("menuitem", { name: "Einstellungen" }).click();
  await page.getByRole("button", { name: "Konto löschen" }).click();
  await page.getByRole("button", { name: "Endgültig löschen" }).click();

  await expect(page).toHaveURL("/");

  await page.goto("/bookshelf");
  await expect(page).toHaveURL(/\/login/);
});
