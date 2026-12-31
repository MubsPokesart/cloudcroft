import { expect, test } from "./test.ts";

test("finds, saves, notes and removes a story with only the keyboard", async ({ page }) => {
  const title = "Ask HN: TypeScript config confusion";
  await page.goto("/");
  await expect(page.getByRole("textbox", { name: "Topic" })).toBeFocused();
  await page.keyboard.type("typescript");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: `Save: ${title}` }).press("Enter");
  await expect(page.getByRole("button", { name: `Saved: ${title}` })).toBeFocused();

  await page.getByRole("link", { name: "Saved" }).press("Enter");
  const more = page.getByRole("button", { name: `More: ${title}` });
  await more.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Edit note" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Note" })).toBeFocused();
  await page.keyboard.type("Read before the upgrade");
  await page.getByRole("button", { name: "Save" }).press("Enter");
  await expect(page.getByRole("listitem").getByText("Read before the upgrade")).toBeVisible();
  await expect(more).toBeFocused();
  await page.reload();
  await expect(page.getByText("Read before the upgrade")).toBeVisible();

  await more.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.getByRole("button", { name: "Remove story" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Saved stories" })).toBeFocused();
  await expect(page.getByText(title)).toBeHidden();
});

test("keeps the search in the address", async ({ page }) => {
  await page.goto("/?q=2024");
  const topic = page.getByRole("textbox", { name: "Topic" });
  await expect(topic).toHaveValue("2024");
  await topic.fill("nothing");
  await topic.press("Enter");
  await expect(page.getByText("Nothing found for “nothing”")).toBeVisible();
  await page.goBack();
  await expect(topic).toHaveValue("2024");
});

test("explains an outage and recovers", async ({ page, problems }) => {
  await page.goto("/?q=outage");
  await expect(page.getByRole("alert")).toContainText("Could not search Hacker News.");
  expect(problems.splice(0).join()).toContain("502");
  await page.getByRole("textbox", { name: "Topic" }).fill("typescript");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("list", { name: "Results" })).toBeVisible();
});

test("remembers the theme, in every tab", async ({ page, context }) => {
  await page.goto("/");
  const other = await context.newPage();
  await other.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(other.locator("html")).toHaveClass(/dark/u);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/u);
});

test("shows the newest toast on top", async ({ page }) => {
  await page.goto("/showcase");
  await page.getByRole("button", { name: "Success toast" }).click();
  await page.getByRole("button", { name: "Error toast" }).click();
  const newest = page.getByText("Upload failed");
  await expect(newest).toBeVisible();
  await newest.click({ timeout: 2000 });
});

test("answers an unknown address with a page, and an unknown API path with a 404", async ({
  page,
  request,
}) => {
  await page.goto("/nowhere");
  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  expect((await request.get("/api/nowhere")).status()).toBe(404);
  expect((await request.get("/assets/old.js")).status()).toBe(404);
});

test("works in development too", async ({ page }) => {
  await page.goto("http://localhost:4175/?q=typescript");
  await expect(page.getByRole("list", { name: "Results" })).toBeVisible();
});

test("says so when a story cannot be saved without a connection", async ({
  page,
  context,
  problems,
}) => {
  await page.goto("/?q=typescript");
  const save = page.getByRole("button", { name: /^Save: Show HN/u });
  await expect(save).toBeVisible();
  await context.setOffline(true);
  await save.click();
  await expect(page.getByText("Could not save the story. Try again.")).toBeVisible();
  expect(problems.splice(0).join()).toContain("ERR_INTERNET_DISCONNECTED");
});

test("explains a site that never answers, instead of dropping the connection", async ({
  request,
}) => {
  const answers = await Promise.all(
    [1, 2, 3, 4, 5, 6].map(() => request.get("/api/stories/search?q=slow")),
  );
  expect(answers.map((answer) => answer.status())).toEqual([502, 502, 502, 502, 502, 502]);
});

test("saves what this browser holds to a file, and brings it back", async ({ page }) => {
  await page.goto("/showcase");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download backup" }).click();
  const backup = await (await downloading).path();
  await page.getByRole("button", { name: "Switch to light theme" }).click();

  const pick = async (file: string): Promise<void> => {
    const choosing = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Restore backup" }).click();
    await (await choosing).setFiles(file);
  };
  await pick("package.json");
  await expect(page.getByText("That file is not a backup.")).toBeVisible();
  await pick(backup);
  await page.getByRole("button", { name: "Replace my data" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/u);
});
