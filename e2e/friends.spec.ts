import { expect, test, type Page } from "@playwright/test";
import {
  createUser,
  interceptServerAction,
  openPageAs,
  replayAs,
} from "./fixtures";

function section(page: Page, title: string) {
  return page.locator("section", { hasText: title });
}

async function sendRequest(page: Page, username: string) {
  await page.goto("/friends");
  await page.getByPlaceholder("Nutzername").fill(username);
  await page.getByRole("button", { name: "Hinzufügen" }).click();
}

async function makeFriends(
  alice: Page,
  bob: Page,
  aliceName: string,
  bobName: string,
) {
  await sendRequest(alice, bobName);
  await expect(
    section(alice, "Gesendete Anfragen").getByRole("link", { name: bobName }),
  ).toBeVisible();

  await bob.goto("/friends");
  await section(bob, "Eingehende Anfragen")
    .getByRole("button", { name: "Annehmen" })
    .click();
  await expect(
    section(bob, "Meine Freunde").getByRole("link", { name: aliceName }),
  ).toBeVisible();
}

test("sends a friend request and accepts it", async ({ browser }) => {
  const alice = await createUser();
  const bob = await createUser();
  const a = await openPageAs(browser, alice.id);
  const b = await openPageAs(browser, bob.id);

  try {
    await sendRequest(a.page, bob.username);
    await expect(
      section(a.page, "Gesendete Anfragen").getByRole("link", {
        name: bob.username,
      }),
    ).toBeVisible();

    await b.page.goto("/friends");
    const incoming = section(b.page, "Eingehende Anfragen");
    await expect(
      incoming.getByRole("link", { name: alice.username }),
    ).toBeVisible();
    await incoming.getByRole("button", { name: "Annehmen" }).click();

    await expect(
      section(b.page, "Meine Freunde").getByRole("link", {
        name: alice.username,
      }),
    ).toBeVisible();

    await a.page.reload();
    await expect(
      section(a.page, "Meine Freunde").getByRole("link", {
        name: bob.username,
      }),
    ).toBeVisible();
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test("declines an incoming friend request", async ({ browser }) => {
  const alice = await createUser();
  const bob = await createUser();
  const a = await openPageAs(browser, alice.id);
  const b = await openPageAs(browser, bob.id);

  try {
    await sendRequest(a.page, bob.username);
    await expect(
      section(a.page, "Gesendete Anfragen").getByRole("link", {
        name: bob.username,
      }),
    ).toBeVisible();

    await b.page.goto("/friends");
    const incoming = section(b.page, "Eingehende Anfragen");
    await expect(
      incoming.getByRole("link", { name: alice.username }),
    ).toBeVisible();
    await incoming.getByRole("button", { name: "Ablehnen" }).click();
    await b.page
      .getByRole("dialog")
      .getByRole("button", { name: "Freundschaft beenden" })
      .click();

    await expect(incoming.getByText("Keine Einträge")).toBeVisible();

    await a.page.reload();
    await expect(
      section(a.page, "Gesendete Anfragen").getByText("Keine Einträge"),
    ).toBeVisible();
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test("removes a friend", async ({ browser }) => {
  const alice = await createUser();
  const bob = await createUser();
  const a = await openPageAs(browser, alice.id);
  const b = await openPageAs(browser, bob.id);

  try {
    await makeFriends(a.page, b.page, alice.username, bob.username);

    await a.page.reload();
    const friends = section(a.page, "Meine Freunde");
    await expect(
      friends.getByRole("link", { name: bob.username }),
    ).toBeVisible();
    await friends.getByRole("button", { name: "Entfernen" }).click();
    await a.page
      .getByRole("dialog")
      .getByRole("button", { name: "Freundschaft beenden" })
      .click();

    await expect(friends.getByText("Keine Einträge")).toBeVisible();
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test("does not let another user accept a friend request", async ({
  browser,
}) => {
  const alice = await createUser();
  const bob = await createUser();
  const carol = await createUser();
  const a = await openPageAs(browser, alice.id);
  const b = await openPageAs(browser, bob.id);
  const c = await openPageAs(browser, carol.id);

  try {
    await sendRequest(a.page, bob.username);
    await expect(
      section(a.page, "Gesendete Anfragen").getByRole("link", {
        name: bob.username,
      }),
    ).toBeVisible();

    // Capture Bob's accept without letting it apply
    await b.page.goto("/friends");
    const intercepted = await interceptServerAction(b.page, "**/friends");
    await section(b.page, "Eingehende Anfragen")
      .getByRole("button", { name: "Annehmen" })
      .click();
    const action = await intercepted.request;

    const body = await replayAs(c.context, action);
    expect(body).toContain('"success":false');

    await b.page.reload();
    await expect(
      section(b.page, "Eingehende Anfragen").getByRole("link", {
        name: alice.username,
      }),
    ).toBeVisible();
    await expect(
      section(b.page, "Meine Freunde").getByText("Keine Einträge"),
    ).toBeVisible();
  } finally {
    await a.context.close();
    await b.context.close();
    await c.context.close();
  }
});
