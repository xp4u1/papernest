import { expect, test } from "@playwright/test";
import { createUser, E2E_BOOK_ISBN13, loginAs, seedBook } from "./fixtures";

test("adds a book to the bookshelf by ISBN", async ({ page, context }) => {
  const user = await createUser();
  await loginAs(context, user.id);
  const book = await seedBook();

  await page.goto("/bookshelf");
  await page.getByRole("button", { name: "Buch hinzufügen" }).click();
  await page.getByPlaceholder("ISBN eingeben").fill(E2E_BOOK_ISBN13);
  await page.keyboard.press("Enter");
  await expect(page.getByText(book.title).first()).toBeVisible();

  await page.getByRole("button", { name: "Hinzufügen" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText(book.title).first()).toBeVisible();
});
