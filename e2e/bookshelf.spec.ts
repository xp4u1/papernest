import { expect, test } from "@playwright/test";
import {
  createUser,
  E2E_BOOK_ISBN13,
  interceptServerAction,
  loginAs,
  openPageAs,
  replayAs,
  seedBook,
} from "./fixtures";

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

test("changes the reading status of a book", async ({ page, context }) => {
  const user = await createUser();
  await loginAs(context, user.id);
  const book = await seedBook();

  await page.goto(`/book/${book.id}`);
  await page.getByRole("button", { name: "Buch hinzufügen" }).click();
  await expect(page.getByText("Letztes Update")).toBeVisible();

  await page
    .getByRole("button", { name: "Momentan am Lesen", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Momentan am Lesen", exact: true }),
  ).toHaveClass(/opacity-100/);

  await page.reload();
  await expect(
    page.getByRole("button", { name: "Momentan am Lesen", exact: true }),
  ).toHaveClass(/opacity-100/);
});

test("updates the current page of a book on the bookshelf", async ({
  page,
  context,
}) => {
  const user = await createUser();
  await loginAs(context, user.id);
  const book = await seedBook();

  await page.goto(`/book/${book.id}`);
  await page.getByRole("button", { name: "Buch hinzufügen" }).click();
  await expect(page.getByText("Letztes Update")).toBeVisible();

  await page.goto("/bookshelf");
  const row = page.locator("tr", { hasText: book.title });
  await row.locator("td").nth(1).hover();
  await row.getByRole("button", { name: "Lesefortschritt bearbeiten" }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("42");
  await page.getByRole("button", { name: "Speichern" }).click();

  await expect(row.locator("td").nth(1)).toContainText("42 /");
});

test("removes a book from the bookshelf", async ({ page, context }) => {
  const user = await createUser();
  await loginAs(context, user.id);
  const book = await seedBook();

  await page.goto(`/book/${book.id}`);
  await page.getByRole("button", { name: "Buch hinzufügen" }).click();
  await expect(page.getByText("Letztes Update")).toBeVisible();

  await page
    .getByRole("button", { name: "Buch aus Bücherregal entfernen" })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Buch entfernen" })
    .click();

  await expect(
    page.getByText("Dieses Buch ist nicht in deinem Bücherregal"),
  ).toBeVisible();
});

test("does not let another user change a reading status", async ({
  browser,
}) => {
  const alice = await createUser();
  const mallory = await createUser();
  const aliceSession = await openPageAs(browser, alice.id);
  const malloryContext = await browser.newContext();
  await loginAs(malloryContext, mallory.id);
  const book = await seedBook();

  try {
    const alicePage = aliceSession.page;
    await alicePage.goto(`/book/${book.id}`);
    await alicePage.getByRole("button", { name: "Buch hinzufügen" }).click();
    await expect(alicePage.getByText("Letztes Update")).toBeVisible();

    // Capture Alice's status change without letting it apply
    const intercepted = await interceptServerAction(alicePage, "**/book/*");
    await alicePage
      .getByRole("button", { name: "Momentan am Lesen", exact: true })
      .click();
    const action = await intercepted.request;

    const body = await replayAs(malloryContext, action);
    expect(body).toContain('"success":false');

    await alicePage.reload();
    await expect(
      alicePage.getByRole("button", { name: "Wunschliste", exact: true }),
    ).toHaveClass(/opacity-100/);
  } finally {
    await aliceSession.context.close();
    await malloryContext.close();
  }
});
