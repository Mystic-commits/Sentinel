import { defineConfig } from '@playwright/test';

const deployedUrl = process.env.SENTINEL_TEST_SITE;
const localUrl = 'http://localhost:4173';

export default defineConfig({
    testDir: './tests',
    use: {
        baseURL: deployedUrl || localUrl,
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    },
    projects: [
        { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
        { name: 'mobile', use: { viewport: { width: 375, height: 812 }, hasTouch: true } },
    ],
    webServer: deployedUrl ? undefined : {
        command: 'serve out --no-clipboard --no-port-switching --listen tcp://localhost:4173',
        url: localUrl,
        reuseExistingServer: false,
    },
});
