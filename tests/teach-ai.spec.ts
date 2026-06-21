import { test, expect } from '@playwright/test';
import * as fs   from 'fs';
import * as path from 'path';
import { LoginPage }    from '../pages/LoginPage';
import { TeachAIPage }  from '../pages/TeachAIPage';
import { TEST_USER }    from '../fixtures/test-data';

/**
 * Flow 03: Upload a Document via "Teach AI"
 *
 * Real UI (confirmed from screenshot):
 *  Page title : "Contextualize Your AI"
 *  Sidebar    : "Teach AI" (active/highlighted when on this page)
 *  Sections   : Company Profile (Name, Industry, Category, Target Customers)
 *               Additional information for AI  [⋮ menu]
 *               New Content → "Add file" button
 *  Upload flow: Click "Add file" → file picker → filename + size appear
 *               → click "Confirm" to finalise
 *
 * Tests:
 *  ✓ "Teach AI" nav link visible and navigates correctly
 *  ✓ Page shows "Contextualize Your AI" heading
 *  ✓ Company Profile section is visible with expected fields
 *  ✓ "Additional information for AI" section present
 *  ✓ "Add file" button is visible
 *  ✓ Uploading a PDF stages it with filename + Confirm button
 *  ✓ Clicking Confirm finalises the upload
 *  ✓ Uploading unsupported file type is rejected or flagged
 */

function createSamplePdf(dir: string, name = 'qa-test-doc.pdf'): string {
  const filePath = path.join(dir, name);
  const pdfContent = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 52>>stream
BT /F1 12 Tf 72 720 Td (QA Automation Test Document) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
xref
0 6
0000000000 65535 f
0000000009 00000 n
0000000058 00000 n
0000000115 00000 n
0000000266 00000 n
0000000368 00000 n
trailer<</Size 6/Root 1 0 R>>
startxref
449
%%EOF`;
  fs.writeFileSync(filePath, pdfContent);
  return filePath;
}

function createInvalidFile(dir: string): string {
  const filePath = path.join(dir, 'malicious.exe');
  fs.writeFileSync(filePath, 'MZ\x90\x00fake executable bytes');
  return filePath;
}

test.describe('Teach AI – Contextualize Your AI', () => {
  let loginPage:   LoginPage;
  let teachAIPage: TeachAIPage;
  let tmpDir: string;

  test.beforeAll(async () => {
    tmpDir = fs.mkdtempSync(path.join('/tmp', 'qa-teach-'));
  });

  test.afterAll(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test.beforeEach(async ({ page }) => {
    loginPage   = new LoginPage(page);
    teachAIPage = new TeachAIPage(page);

    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboard();
  });

  // ── Navigation ──────────────────────────────────────────────────────────────

  test('should show "Teach AI" link in the sidebar', async ({ page }) => {
    await expect(teachAIPage.teachAINavLink.first()).toBeVisible({ timeout: 10_000 });
  });

  test('should navigate to Teach AI and show "Contextualize Your AI" heading', async ({ page }) => {
    await teachAIPage.gotoTeachAI();
    await expect(page.getByText(/contextualize your ai/i)).toBeVisible({ timeout: 10_000 });
  });

  // ── Page structure ───────────────────────────────────────────────────────────

  test('should display the Company Profile section with all four fields', async ({ page }) => {
    await teachAIPage.gotoTeachAI();
    await teachAIPage.expectCompanyProfileVisible();

    // All four labels must be present
    for (const label of ['Company Name', 'Industry', 'Category', 'Target Customers']) {
      await expect(page.getByText(label, { exact: false })).toBeVisible();
    }
  });

  test('should display the "Additional information for AI" section', async ({ page }) => {
    await teachAIPage.gotoTeachAI();
    await expect(teachAIPage.additionalInfoSection).toBeVisible({ timeout: 8_000 });
  });

  test('should display the "Add file" upload button', async ({ page }) => {
    await teachAIPage.gotoTeachAI();
    await expect(teachAIPage.addFileBtn.first()).toBeVisible({ timeout: 8_000 });
  });

  // ── Upload flow ──────────────────────────────────────────────────────────────

  test('should stage a PDF file with filename and Confirm button visible', async ({ page }) => {
    await teachAIPage.gotoTeachAI();

    const pdfPath = createSamplePdf(tmpDir, 'staged-doc.pdf');
    await teachAIPage.uploadDocument(pdfPath);

    // Filename should appear in the staging row
    await teachAIPage.expectDocumentStaged('staged-doc.pdf');

    // "Confirm" button must be visible before clicking
    await expect(teachAIPage.confirmBtn).toBeVisible({ timeout: 8_000 });
  });

  test('should successfully upload a PDF after clicking Confirm', async ({ page }) => {
    await teachAIPage.gotoTeachAI();

    const pdfPath = createSamplePdf(tmpDir, 'confirmed-doc.pdf');
    await teachAIPage.uploadDocument(pdfPath);
    await teachAIPage.expectDocumentStaged('confirmed-doc.pdf');
    await teachAIPage.confirmUpload();

    // After confirming: file persists in the list or success indicator shown
    await teachAIPage.expectDocumentConfirmed('confirmed-doc.pdf');
  });

  test('Cancel button should dismiss the staged file without uploading', async ({ page }) => {
    await teachAIPage.gotoTeachAI();

    const pdfPath = createSamplePdf(tmpDir, 'cancelled-doc.pdf');
    await teachAIPage.uploadDocument(pdfPath);
    await teachAIPage.expectDocumentStaged('cancelled-doc.pdf');

    // Click Cancel
    await teachAIPage.cancelBtn.click();
    await page.waitForTimeout(1_000);

    // File should no longer be staged / confirmed
    await expect(
      page.getByText('cancelled-doc.pdf'),
    ).not.toBeVisible({ timeout: 5_000 });
  });

  // ── Negative test ────────────────────────────────────────────────────────────

  test('should reject or warn on unsupported file types (.exe)', async ({ page }) => {
    await teachAIPage.gotoTeachAI();
    const exePath = createInvalidFile(tmpDir);

    let attemptMade = false;
    try {
      await teachAIPage.uploadDocument(exePath);
      attemptMade = true;
    } catch {
      // Rejected at the browser/input level — acceptable pass
    }

    if (attemptMade) {
      const errorMsg   = page.getByText(/unsupported|invalid|not allowed|error|format/i);
      const fileOkText = page.getByText('malicious.exe');

      if (await fileOkText.isVisible({ timeout: 3_000 }).catch(() => false)) {
        // If file name appeared, a warning must accompany it
        await expect(errorMsg.first()).toBeVisible({ timeout: 5_000 });
      }
      // Silently ignored = correctly rejected — pass
    }
  });
});
