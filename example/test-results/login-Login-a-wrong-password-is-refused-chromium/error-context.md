# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: ui/login.spec.ts >> Login >> a wrong password is refused
- Location: tests/ui/login.spec.ts:20:7

# Error details

```
Test timeout of 45000ms exceeded.
```

```
Error: locator.click: Test timeout of 45000ms exceeded.
Call log:
  - waiting for getByTestId('login-button')

```

# Page snapshot

```yaml
- generic [ref=e2]:
  - generic [ref=e3]:
    - text: View the
    - link "Documentation" [ref=e4] [cursor=pointer]:
      - /url: https://testsmith-io.github.io/practice-software-testing/#/
    - text: for this application.
  - generic [ref=e5]:
    - generic [ref=e7]:
      - generic [ref=e8]: Practice Black Box Testing & Bug Hunting
      - button "Testing Guide" [ref=e9] [cursor=pointer]
    - navigation [ref=e10]:
      - generic [ref=e11]:
        - link "Practice Software Testing - Toolshop" [ref=e12] [cursor=pointer]:
          - /url: /
        - generic [ref=e31]:
          - menubar "Main menu" [ref=e32]:
            - menuitem [ref=e33]:
              - link "Home" [ref=e34] [cursor=pointer]:
                - /url: /
            - menuitem [ref=e35]:
              - button "Categories" [ref=e36] [cursor=pointer]
            - menuitem [ref=e37]:
              - link "Contact" [ref=e38] [cursor=pointer]:
                - /url: /contact
            - menuitem [ref=e39]:
              - link "Sign in" [ref=e40] [cursor=pointer]:
                - /url: /auth/login
          - button "Select language" [ref=e42] [cursor=pointer]: EN
  - generic [ref=e50]:
    - heading "Login" [level=3] [ref=e51]
    - generic [ref=e52]:
      - generic [ref=e53]:
        - generic [ref=e54]: Email address *
        - textbox "Email address *" [ref=e55]:
          - /placeholder: Your email
          - text: buyer.9327aa76@example.com
      - generic [ref=e56]:
        - generic [ref=e57]: Password *
        - generic [ref=e59]:
          - textbox "Password *" [active] [ref=e60]:
            - /placeholder: Your password
            - text: Wrong-Pass-1
          - button [ref=e62] [cursor=pointer]
      - button "Login" [ref=e67] [cursor=pointer]
    - paragraph [ref=e69]:
      - text: Not yet an account?
      - link "Register your account" [ref=e70] [cursor=pointer]:
        - /url: /auth/register
      - link "Forgot your Password?" [ref=e71] [cursor=pointer]:
        - /url: /auth/forgot-password
  - contentinfo [ref=e73]:
    - generic [ref=e74]:
      - text: This is a DEMO application (
      - link "GitHub repo" [ref=e75] [cursor=pointer]:
        - /url: https://github.com/testsmith-io/practice-software-testing
      - text: ), used for software testing training purpose. |
      - link "Privacy Policy" [ref=e76] [cursor=pointer]:
        - /url: /privacy
      - text: "| Banner photo by"
      - link "Barn Images" [ref=e77] [cursor=pointer]:
        - /url: https://unsplash.com/@barnimages
      - text: "on"
      - link "Unsplash" [ref=e78] [cursor=pointer]:
        - /url: https://unsplash.com/photos/t5YUoHW6zRo
      - text: .
    - generic [ref=e79]: v6.0.0 | Built 2026-07-05 | Angular 20.0.5
  - button "Open chat" [ref=e81] [cursor=pointer]
  - button "Show live shop activity" [ref=e85] [cursor=pointer]
```

# Test source

```ts
  1  | import type { Locator, Page } from '@playwright/test';
  2  | 
  3  | export class LoginPage {
  4  |   readonly email: Locator;
  5  |   readonly password: Locator;
  6  |   readonly submit: Locator;
  7  |   readonly error: Locator;
  8  |   readonly emailError: Locator;
  9  |   readonly passwordError: Locator;
  10 | 
  11 |   constructor(private readonly page: Page) {
  12 |     this.email = page.getByTestId('email');
  13 |     this.password = page.getByTestId('password');
  14 |     this.submit = page.getByTestId('login-button');
  15 |     this.error = page.getByTestId('login-error');
  16 |     this.emailError = page.getByTestId('email-error');
  17 |     this.passwordError = page.getByTestId('password-error');
  18 |   }
  19 | 
  20 |   async open() {
  21 |     await this.page.goto('/auth/login', { waitUntil: 'domcontentloaded' });
  22 |   }
  23 | 
  24 |   async login(email: string, password: string) {
  25 |     await this.email.fill(email);
  26 |     await this.password.fill(password);
> 27 |     await this.submit.click();
     |                       ^ Error: locator.click: Test timeout of 45000ms exceeded.
  28 |   }
  29 | }
  30 | 
```