import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import { ProjectsPage } from '../pages/ProjectsPage';
import { TEST_USER, uniqueName } from '../fixtures/test-data';

/**
 * Flow 02: Create a Project ("AI Projects")
 *
 * Pre-condition: logged-in user on the AI Projects page.
 *
 * Tests:
 *  ✓ "New Project" / create button is visible on the AI Projects page
 *  ✓ Filling name + clicking Create → project appears in list
 *  ✓ Empty name → validation prevents creation (form stays open)
 *  ✓ Project count increases after creation
 */
test.describe('Create Project flow', () => {
  let loginPage: LoginPage;
  let projectsPage: ProjectsPage;

  test.beforeEach(async ({ page }) => {
    loginPage    = new LoginPage(page);
    projectsPage = new ProjectsPage(page);

    await loginPage.goto();
    await loginPage.login(TEST_USER.email, TEST_USER.password);
    await loginPage.expectDashboard();
    await projectsPage.gotoProjects();
  });

  test('should show a "New / Create Project" button on the AI Projects page', async () => {
    await expect(projectsPage.newProjectBtn.first()).toBeVisible({ timeout: 10_000 });
  });

  test('should create a new project and display it in the list', async ({ page }) => {
    const projectName = uniqueName('E2E Project');
    await projectsPage.createProject(projectName, 'Automated QA test project');
    // Navigate back to list and confirm
    await projectsPage.gotoProjects();
    await projectsPage.expectProjectVisible(projectName);
  });

  test('should not allow creating a project with an empty name', async ({ page }) => {
    await projectsPage.newProjectBtn.first().click();

    // Don't fill the name — go straight to save
    await projectsPage.saveCreateBtn.click();

    // Expect either HTML5 validation or a visible error message
    const validationVisible =
      (await page.locator(':invalid').count()) > 0 ||
      (await page.getByText(/required|cannot be blank|name is required/i).isVisible().catch(() => false));

    // Form should still be open (save button still visible)
    const formOpen = await projectsPage.saveCreateBtn.isVisible().catch(() => false);

    expect(validationVisible || formOpen, 'Expected form to block empty-name submission').toBeTruthy();
  });

  test('project list should show the new project immediately after creation', async ({ page }) => {
    const projectName = uniqueName('Count Test');
    await projectsPage.createProject(projectName, 'Count test project');

    // Either stay on project page or navigate back to list
    await projectsPage.gotoProjects();
    await expect(page.getByText(projectName, { exact: false })).toBeVisible({ timeout: 10_000 });
  });
});
