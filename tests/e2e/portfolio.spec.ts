import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("home page has working navigation and a keyboard-operable theme toggle", async ({ page }) => {
  await page.goto("/auroragallardo/");
  await expect(
    page.getByRole("heading", { name: /products that feel clear and human/i }),
  ).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  await page.getByRole("link", { name: "View my experience" }).click();
  await expect(page).toHaveURL(/#experience$/);
  const toggle = page.getByRole("button", { name: "Switch to dark theme" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("profile experience and contact details are based on Aurora's profile", async ({ page }) => {
  await page.goto("/auroragallardo/");
  await expect(page.getByRole("heading", { name: "Product Designer", exact: true })).toBeVisible();
  await expect(page.getByText("Digital Health Operations | Ops Excellence")).toBeVisible();
  await expect(page.getByText("Digital Marketing Manager")).toBeVisible();
  await expect(page.getByRole("link", { name: "auroradpgallardo@gmail.com" })).toHaveAttribute(
    "href",
    "mailto:auroradpgallardo@gmail.com",
  );
  await expect(page.getByRole("link", { name: "LinkedIn" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/auroradpgallardo/",
  );
  await expect(page.getByText(/€12M|60\+|Northwind Coffee|Halo Skincare|Field Notes/)).toHaveCount(
    0,
  );
});

test("avatar follows the hero copy to the left and the cursor upward", async ({ page }) => {
  await page.goto("/auroragallardo/");
  const avatar = page.locator("gaze-girl");
  await expect(avatar).toHaveAttribute("data-ready", "true");

  const bounds = await avatar.boundingBox();
  const anchor = await page.locator("[data-gaze-anchor]").boundingBox();
  if (!bounds || !anchor) throw new Error("The avatar or its gaze anchor is not visible.");
  const anchorX = anchor.x + anchor.width / 2;
  const anchorY = anchor.y + anchor.height / 2;
  const eyeX = bounds.x + bounds.width * 0.47;
  const eyeY = bounds.y + bounds.height * 0.235;

  await page.mouse.move(anchorX, anchorY);
  await expect(avatar).toHaveAttribute("data-pose", "left", { timeout: 3000 });
  await expect(avatar).toHaveAttribute("data-frame", "27", { timeout: 3000 });
  await page.mouse.move(eyeX, Math.max(1, eyeY - 260));
  await expect(avatar).toHaveAttribute("data-pose", "up", { timeout: 4000 });
  await expect(avatar).toHaveAttribute("data-frame", "24", { timeout: 3000 });
  await page.mouse.move(0, 0);
  await expect(avatar).toHaveAttribute("data-pose", "center", { timeout: 3000 });
  await expect(avatar).toHaveAttribute("data-frame", "0");
});

test("hero and contact form remain usable on a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/auroragallardo/");
  await expect(
    page.getByRole("heading", { name: /products that feel clear and human/i }),
  ).toBeVisible();
  await expect(page.locator("[data-avatar]")).toBeVisible();
  await page.locator(".contact-form-disclosure summary").click();
  await page.getByRole("textbox", { name: "Your name" }).fill("Test person");
  await page.getByLabel("Email address").fill("test@example.com");
  await page.getByLabel("A little about your project").fill("A small project.");
  const horizontalOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(horizontalOverflow).toBe(false);
});

test("home page passes axe accessibility checks", async ({ page }) => {
  await page.goto("/auroragallardo/");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});
