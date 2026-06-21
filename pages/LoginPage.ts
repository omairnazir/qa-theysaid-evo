import { type Page, type Locator, expect } from '@playwright/test';
import { ONBOARDING } from '../fixtures/test-data';

/**
 * Page Object for the AuthKit login flow used by evo.dev.theysaid.io.
 *
 * Auth flow:
 *  1. evo.dev.theysaid.io  →  redirects to  mystical-turtle-68-staging.authkit.app
 *  2. Enter email → Continue
 *  3. Enter password → Sign in
 *  4. May land on onboarding (/home/onboarding/...) before the main dashboard
 */
export class LoginPage {
  readonly page: Page;

  // Step 1 – email screen
  readonly emailInput: Locator;
  readonly continueBtn: Locator;

  // Step 2 – password screen
  readonly passwordInput: Locator;
  readonly signInBtn: Locator;

  // Error message
  readonly errorMsg: Locator;

  constructor(page: Page) {
    this.page = page;

    this.emailInput = page.locator('input[type="email"], input[name="email"]').first();

    this.continueBtn = page.getByRole('button', { name: /^continue$/i });

    this.passwordInput = page.locator('input[type="password"]').first();

    this.signInBtn = page.getByRole('button', { name: /sign in|log in|continue/i }).last();

    this.errorMsg = page
      .getByRole('alert')
      .or(page.locator('[class*="error"], [class*="alert"]'))
      .or(page.getByText(/invalid|incorrect|wrong|failed/i));
  }

  async goto() {
    await this.page.goto('/', { waitUntil: 'networkidle' });
  }

  /**
   * Full login: email → Continue → password → Sign In
   * Handles the AuthKit two-step flow.
   */
  async login(email: string, password: string) {
    // Fill email and click Continue
    await this.emailInput.waitFor({ state: 'visible', timeout: 15_000 });
    await this.emailInput.fill(email);
    await this.continueBtn.click();

    // Wait for password field
    await this.passwordInput.waitFor({ state: 'visible', timeout: 10_000 });
    await this.passwordInput.fill(password);
    await this.signInBtn.click();

    // May hit onboarding — handle it if so
    await this.handleOnboardingIfPresent();
  }

  /**
   * If the user lands on the onboarding wizard, fill it out and proceed.
   * Safe to call even if onboarding is already past.
   */
  async handleOnboardingIfPresent() {
    try {
      // Wait briefly for onboarding to appear
      await this.page.waitForURL(/onboarding/, { timeout: 8_000 });
    } catch {
      return; // Not on onboarding — already on dashboard
    }

    // Step 1: Company / job title / phone / company-size form
    const companyInput = this.page.locator('input[placeholder*="company" i], input[name*="company" i]').first();
    if (await companyInput.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await companyInput.fill(ONBOARDING.company);

      const jobInput = this.page.locator('input[placeholder*="job" i], input[name*="job" i]').first();
      if (await jobInput.isVisible().catch(() => false)) await jobInput.fill(ONBOARDING.jobTitle);

      const phoneInput = this.page.locator('input[type="tel"], input[placeholder*="phone" i]').first();
      if (await phoneInput.isVisible().catch(() => false)) await phoneInput.fill(ONBOARDING.phone);

      // Company size — pick any option
      const sizeOptions = this.page.locator('button, [role="radio"]').filter({ hasText: /\d/ });
      if (await sizeOptions.first().isVisible({ timeout: 2_000 }).catch(() => false)) {
        await sizeOptions.first().click();
      }

      const continueBtn = this.page.getByRole('button', { name: /continue/i });
      await continueBtn.click();
      await this.page.waitForTimeout(1_000);
    }

    // Step 2: "Why are you trying out TheySaid?" — pick a reason button
    const reasonBtn = this.page.getByRole('button', { name: ONBOARDING.reason });
    if (await reasonBtn.isVisible({ timeout: 4_000 }).catch(() => false)) {
      await reasonBtn.click();
      // Check terms checkbox if unchecked
      const termsCheckbox = this.page.locator('input[type="checkbox"]');
      if (await termsCheckbox.isVisible({ timeout: 2_000 }).catch(() => false)) {
        if (!(await termsCheckbox.isChecked())) await termsCheckbox.check();
      }
      await this.page.getByRole('button', { name: /continue/i }).click();
      await this.page.waitForTimeout(1_000);
    }

    // Step 3: Template question picker — click Skip or Continue to test it out
    const skipBtn = this.page.getByRole('button', { name: /skip/i });
    if (await skipBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await skipBtn.click();
      await this.page.waitForTimeout(1_000);
    }

    // Step 4: Survey preview — click "Done testing, let me in"
    const doneBtn = this.page.getByRole('button', { name: /done testing|let me in/i });
    if (await doneBtn.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await doneBtn.click();
    }

    // Wait to land on main dashboard
    await this.page.waitForURL(/ai-projects|projects|home(?!\/onboarding)/, { timeout: 15_000 });
  }

  async expectDashboard() {
    await expect(this.page).toHaveURL(/ai-projects|projects|home(?!\/onboarding)/i, { timeout: 20_000 });
  }

  async expectErrorVisible() {
    await expect(this.errorMsg.first()).toBeVisible({ timeout: 8_000 });
  }
}
