import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object for AI Projects — create, open, and publish projects.
 *
 * Confirmed from UI screenshots:
 *  - Sidebar nav: "AI Projects"
 *  - Project page URL: /projects/{uuid}?tab=analytics
 *  - "Publish" button: top-right header of the project page
 *  - After publish: modal "Your project has been published!" with tabs:
 *      Link | Email | Website | QR Code | Panel
 *  - Survey URL shown: https://evo.dev.theysaid.io/survey/project/{uuid}
 *  - "Copy and paste link" section with green "Copied" button auto-triggered
 */
export class ProjectsPage {
  readonly page: Page;

  // Project list
  readonly newProjectBtn: Locator;
  readonly projectNameInput: Locator;
  readonly projectDescInput: Locator;
  readonly saveCreateBtn: Locator;

  // Project header — top-right "Publish" button
  readonly publishBtn: Locator;

  // Published modal
  readonly publishedModal: Locator;
  readonly publishedModalTitle: Locator;
  readonly surveyLinkInput: Locator;
  readonly copiedBtn: Locator;
  readonly closeModalBtn: Locator;

  // Modal share tabs
  readonly linkTab:    Locator;
  readonly emailTab:   Locator;
  readonly websiteTab: Locator;
  readonly qrCodeTab:  Locator;
  readonly panelTab:   Locator;

  constructor(page: Page) {
    this.page = page;

    // ── Create project ──────────────────────────────────────────────
    this.newProjectBtn = page
      .getByRole('button', { name: /new project|create project|\+ project|new ai project/i })
      .or(page.getByRole('link', { name: /new project|create/i }))
      .or(page.locator('[data-testid*="create"], [data-testid*="new-project"]'));

    this.projectNameInput = page
      .getByRole('textbox', { name: /project name|name/i })
      .or(page.locator('input[placeholder*="name" i]'))
      .or(page.locator('input[placeholder*="project" i]'));

    this.projectDescInput = page
      .getByRole('textbox', { name: /description/i })
      .or(page.locator('textarea'))
      .first();

    this.saveCreateBtn = page
      .getByRole('button', { name: /^create$|^save$|^next$|^continue$/i })
      .last();

    // ── Publish — top-right header button ──────────────────────────
    this.publishBtn = page
      .getByRole('button', { name: /^publish$/i })
      .or(page.locator('header button', { hasText: /publish/i }))
      .or(page.locator('[data-testid*="publish"]'));

    // ── Published modal ────────────────────────────────────────────
    this.publishedModal = page.locator('[role="dialog"]')
      .or(page.locator('[class*="modal"], [class*="dialog"]'));

    this.publishedModalTitle = page.getByText(/your project has been published/i);

    // The link input showing the survey URL
    this.surveyLinkInput = page
      .locator('input[value*="survey/project"]')
      .or(page.locator('input[readonly]'))
      .or(page.getByText(/evo\.dev\.theysaid\.io\/survey\/project/i));

    // Green "Copied" button (auto-triggered on modal open)
    this.copiedBtn = page
      .getByRole('button', { name: /copied/i })
      .or(page.locator('button', { hasText: /copied/i }));

    this.closeModalBtn = page
      .locator('[aria-label="Close"], [aria-label="close"]')
      .or(page.locator('button').filter({ hasText: '×' }))
      .or(page.locator('button[data-testid*="close"]'));

    // Modal tabs
    this.linkTab    = page.getByRole('tab', { name: /^link$/i })
      .or(page.getByRole('button', { name: /^link$/i }));
    this.emailTab   = page.getByRole('tab', { name: /^email$/i })
      .or(page.getByRole('button', { name: /^email$/i }));
    this.websiteTab = page.getByRole('tab', { name: /^website$/i })
      .or(page.getByRole('button', { name: /^website$/i }));
    this.qrCodeTab  = page.getByRole('tab', { name: /qr code/i })
      .or(page.getByRole('button', { name: /qr code/i }));
    this.panelTab   = page.getByRole('tab', { name: /^panel$/i })
      .or(page.getByRole('button', { name: /^panel$/i }));
  }

  // ── Navigation ────────────────────────────────────────────────────

  async gotoProjects() {
    const aiProjectsNav = this.page
      .getByRole('link', { name: /ai projects/i })
      .or(this.page.getByText('AI Projects').first());

    if (await aiProjectsNav.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await aiProjectsNav.click();
    } else {
      await this.page.goto('/home/ai-projects');
    }
    await this.page.waitForLoadState('networkidle');
  }

  // ── Create ────────────────────────────────────────────────────────

  async createProject(name: string, description?: string) {
    await this.newProjectBtn.first().click();
    await this.projectNameInput.waitFor({ state: 'visible', timeout: 8_000 });
    await this.projectNameInput.fill(name);

    if (description) {
      try { await this.projectDescInput.fill(description); } catch { /* optional */ }
    }

    await this.saveCreateBtn.click();
    await this.page.waitForLoadState('networkidle');
    await this.page.waitForTimeout(1_000);
  }

  async expectProjectVisible(name: string) {
    await expect(
      this.page.getByText(name, { exact: false }),
    ).toBeVisible({ timeout: 15_000 });
  }

  async openProject(name: string) {
    await this.page.getByText(name, { exact: false }).first().click();
    await this.page.waitForLoadState('networkidle');
  }

  // ── Publish ───────────────────────────────────────────────────────

  async clickPublish() {
    // "Publish" is in the top-right header of the project page
    await this.publishBtn.first().waitFor({ state: 'visible', timeout: 10_000 });
    await this.publishBtn.first().click();
    // Wait for the "Your project has been published!" modal
    await this.publishedModalTitle.waitFor({ state: 'visible', timeout: 15_000 });
  }

  async expectPublishedModal() {
    await expect(this.publishedModalTitle).toBeVisible({ timeout: 10_000 });
  }

  /** Extract the survey URL from the modal link input */
  async getSurveyUrl(): Promise<string | null> {
    try {
      const input = this.page.locator('input[readonly]').first();
      return await input.inputValue({ timeout: 5_000 });
    } catch {
      return null;
    }
  }

  async closePublishedModal() {
    if (await this.closeModalBtn.first().isVisible({ timeout: 3_000 }).catch(() => false)) {
      await this.closeModalBtn.first().click();
    } else {
      await this.page.keyboard.press('Escape');
    }
    await this.page.waitForTimeout(500);
  }
}
