/**
 * Shared test data / environment helpers.
 *
 * CREDENTIALS: Set env vars before running, or override defaults below.
 *   export TEST_EMAIL="umair.ultracodes@gmail.com"
 *   export TEST_PASSWORD="Test.com123456"
 */
export const TEST_USER = {
  email:    process.env.TEST_EMAIL    ?? 'umair.ultracodes@gmail.com',
  password: process.env.TEST_PASSWORD ?? 'Test.com123456',
};

/** AuthKit login domain (redirected to from evo.dev.theysaid.io) */
export const AUTH_DOMAIN = 'mystical-turtle-68-staging.authkit.app';

export const BASE_URL = process.env.BASE_URL ?? 'https://evo.dev.theysaid.io';

/**
 * Onboarding defaults — used when a fresh account hits the onboarding flow.
 * Tests skip onboarding if already past it.
 */
export const ONBOARDING = {
  company:   'UltraTech',
  jobTitle:  'CEO',
  phone:     '+1 000 000 0000',
  companySize: '1-10',
  reason:    'Better response rates', // button label on step 2
};

/** A unique suffix so parallel runs don't collide on project names */
export function uniqueName(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}
