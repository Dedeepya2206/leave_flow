import { test, expect, type Page } from "@playwright/test";

/** Choose a sample user from the top-right switcher. */
async function pickUser(page: Page, name: string) {
  await page.goto("/");
  await page.getByLabel("Sample user").click();
  await page.getByRole("option", { name }).click();
}

/** The number shown in a dashboard card, found by its title. */
function cardValue(page: Page, title: string) {
  return page.getByText(title, { exact: true }).locator("xpath=../..").locator("p.text-3xl");
}

/** Fill and submit the Request leave form. */
async function submitLeave(page: Page, start: string, end: string, reason: string) {
  await page.getByLabel("Start date").fill(start);
  await page.getByLabel("End date").fill(end);
  await page.getByLabel("Reason").fill(reason);
  await page.getByRole("button", { name: "Submit request" }).click();
}

/** Move the calendar to a given month using its previous and next buttons. */
async function goToMonth(page: Page, year: number, month: number) {
  const now = new Date();
  const delta = (year - now.getFullYear()) * 12 + (month - 1 - now.getMonth());
  const button = delta < 0 ? "Previous month" : "Next month";
  for (let i = 0; i < Math.abs(delta); i++) {
    await page.getByRole("button", { name: button }).click();
  }
}

test("a valid balance shows remaining days minus approved leave [R2.1]", async ({ page }) => {
  await pickUser(page, "Aisha Khan");
  await expect(page.getByText("Remaining days", { exact: true })).toBeVisible();
  await expect(cardValue(page, "Remaining days")).toHaveText("15");
  await expect(cardValue(page, "Yearly allowance")).toHaveText("20");
  await expect(cardValue(page, "Approved days taken")).toHaveText("5");
});

test("a pending request does not change remaining days [R2.2]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await expect(cardValue(page, "Remaining days")).toHaveText("20");
  await submitLeave(page, "2025-06-09", "2025-06-10", "Team offsite");
  await expect(page.getByRole("row", { name: /Team offsite/ })).toBeVisible();
  await expect(cardValue(page, "Remaining days")).toHaveText("20");
});

test("an employee with no approved leave sees the full 20 days [R2.3]", async ({ page }) => {
  await pickUser(page, "Emma Wilson");
  await expect(cardValue(page, "Remaining days")).toHaveText("20");
  await expect(cardValue(page, "Approved days taken")).toHaveText("0");
});

test("a valid request is saved as Pending in history [R3.1]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await submitLeave(page, "2025-06-02", "2025-06-03", "Dentist");
  const row = page.getByRole("row", { name: /Dentist/ });
  await expect(row).toBeVisible();
  await expect(row.getByText("Pending", { exact: true })).toBeVisible();
});

test("an end date before the start date is refused [R3.2]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await submitLeave(page, "2025-06-10", "2025-06-09", "Wrong dates");
  await expect(page.getByText("End date cannot be before the start date.")).toBeVisible();
  await expect(page.getByRole("row", { name: /Wrong dates/ })).toHaveCount(0);
});

test("a missing start or end date is refused with a required error [R3.3]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await submitLeave(page, "", "", "No dates");
  await expect(page.getByText("Start date is required.")).toBeVisible();
  await expect(page.getByText("End date is required.")).toBeVisible();
  await expect(page.getByRole("row", { name: /No dates/ })).toHaveCount(0);
});

test("an empty reason is refused with a required error [R3.4]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await submitLeave(page, "2025-06-02", "2025-06-03", "   ");
  await expect(page.getByText("A reason is required.")).toBeVisible();
  await expect(page.getByRole("row", { name: /2025-06-02/ })).toHaveCount(0);
});

test("a request over the remaining balance is refused and shows the balance [R3.5]", async ({ page }) => {
  await pickUser(page, "Aisha Khan");
  // Four working weeks is 20 days; Aisha has 15 left.
  await submitLeave(page, "2025-06-02", "2025-06-27", "Long trip");
  await expect(page.getByRole("alert")).toContainText("only 15 days remain");
  await expect(page.getByRole("row", { name: /Long trip/ })).toHaveCount(0);
});

test("a Monday to Friday week counts 5 days [R4.1]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await submitLeave(page, "2025-06-09", "2025-06-13", "Week off");
  const row = page.getByRole("row", { name: /Week off/ });
  await expect(row.getByRole("cell").nth(1)).toHaveText("5");
});

test("a Friday to the next Monday counts 2 days [R4.2]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await submitLeave(page, "2025-06-13", "2025-06-16", "Long weekend");
  const row = page.getByRole("row", { name: /Long weekend/ });
  await expect(row.getByRole("cell").nth(1)).toHaveText("2");
});

test("a weekend-only request is refused [R4.3]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await submitLeave(page, "2025-06-14", "2025-06-15", "Weekend only");
  await expect(page.getByRole("alert")).toContainText("only weekend days");
  await expect(page.getByRole("row", { name: /Weekend only/ })).toHaveCount(0);
});

test("history lists dates, days, reason and status [R5.1]", async ({ page }) => {
  await pickUser(page, "Aisha Khan");
  const row = page.getByRole("row", { name: /Family trip/ });
  await expect(row).toContainText("2025-03-10 → 2025-03-14");
  await expect(row.getByRole("cell").nth(1)).toHaveText("5");
  await expect(row).toContainText("Approved");
});

test("an empty history shows a link to request leave [R5.2]", async ({ page }) => {
  await pickUser(page, "Aisha Khan");
  await page.evaluate(() => localStorage.setItem("app:demo-requests", "[]"));
  await page.reload();
  await expect(page.getByText("You have not requested any leave yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Request leave" })).toBeVisible();
});

test("the manager sees pending requests with employee, dates, days and reason [R6.1]", async ({ page }) => {
  await pickUser(page, "Maria Lopez");
  const row = page.getByRole("row", { name: /Spring break with kids/ });
  await expect(row).toContainText("Priya Nair");
  await expect(row).toContainText("2025-04-07 → 2025-04-11");
  await expect(row.getByRole("cell").nth(2)).toHaveText("5");
});

test("the Decided tab lists approved and declined requests [R6.2]", async ({ page }) => {
  await pickUser(page, "Maria Lopez");
  await page.getByRole("tab", { name: /Decided/ }).click();
  await expect(page.getByRole("row", { name: /Family trip/ })).toContainText("Approved");
  await expect(page.getByRole("row", { name: /Dental appointment/ })).toContainText("Approved");
});

test("an empty pending list says there is nothing to review [R6.3]", async ({ page }) => {
  await pickUser(page, "Maria Lopez");
  await page.getByRole("row", { name: /Spring break with kids/ }).getByRole("button", { name: "Approve" }).click();
  await page.getByRole("row", { name: /Visiting parents/ }).getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Nothing to review. There are no pending requests.")).toBeVisible();
});

test("approving a request with enough balance sets it Approved and deducts days once [R7.1]", async ({ page }) => {
  await pickUser(page, "Maria Lopez");
  await page.getByRole("row", { name: /Spring break with kids/ }).getByRole("button", { name: "Approve" }).click();
  await page.getByRole("tab", { name: /Decided/ }).click();
  await expect(page.getByRole("row", { name: /Spring break with kids/ })).toContainText("Approved");
  await pickUser(page, "Priya Nair");
  await expect(cardValue(page, "Remaining days")).toHaveText("15");
  await expect(cardValue(page, "Approved days taken")).toHaveText("5");
});

test("approving past the remaining balance is refused with an error [R7.2]", async ({ page }) => {
  await pickUser(page, "Aisha Khan");
  await submitLeave(page, "2025-06-02", "2025-06-20", "Block A");
  await expect(page.getByRole("row", { name: /Block A/ })).toBeVisible();
  await submitLeave(page, "2025-06-23", "2025-07-11", "Block B");
  await expect(page.getByRole("row", { name: /Block B/ })).toBeVisible();
  await pickUser(page, "Maria Lopez");
  await page.getByRole("link", { name: "Team requests" }).click();
  await page.getByRole("row", { name: /Block A/ }).getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("row", { name: /Block A/ })).toBeHidden();
  await page.getByRole("row", { name: /Block B/ }).getByRole("button", { name: "Approve" }).click();
  await expect(page.getByRole("alert")).toContainText("Approval refused");
});

test("declining a request sets it Declined and leaves the balance unchanged [R7.3]", async ({ page }) => {
  await pickUser(page, "Maria Lopez");
  await page.getByRole("row", { name: /Spring break with kids/ }).getByRole("button", { name: "Decline" }).click();
  await page.getByRole("tab", { name: /Decided/ }).click();
  await expect(page.getByRole("row", { name: /Spring break with kids/ })).toContainText("Declined");
  await pickUser(page, "Priya Nair");
  await expect(cardValue(page, "Remaining days")).toHaveText("20");
});

test("a decided request cannot be decided again and is not deducted twice [R7.4]", async ({ page }) => {
  await pickUser(page, "Maria Lopez");
  await page.getByRole("row", { name: /Spring break with kids/ }).getByRole("button", { name: "Approve" }).click();
  await page.getByRole("tab", { name: /Decided/ }).click();
  const row = page.getByRole("row", { name: /Spring break with kids/ });
  await expect(row).toContainText("Approved");
  await expect(row.getByRole("button")).toHaveCount(0);
  await pickUser(page, "Priya Nair");
  await expect(cardValue(page, "Remaining days")).toHaveText("15");
});

test("an employee cannot see approve or decline controls [R7.5]", async ({ page }) => {
  await pickUser(page, "Aisha Khan");
  await page.getByRole("link", { name: "Team requests" }).click();
  await expect(page.getByText("Only managers can approve or decline requests.")).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Decline" })).toHaveCount(0);
});

test("the team calendar shows approved leave with names and dates [R8.1]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await page.getByRole("link", { name: "Team calendar" }).click();
  await goToMonth(page, 2025, 3);
  await expect(page.getByText("March 2025")).toBeVisible();
  await expect(page.getByTitle("Aisha Khan: 2025-03-10 to 2025-03-14").first()).toBeVisible();
  await expect(page.getByText("Tom Becker").first()).toBeVisible();
});

test("pending and declined requests are not shown on the calendar [R8.2]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await page.getByRole("link", { name: "Team calendar" }).click();
  await goToMonth(page, 2025, 4);
  await expect(page.getByText("April 2025")).toBeVisible();
  await expect(page.getByText("Priya Nair")).toHaveCount(0);
  await expect(page.getByText("Emma Wilson")).toHaveCount(0);
});

test("a month with no approved leave shows an empty state [R8.3]", async ({ page }) => {
  await pickUser(page, "Priya Nair");
  await page.getByRole("link", { name: "Team calendar" }).click();
  await goToMonth(page, 2025, 2);
  await expect(page.getByText("No approved leave in this month.")).toBeVisible();
});
