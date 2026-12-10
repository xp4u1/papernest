import { expect, test } from "@playwright/test";
import { createUser, loginAs, seedAuthor } from "./fixtures";

test("a community mod creates an event with an author", async ({
  page,
  context,
}) => {
  const mod = await createUser({ communityMod: true });
  const author = await seedAuthor();
  await loginAs(context, mod.id);
  const title = `E2E Event ${Date.now()}`;

  await page.goto("/forum");
  await page.getByRole("link", { name: "Event erstellen" }).click();
  await page.waitForURL(/\/forum\/new\/event$/);

  await page.getByPlaceholder("Titel").fill(title);
  await page.getByPlaceholder("Beschreibung").fill("Kommt vorbei!");
  await page.locator('input[name="startsAt"]').fill("2027-06-01T19:00");
  await page
    .getByPlaceholder("z. B. Frankfurter Buchmesse, Halle 4.1")
    .fill("Halle 4.1");
  await page.getByPlaceholder("Autoren suchen (optional)").fill(author.name);
  await page.getByRole("button", { name: author.name, exact: true }).click();
  await page.getByRole("button", { name: "Event veröffentlichen" }).click();

  await page.waitForURL(/\/forum\/event\/\d+$/);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("Halle 4.1")).toBeVisible();
  await expect(page.getByText(author.name)).toBeVisible();
});

test("the event shows up on the forum home page with its comment count", async ({
  page,
  context,
}) => {
  const mod = await createUser({ communityMod: true });
  await loginAs(context, mod.id);
  const title = `E2E Event home ${Date.now()}`;

  await page.goto("/forum/new/event");
  await page.getByPlaceholder("Titel").fill(title);
  await page.getByPlaceholder("Beschreibung").fill("Text");
  await page.locator('input[name="startsAt"]').fill("2027-07-01T10:00");
  await page
    .getByPlaceholder("z. B. Frankfurter Buchmesse, Halle 4.1")
    .fill("Online");
  await page.getByRole("button", { name: "Event veröffentlichen" }).click();
  await page.waitForURL(/\/forum\/event\/\d+$/);

  await page
    .getByPlaceholder("Beteilige dich an der Unterhaltung")
    .fill("Ich bin dabei");
  await page.getByRole("button", { name: "Kommentieren" }).first().click();
  await expect(page.getByText("Ich bin dabei")).toBeVisible();

  await page.goto("/forum");
  await expect(
    page.getByRole("heading", { name: "Anstehende Events" }),
  ).toBeVisible();
  // The event also appears in the activity lists; the upcoming row is the one with a comment count.
  const upcomingRow = page
    .locator("[data-slot=card]")
    .filter({ has: page.getByRole("link", { name: title }) })
    .filter({ has: page.getByLabel("1 Kommentare") });
  await expect(upcomingRow).toBeVisible();
});

test("regular users cannot open the event editor", async ({
  page,
  context,
}) => {
  const user = await createUser();
  await loginAs(context, user.id);

  await page.goto("/forum");
  await expect(page.getByRole("link", { name: "Event erstellen" })).toHaveCount(
    0,
  );

  await page.goto("/forum/new/event");
  await page.waitForURL(/\/forum\/new$/);
});

test("shows an error and keeps the entered values when the event is incomplete", async ({
  page,
  context,
}) => {
  const mod = await createUser({ communityMod: true });
  await loginAs(context, mod.id);
  const title = `E2E Event invalid ${Date.now()}`;

  await page.goto("/forum/new/event");
  await page.getByPlaceholder("Titel").fill(title);
  await page.getByPlaceholder("Beschreibung").fill("Text");
  await page
    .getByPlaceholder("z. B. Frankfurter Buchmesse, Halle 4.1")
    .fill("Online");
  await page.getByRole("button", { name: "Event veröffentlichen" }).click();

  await expect(page.locator('p[role="alert"]')).toHaveText(
    "Bitte gib ein gültiges Datum und eine Uhrzeit an.",
  );
  await expect(page.getByPlaceholder("Titel")).toHaveValue(title);
  await expect(page.getByPlaceholder("Beschreibung")).toHaveValue("Text");
  await expect(
    page.getByPlaceholder("z. B. Frankfurter Buchmesse, Halle 4.1"),
  ).toHaveValue("Online");
});
