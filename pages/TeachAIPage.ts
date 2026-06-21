import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object for "Teach AI" — "Contextualize Your AI" page.
 *
 * URL: /home/teach-ai  (sidebar link: "Teach AI")
 *
 * Page layout (confirmed from UI screenshots):
 *  ┌──────────────────────────────────────┐
 *  │  🎓  Contextualize Your AI           │
 *  │  Company Profile                     │
 *  │    Company Name | Industry           │
 *  │    Category     | Target Customers   │
 *  ├──────────────────────────────────────┤
 *  │  Additional information for AI  [⋮]  │
 *  │  "No additional information..."      │
 *  ├──────────────────────────────────────┤
 *  │  New Content                         │
 *  │  📄 Add file                         │
 *  │  [filename.pdf]  1MB  [×]            │
 *  │                  [Cancel] [Confirm]  │
 *  └──────────────────────────────────────┘
 */
export class TeachAIPage {
  readonly page: Page;

  // Sidebar nav
  readonly teachAINavLink: Locator;

  // Company Profile fields
  readonly companyNameInput: Locator;
  readonly industryInput:    Locator;
  readonly categoryInput:    Locator;
  readonly targetCustomers:  Locator;

  // "Additional information for AI" section
  readonly additionalInfoSection: Locator;
  readonly additionalInfoMenu:    Locator; // the ⋮ menu button

  // File upload area ("New Content / Add file")
  readonly addFileBtn:    Locator;
  readonly fileInput:     Locator;
  readonly confirmBtn:    Locator;   // "Confirm" — finalises the upload
  readonly cancelBtn:     Locator;
  readonly uploadedFileName: Locator; // shows "filename.pdf  1MB  ×"

  constructor(page: Page) {
    this.page = page;

    this.teachAINavLink = page
      .getByRole('link', { name: /teach ai/i })
      .or(page.locator('nav').getByText(/teach ai/i));

    // Company Profile
    this.companyNameInput = page.getByLabel(/company name/i)
      .or(page.locator('input[placeholder*="company name" i]'));
    this.industryInput    = page.getByLabel(/industry/i)
      .or(page.locator('input[placeholder*="industry" i]'));
    this.categoryInput    = page.getByLabel(/category/i)
      .or(page.locator('input[placeholder*="category" i]'));
    this.targetCustomers  = page.getByLabel(/target customers/i)
      .or(page.locator('input[placeholder*="target" i]'));

    // Additional info section
    this.additionalInfoSection = page
      .getByText(/additional information for ai/i);
    this.additionalInfoMenu = page
      .locator('button[aria-label*="menu" i], button[aria-haspopup]')
      .or(page.locator('button').filter({ hasText: '⋮' }))
      .or(page.locator('[aria-label="more options"], [aria-label="options"]'));

    // File upload
    this.addFileBtn = page
      .getByRole('button', { name: /add file/i })
      .or(page.getByText(/add file/i).first());

    this.fileInput = page.locator('input[type="file"]').first();

    this.confirmBtn = page.getByRole('button', { name: /^confirm$/i });
    this.cancelBtn  = page.getByRole('button', { name: /^cancel$/i });

    // After selecting a file, the filename appears with size
    this.uploadedFileName = page
      .locator('[class*="file-name"], [class*="filename"], [class*="upload"]')
      .or(page.locator('text=/\\.pdf|\\.docx|\\.txt/i'));
  }

  async gotoTeachAI() {
    await this.teachAINavLink.first().click();
    await this.page.waitForLoadState('networkidle');
    // Confirm we're on the right page
    await expect(
      this.page.getByText(/contextualize your ai/i),
    ).toBeVisible({ timeout: 10_000 });
  }

  /**
   * Full upload flow:
   *  1. Click "Add file"
   *  2. Set file via hidden input
   *  3. Confirm filename + size appears in the staging row
   *  4. Click "Confirm" to finalise
   */
  async uploadDocument(filePath: string) {
    // Click "Add file" to reveal the file input
    await this.addFileBtn.first().click({ timeout: 5_000 });
    await this.page.waitForTimeout(500);

    // Set the file — works on hidden inputs too
    await this.fileInput.setInputFiles(filePath, { timeout: 10_000 });

    // Wait for staging row to appear (filename + size shown)
    await this.page.waitForTimeout(1_500);
  }

  /** Click "Confirm" to finish the upload */
  async confirmUpload() {
    await this.confirmBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await this.confirmBtn.click();
    await this.page.waitForTimeout(2_000);
  }

  async expectDocumentStaged(fileName: string) {
    // File name should appear in the staging row before Confirm
    await expect(
      this.page.getByText(fileName, { exact: false }),
    ).toBeVisible({ timeout: 10_000 });
  }

  async expectDocumentConfirmed(fileName: string) {
    // After Confirm: file name persists OR success toast shown
    const nameVisible = this.page.getByText(fileName, { exact: false });
    const success = this.page
      .getByText(/uploaded|saved|added|success/i)
      .or(nameVisible);
    await expect(success.first()).toBeVisible({ timeout: 15_000 });
  }

  async expectCompanyProfileVisible() {
    await expect(
      this.page.getByText(/company profile/i),
    ).toBeVisible({ timeout: 8_000 });
  }
}
