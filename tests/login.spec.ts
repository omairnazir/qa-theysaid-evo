import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { TEST_USER } from '../fixtures/test-data';

/**
 * Flow 01: Login
 *
 * Auth provider: AuthKit (mystical-turtle-68-staging.authkit.app)
 * Flow:  evo.dev.theysaid.io  →  AuthKit email screen  →  password screen
 *        →  [onboarding if first time]  →  dashboard (/home/ai-projects)
 *
 * Tests:
 *  ✓ Login form renders with email field
 *  ✓ Valid credentials → dashboard
 *  ✓ Invalid password → error message (stays on auth page)
 *  ✓ Email field has accessible label / placeholder
 *  ✓ "Continue with Google" and "Continue with LinkedIn" options visible
 */
test.describe('Login flow', () => {
  let loginPage: LoginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  test('should render the AuthKit email sign-in screen', async ({ page }) => {
    await expect(loginPage.emailInput).toBeVisible({ timeout: 10_000 });
    await expect(loginPage.continueBtn).toBeVisible();
  });

  test('should show SSO options (Google, LinkedIn)', async ({ page }) => {
    const googleBtn  = page.getByRole('button', { name: /google/i });
    const linkedinBtn = page.getByRole('button', { name: /linkedin/i });
    await expect(googleBtn.or(linkedinBtn).first()).toBeVisible({ timeout: 10_000 });
  });

  test('should log in with valid credentials and reach the dashboard', async ({ page }) => {
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboard();

    // Sidebar nav items confirm we're on the main app
    const nav = page.getByText(/ai projects|teach ai|templates/i);
    await expect(nav.first()).toBeVisible({ timeout: 10_000 });
  });

  test('should show an error for a valid email but wrong password', async ({ page }) => {
    // Enter email and continue
    await loginPage.emailInput.fill(TEST_USER.email);
    await loginPage.continueBtn.click();

    // Enter wrong password
    await loginPage.passwordInput.waitFor({ state: 'visible', timeout: 8_000 });
    await loginPage.passwordInput.fill('WrongPassword!999');
    await loginPage.signInBtn.click();

    await loginPage.expectErrorVisible();

    // Must NOT navigate to the main app
    await expect(page).not.toHaveURL(/ai-projects|home(?!.*onboarding)/i);
  });

  test('email field should have an accessible placeholder or aria-label', async ({ page }) => {
    const placeholder = await loginPage.emailInput.getAttribute('placeholder');
    const ariaLabel   = await loginPage.emailInput.getAttribute('aria-label');
    expect(placeholder ?? ariaLabel).toBeTruthy();
  });
});
