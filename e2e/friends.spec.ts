import { expect, test } from "@playwright/test";
import { createUser, loginAs } from "./fixtures";

test("sends a friend request and accepts it", async ({ browser }) => {
  const alice = await createUser();
  const bob = await createUser();

  // Separate contexts so each user has its own session cookie
  const aliceContext = await browser.newContext();
  const bobContext = await browser.newContext();
  try {
    await loginAs(aliceContext, alice.id);
    await loginAs(bobContext, bob.id);
    const alicePage = await aliceContext.newPage();
    const bobPage = await bobContext.newPage();

    // Alice sends a request to Bob
    await alicePage.goto("/friends");
    await alicePage.getByPlaceholder("Nutzername").fill(bob.username);
    await alicePage.getByRole("button", { name: "Hinzufügen" }).click();
    await expect(
      alicePage
        .locator("section", { hasText: "Gesendete Anfragen" })
        .getByRole("link", { name: bob.username }),
    ).toBeVisible();

    // Bob sees the incoming request and accepts it
    await bobPage.goto("/friends");
    const incoming = bobPage.locator("section", {
      hasText: "Eingehende Anfragen",
    });
    await expect(
      incoming.getByRole("link", { name: alice.username }),
    ).toBeVisible();
    await incoming.getByRole("button", { name: "Annehmen" }).click();

    // Both users now list each other under "Meine Freunde"
    await expect(
      bobPage
        .locator("section", { hasText: "Meine Freunde" })
        .getByRole("link", { name: alice.username }),
    ).toBeVisible();

    await alicePage.reload();
    await expect(
      alicePage
        .locator("section", { hasText: "Meine Freunde" })
        .getByRole("link", { name: bob.username }),
    ).toBeVisible();
  } finally {
    await aliceContext.close();
    await bobContext.close();
  }
});
