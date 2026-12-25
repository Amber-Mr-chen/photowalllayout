// Regression: sample produces visible measurements without replacing the visitor's draft.
// Run after npm run build: node scripts/check-planner-sample.mjs
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const port = 43871;
const server = spawn('python3', ['-m', 'http.server', String(port), '--directory', 'dist'], { stdio: 'ignore' });
let browser;
try {
  for (let attempt = 0; ; attempt++) {
    try { if ((await fetch(`http://localhost:${port}/`)).ok) break; } catch {}
    if (attempt === 40) throw Error('Static server did not start');
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  browser = await chromium.launch({ headless: true });
  for (const route of ['/', '/pricing/']) for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    await page.goto(`http://localhost:${port}${route}`);
    const wall = page.locator('[data-tool-input="ww"]');
    await wall.fill('100');
    await wall.blur();
    await page.getByRole('button', { name: 'Try a five-frame example' }).click();
    const result = page.locator('[data-tool-output="wall-plan"]');
    await result.waitFor();
    const proof = await result.evaluate(el => ({ text: el.textContent, top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom, state: el.dataset.state }));
    assert.equal(proof.state, 'success');
    assert.match(proof.text, /Span: 44 in · Left: 20 in · Right: 20 in/);
    assert.ok(proof.top >= 0 && proof.bottom <= 900, JSON.stringify(proof));
    assert.equal(await page.locator('.preview').evaluate(el => el === document.activeElement), true);
    assert.equal(await page.locator('.controls [data-shipsite-example]').count(), 0);
    await page.getByRole('button', { name: 'Return to my draft' }).click();
    assert.equal(await wall.inputValue(), '100');
    console.log(`${route} ${width}px: sample result visible (${Math.round(proof.top)}–${Math.round(proof.bottom)}px), correct measurements, draft restored`);
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
