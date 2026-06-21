# QA E2E Test Suite — evo.dev.theysaid.io

Automated end-to-end tests built with **Playwright + TypeScript** for the QA interview assessment.

## Test coverage — 28 tests across 4 flows

| # | Flow | Spec | Tests |
|---|------|------|-------|
| 01 | **Login** | `tests/login.spec.ts` | 5 |
| 02 | **Create Project** | `tests/create-project.spec.ts` | 4 |
| 03 | **Teach AI – Upload Doc** | `tests/teach-ai.spec.ts` | 8 |
| 04 | **Publish + Survey** | `tests/publish-survey.spec.ts` | 10 |

> **Registration skipped** — requires manually entering an OTP from email.

---

## Real app details (discovered by manual exploration)

| Aspect | Detail |
|--------|--------|
| Auth provider | AuthKit (`mystical-turtle-68-staging.authkit.app`) |
| Sign-in flow | Email → Continue → Password → Sign In (two-step) |
| SSO options | Continue with Google / Continue with LinkedIn |
| Post-login | Onboarding wizard (`/home/onboarding/...`) — auto-handled |
| Main nav | AI Projects · Teach AI · Templates |
| Teach AI page | "Contextualize Your AI" — Company Profile + "Add file" + Confirm |
| Publish button | Top-right header of any project page |
| Publish result | Modal: "Your project has been published!" 🎉 |
| Modal tabs | Link · Email · Website · QR Code · Panel |
| Survey URL | `https://evo.dev.theysaid.io/survey/project/{uuid}` |
| Survey UI | Numbered pill buttons (1–5 CSAT / 0–10 NPS) + "Send" button |

---

## Setup

```bash
npm install
npx playwright install chromium

export TEST_EMAIL="umair.ultracodes@gmail.com"
export TEST_PASSWORD="Test.com123456"
```

---

## Running tests

```bash
npm test                      # all 4 flows, 4 parallel workers
npm run test:login            # Flow 01
npm run test:create-project   # Flow 02
npm run test:teach-ai         # Flow 03
npm run test:publish-survey   # Flow 04
npm run test:headed           # watch in browser
npm run test:report           # open HTML report
```

---

## Architecture

```
qa-theysaid-evo/
├── playwright.config.ts      # 4 workers · HTML report · 60s timeout · 1 retry
├── tsconfig.json
├── package.json
├── fixtures/
│   └── test-data.ts          # credentials · onboarding defaults · uniqueName()
├── pages/
│   ├── LoginPage.ts          # AuthKit 2-step + onboarding auto-handler
│   ├── ProjectsPage.ts       # Create · Publish · Published modal · Survey URL
│   ├── TeachAIPage.ts        # Add file → stage → Confirm / Cancel
│   └── SurveyPage.ts         # Numbered pill buttons · Send · Done testing
└── tests/
    ├── login.spec.ts
    ├── create-project.spec.ts
    ├── teach-ai.spec.ts
    └── publish-survey.spec.ts
```

### Design decisions

| Decision | Reason |
|----------|--------|
| AuthKit 2-step login | Email → Continue is a separate request from password submission |
| `handleOnboardingIfPresent()` | Silently skips onboarding for accounts that have already completed it |
| `uniqueName()` timestamps | Prevents collisions across 4 parallel workers |
| Resilient locators (3 fallbacks each) | ARIA role → placeholder → CSS class — survives minor DOM refactors |
| Teach AI: Add file → stage → Confirm | 3-step upload matched from real UI screenshot |
| Publish: modal-based | "Your project has been published!" modal contains the survey URL |
| Survey URL extracted from modal | Avoids fragile DOM crawling; uses the `readonly` input value directly |

---

## Bugs found during exploration

### [BUG-01] Phone validation rejects valid international formats
**Steps:** Onboarding → Phone Number → enter `+44 7911 123456`  
**Expected:** Accepted (valid E.164)  
**Actual:** `"Please enter phone number in format: +1 000 000 0000"` — only NA format accepted  
**Severity:** Medium — blocks non-US users from completing onboarding

### [BUG-02] Phone validation fires on every keystroke, not on blur
**Steps:** Onboarding → Phone Number → start typing  
**Expected:** Validation shown after field loses focus or form submit  
**Actual:** Error appears immediately on each keystroke  
**Severity:** Low — UX / premature feedback

### [BUG-03] "Copied" button state persists even after link changes tab
**Steps:** Publish modal → Link tab shows "Copied" → switch to Email tab → back to Link  
**Expected:** "Copy" button (ready to copy again)  
**Actual:** "Copied" state may persist without re-triggering a clipboard write  
**Severity:** Low — cosmetic / clipboard UX

---

## Session recording
> To be added to repository README per assessment step [08].
> Google Drive link: _(https://drive.google.com/file/d/1SffHrCJgsZ7rGkr5WBxyUl81NZudN9OK/view?usp=sharing)_
