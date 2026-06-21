import { test, expect } from '@playwright/test';
import { LoginPage }    from '../pages/LoginPage';
import { ProjectsPage } from '../pages/ProjectsPage';
import { SurveyPage }   from '../pages/SurveyPage';
import { TEST_USER, uniqueName } from '../fixtures/test-data';

/**
 * Flow 04: Publish a Project + Take Its Survey
 *
 * Real UI (confirmed from screenshots):
 *
 *  Publish button : top-right header of the project page (always visible)
 *  After clicking : modal "Your project has been published!" 🎉
 *  Modal tabs     : Link | Email | Website | QR Code | Panel
 *  Survey URL     : https://evo.dev.theysaid.io/survey/project/{uuid}
 *                   shown in a readonly input with a green "Copied" button
 *  URL pattern    : /projects/{uuid}?tab=analytics  (page stays here)
 *
 *  Survey UI (seen during onboarding preview):
 *   - Numbered pill buttons 1–5 (CSAT) or 0–10 (NPS)
 *   - "Send" button to submit rating
 *   - Follow-up conversational AI flow
 *
 * Tests:
 *  ✓ "Publish" button visible in project header
 *  ✓ Clicking Publish opens "Your project has been published!" modal
 *  ✓ Modal contains all 5 share tabs (Link, Email, Website, QR Code, Panel)
 *  ✓ Modal shows "Copy and paste link" section
 *  ✓ Survey URL in modal matches /survey/project/ pattern
 *  ✓ "Copied" button (green) is present after publish
 *  ✓ Navigating to the survey URL loads the survey UI
 *  ✓ Survey renders numbered rating buttons
 *  ✓ Completing a survey round (select rating → Send) works
 *  ✓ Modal can be closed with ×
 */
test.describe('Publish Project + Take Survey flow', () => {
  let loginPage:    LoginPage;
  let projectsPage: ProjectsPage;
  let surveyPage:   SurveyPage;
  let projectName:  string;

  test.beforeEach(async ({ page }) => {
    loginPage    = new LoginPage(page);
    projectsPage = new ProjectsPage(page);
    surveyPage   = new SurveyPage(page);

    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboard();

    projectName = uniqueName('Publish Test');
    await projectsPage.gotoProjects();
    await projectsPage.createProject(projectName, 'Project for publish + survey e2e test');
    await projectsPage.openProject(projectName);
  });

  // ── Publish button ───────────────────────────────────────────────────────────

  test('should show a "Publish" button in the project header', async ({ page }) => {
    await expect(projectsPage.publishBtn.first()).toBeVisible({ timeout: 10_000 });
  });

  // ── Published modal ──────────────────────────────────────────────────────────

  test('should open "Your project has been published!" modal after clicking Publish', async ({ page }) => {
    await projectsPage.clickPublish();
    await projectsPage.expectPublishedModal();
  });

  test('modal should contain all 5 share tabs: Link, Email, Website, QR Code, Panel', async ({ page }) => {
    await projectsPage.clickPublish();
    await projectsPage.expectPublishedModal();

    for (const tab of [
      projectsPage.linkTab,
      projectsPage.emailTab,
      projectsPage.websiteTab,
      projectsPage.qrCodeTab,
      projectsPage.panelTab,
    ]) {
      await expect(tab.first()).toBeVisible({ timeout: 8_000 });
    }
  });

  test('modal should show a "Copy and paste link" section with the survey URL', async ({ page }) => {
    await projectsPage.clickPublish();
    await projectsPage.expectPublishedModal();

    await expect(page.getByText(/copy and paste link/i)).toBeVisible({ timeout: 8_000 });

    // Survey URL must match the known pattern
    const surveyUrl = await projectsPage.getSurveyUrl();
    expect(surveyUrl, 'Survey URL should contain /survey/project/').toMatch(/survey\/project\//i);
  });

  test('should show the green "Copied" button indicating link was auto-copied', async ({ page }) => {
    await projectsPage.clickPublish();
    await projectsPage.expectPublishedModal();

    await expect(projectsPage.copiedBtn.first()).toBeVisible({ timeout: 8_000 });
  });

  test('should close the published modal with the × button', async ({ page }) => {
    await projectsPage.clickPublish();
    await projectsPage.expectPublishedModal();
    await projectsPage.closePublishedModal();

    // Modal should be gone
    await expect(projectsPage.publishedModalTitle).not.toBeVisible({ timeout: 5_000 });
  });

  test('URL should stay on the project analytics page after publish', async ({ page }) => {
    await projectsPage.clickPublish();
    await projectsPage.expectPublishedModal();

    // Page URL should remain /projects/{uuid}
    await expect(page).toHaveURL(/\/projects\/[a-f0-9-]+/i);
  });

  // ── Survey (public URL) ──────────────────────────────────────────────────────

  test('navigating to the survey URL should load the survey', async ({ page }) => {
    await projectsPage.clickPublish();
    await projectsPage.expectPublishedModal();

    const surveyUrl = await projectsPage.getSurveyUrl();
    expect(surveyUrl).toBeTruthy();

    if (surveyUrl) {
      await page.goto(surveyUrl);
      await page.waitForLoadState('networkidle');

      // Survey page must load without error
      await expect(page).not.toHaveURL(/404|error/i);

      // Some survey content must appear
      const surveyContent = page
        .getByText(/how|satisfied|recommend|rate/i)
        .or(surveyPage.ratingButtons.first())
        .or(page.getByRole('button', { name: /send/i }));

      await expect(surveyContent.first()).toBeVisible({ timeout: 15_000 });
    }
  });

  test('survey should render numbered rating buttons (1–5 or 0–10)', async ({ page }) => {
    await projectsPage.clickPublish();
    const surveyUrl = await projectsPage.getSurveyUrl();

    if (surveyUrl) {
      await page.goto(surveyUrl);
      await surveyPage.waitForSurvey();

      const count = await surveyPage.ratingButtons.count();
      expect(count, 'Expected at least 5 rating buttons').toBeGreaterThanOrEqual(5);
    }
  });

  test('should complete a survey round: select rating → Send', async ({ page }) => {
    await projectsPage.clickPublish();
    const surveyUrl = await projectsPage.getSurveyUrl();

    if (surveyUrl) {
      await page.goto(surveyUrl);
      await surveyPage.waitForSurvey();
      await surveyPage.completeSurvey();
      await surveyPage.expectSurveyCompleted();
    }
  });
});
