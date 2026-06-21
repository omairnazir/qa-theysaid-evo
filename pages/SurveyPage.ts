import { type Page, type Locator, expect } from '@playwright/test';

/**
 * Page Object for TheySaid survey UI.
 *
 * The survey (seen in onboarding and after project publish) renders:
 *  - A question card with numbered buttons 1–5 (CSAT style) or NPS 0–10
 *  - A "Send" button to submit the selected rating
 *  - Optionally a follow-up text/chat input
 *  - A "Done testing, let me in" or "Skip" button to exit the preview
 *
 * URL pattern: /home/onboarding/survey/{uuid}  or  /survey/{uuid}
 */
export class SurveyPage {
  readonly page: Page;

  // Rating buttons (numbered pills: 1 2 3 4 5 or 0–10)
  readonly ratingButtons: Locator;

  // "Send" button — submits the selected rating
  readonly sendBtn: Locator;

  // "Done testing, let me in" — exits survey preview
  readonly doneBtn: Locator;

  // Skip button in survey preview context
  readonly skipBtn: Locator;

  // Thank-you / completion text
  readonly thankYouMsg: Locator;

  constructor(page: Page) {
    this.page = page;

    this.ratingButtons = page.getByRole('button').filter({ hasText: /^[0-9]{1,2}$/ });

    this.sendBtn = page.getByRole('button', { name: /^send$/i });

    this.doneBtn = page.getByRole('button', { name: /done testing|let me in/i });

    this.skipBtn = page.getByRole('button', { name: /^skip$/i });

    this.thankYouMsg = page
      .getByText(/thank you|thanks|submitted|completed|done/i)
      .or(page.locator('[class*="thank"], [class*="complete"]'));
  }

  async waitForSurvey() {
    await expect(
      this.ratingButtons.first().or(this.sendBtn).or(this.skipBtn),
    ).toBeVisible({ timeout: 15_000 });
  }

  /**
   * Select rating 4 (good score, not extreme) and click Send.
   * Repeats for any follow-up questions until Send is gone or Done appears.
   */
  async completeSurvey() {
    const MAX_ROUNDS = 5;

    for (let i = 0; i < MAX_ROUNDS; i++) {
      // Pick button "4" if available, else the last button
      const btn4 = this.page.getByRole('button', { name: /^4$/ });
      if (await btn4.isVisible({ timeout: 2_000 }).catch(() => false)) {
        await btn4.click();
      } else {
        const allRatings = this.ratingButtons;
        const count = await allRatings.count();
        if (count > 0) await allRatings.nth(Math.floor(count / 2)).click();
      }

      // Click Send
      if (await this.sendBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await this.sendBtn.click();
        await this.page.waitForTimeout(1_000);
      } else {
        break;
      }

      // If "Done testing, let me in" appeared — we're finished
      if (await this.doneBtn.isVisible({ timeout: 2_000 }).catch(() => false)) break;
      // If thank-you message appeared — done
      if (await this.thankYouMsg.first().isVisible({ timeout: 1_000 }).catch(() => false)) break;
    }
  }

  /** Click "Done testing, let me in" to close the survey preview */
  async exitSurveyPreview() {
    if (await this.doneBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await this.doneBtn.click();
      await this.page.waitForLoadState('networkidle');
    }
  }

  async expectSurveyCompleted() {
    // Either thank-you message or the survey question area disappears
    const completed = this.thankYouMsg.or(this.doneBtn);
    await expect(completed.first()).toBeVisible({ timeout: 15_000 });
  }
}
