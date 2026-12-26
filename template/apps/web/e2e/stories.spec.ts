import { expect, test } from "./journey.ts";

test("keeps the search in the URL", async ({ page }) => {
  await page.goto("/?q=2024");
  const topic = page.getByRole("textbox", { name: "Topic" });
  await expect(topic).toHaveValue("2024");
  await expect(page.getByRole("list", { name: "Results" }).getByRole("listitem")).toHaveCount(4);

  await topic.fill("nothing");
  await topic.press("Enter");
  await expect(page.getByText("No stories found for “nothing”")).toBeVisible();
  await expect(page).toHaveURL("/?q=nothing");
  await expect(topic).toBeFocused();

  await page.goBack();
  await expect(topic).toHaveValue("2024");

  await page.goto("/?q=%20");
  await expect(page.getByText("Find something worth reading")).toBeVisible();
});

test("explains an outage and recovers", async ({ page, problems }) => {
  await page.goto("/?q=outage");
  await expect(page.getByRole("alert")).toHaveText(/Could not search Hacker News\./u, {
    timeout: 15_000,
  });
  expect(problems.join("\n")).toMatch(/status of 50[23]/u);
  problems.length = 0;

  const topic = page.getByRole("textbox", { name: "Topic" });
  await topic.fill("typescript");
  await topic.press("Enter");
  await expect(page.getByRole("list", { name: "Results" })).toBeVisible();
});

test("saves, edits and removes a story with only the keyboard", async ({ page }) => {
  const title = "Ask HN: TypeScript config confusion";
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const control of [
    page.getByRole("link", { name: "croft" }),
    page.getByRole("link", { name: "Saved" }),
    page.getByRole("button", { name: "Switch to dark theme" }),
    page.getByRole("textbox", { name: "Topic" }),
  ]) {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
  }
  await page.keyboard.type("typescript");
  await page.keyboard.press("Enter");

  await page.getByRole("button", { name: `Save story: ${title}` }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Title" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.type("Read before the upgrade");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Story saved")).toBeVisible();
  await expect(page.getByRole("button", { name: `Edit saved story: ${title}` })).toBeFocused();

  await page.getByRole("link", { name: "Saved" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Read before the upgrade")).toBeVisible();

  const actions = page.getByRole("button", { name: `More actions: ${title}` });
  await actions.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Title" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(actions).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem", { name: "Edit" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Saved stories" })).toBeFocused();
  await expect(page.getByText(title)).toBeHidden();
});

test("toggles a setting once per key press or label click", async ({ page }) => {
  await page.goto("/");
  const newTab = page.getByRole("switch", { name: "Open stories in a new tab" });
  await newTab.focus();
  await page.keyboard.press("Space");
  await expect(newTab).toBeChecked();
  await page.getByText("Open stories in a new tab").click();
  await expect(newTab).not.toBeChecked();
});
