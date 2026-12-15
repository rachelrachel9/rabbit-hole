// @ts-check
const { defineConfig, devices } = require('@playwright/test');
const local = process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {};
// Locally only Chrome may be available; CI installs all three engines.
const projects = [
  { name: 'desktop-chrome', use: { ...devices['Desktop Chrome'], ...local } },
  { name: 'phone-chrome', use: { ...devices['Pixel 7'], ...local } },
];
if (process.env.CI) {
  projects.push(
    { name: 'desktop-firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'iphone-safari', use: { ...devices['iPhone 13'] } },
    { name: 'ipad-safari', use: { ...devices['iPad (gen 7)'] } },
  );
}
module.exports = defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: { baseURL: 'http://localhost:4173', trace: 'retain-on-failure' },
  webServer: { command: 'npx http-server . -p 4173 -c-1 --silent', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
  projects,
});
