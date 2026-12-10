import { expect, test } from "@playwright/test";
import { createUser, loginAs, seedBook } from "./fixtures";

test("writes a review, finds it on the book and bookshelf, and edits the rating", async ({
  page,
  context,
}) => {
  const user = await createUser();
  await loginAs(context, user.id);
  const book = await seedBook();
  const title = `E2E Rezension ${Date.now()}`;

  // Put the book on the shelf so the review rating can show up there later.
  await page.goto(`/book/${book.id}`);
  await page.getByRole("button", { name: "Buch hinzufügen" }).click();
  await expect(page.getByText("Letztes Update")).toBeVisible();

  // Write the review with 4 stars.
  await page.getByRole("link", { name: "Rezension schreiben" }).click();
  await page.waitForURL(/\/forum\/new\/review\?book=\d+$/);
  await page.getByPlaceholder("Titel").fill(title);
  await page.getByPlaceholder("Deine Rezension").fill("Sehr lesenswert.");
  await page.getByRole("radio", { name: "4 Sterne" }).click();
  await page.getByRole("button", { name: "Rezension veröffentlichen" }).click();

  await page.waitForURL(/\/forum\/review\/(\d+)$/);
  const reviewPostId = page.url().match(/\/forum\/review\/(\d+)$/)![1];
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  // Follow the backlink to the book.
  await page.getByRole("link", { name: book.title }).click();
  await page.waitForURL(new RegExp(`/book/${book.id}$`));

  // The review is listed as a forum post in the community section.
  await expect(page.getByRole("link", { name: title })).toHaveAttribute(
    "href",
    `/forum/${reviewPostId}`,
  );

  // The user has reviewed this book, so the write button is gone.
  await expect(
    page.getByRole("link", { name: "Rezension schreiben" }),
  ).toHaveCount(0);

  // The bookshelf shows the 4-star rating and links to the review.
  await page.goto("/bookshelf");
  const row = page.locator("tr", { hasText: book.title });
  const ratingLink = row.getByRole("link", {
    name: /Bewertung: 4 von 5 Sternen/,
  });
  await expect(ratingLink).toBeVisible();

  // Clicking the rating opens the review detail page.
  await ratingLink.click();
  await page.waitForURL(`**/forum/review/${reviewPostId}`);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  // Edit the review and change the rating to 2 stars.
  await page.getByRole("link", { name: "Rezension bearbeiten" }).click();
  await page.waitForURL(`**/forum/review/${reviewPostId}/edit`);
  await page.getByRole("radio", { name: "2 Sterne" }).click();
  await page.getByRole("button", { name: "Änderungen speichern" }).click();
  await page.waitForURL(`**/forum/review/${reviewPostId}`);

  // The bookshelf now shows the new rating.
  await page.goto("/bookshelf");
  await expect(
    page
      .locator("tr", { hasText: book.title })
      .getByRole("link", { name: /Bewertung: 2 von 5 Sternen/ }),
  ).toBeVisible();
});
