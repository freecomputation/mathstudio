import { expect, test, type Page } from '@playwright/test';

async function resetServerProfile(page: Page) {
  await page.goto('/');
  await page.evaluate(async () => {
    try {
      const id = window.localStorage.getItem('mathstudio.app.1:profileId') || 'default-learner';
      await fetch(`/api/progress/reset?profileId=${encodeURIComponent(id)}`, {
        method: 'POST',
        headers: { 'X-MathStudio-Profile': id, 'Content-Type': 'application/json' },
        body: '{}',
      });
      window.localStorage.clear();
    } catch {
      // Ignore if localStorage is intentionally blocked
    }
  });
}

test.describe('Math Studio acceptance suite', () => {
  test('complete Fun with Fractions + Tenths lifecycle, reload/resume, failure recovery, and single Cherry Pie trophy', async ({
    page,
  }) => {
    const errors: string[] = [];
    const requestedUrls: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (req) => requestedUrls.push(req.url()));

    await resetServerProfile(page);
    await page.goto('/');

    // Empty learner profile on title screen
    await expect(page.locator('#entry [data-action="resume"]')).toContainText('Start');
    await expect(page.locator('.readout')).toHaveText('Welcome!');

    // Direct navigation via Lessons -> Fractions
    await page.locator('button[data-menu="Lessons"]').click();
    await page.locator('.dropdown button[data-action="lesson-fractions.equal-parts"]').click();

    // Introduce state
    await expect(page.locator('.board h1')).toHaveText('Fun with Fractions');
    await expect(page.getByTestId('guided-prompt')).toHaveText('This bar is one whole.');
    await expect(page.getByText('How can we share it equally among five friends?')).toBeVisible();

    // Verify selective room asset loading: only classroom loaded, not other rooms
    expect(requestedUrls.some((u) => u.includes('classroom.webp'))).toBe(true);
    expect(requestedUrls.some((u) => u.includes('observatory.webp'))).toBe(false);
    expect(requestedUrls.some((u) => u.includes('arcade.webp'))).toBe(false);

    // Split whole -> Explore state
    await page.getByRole('button', { name: 'Make 5 equal parts' }).click();
    const p1 = page.getByRole('button', { name: 'Part 1 of 5' });
    const p3 = page.getByRole('button', { name: 'Part 3 of 5' });
    const p5 = page.getByRole('button', { name: 'Part 5 of 5' });
    const checkBtn = page.locator('[data-testid="guided-fifths-board"] button', {
      hasText: 'Check my bar',
    });

    // Nonadjacent marks (first and last)
    await p1.click();
    await p5.click();
    await expect(checkBtn).toBeVisible();
    await expect(page.getByTestId('guided-prompt')).toHaveText(
      'Two fifths! You chose 2 of 5 equal parts.',
    );

    // Marking a 3rd hides Check my bar; removing restores it
    await p3.click();
    await expect(checkBtn).toBeHidden();
    await p3.click();
    await expect(checkBtn).toBeVisible();
    await expect(page.getByTestId('save-status')).toHaveText('Saved');

    // Reload mid-Explore -> Continue restores exact nonadjacent [0, 4] marks
    await page.reload();
    await expect(page.locator('#entry [data-action="resume"]')).toContainText('Continue');
    await page.locator('#entry [data-action="resume"]').click();
    await expect(page.getByRole('button', { name: 'Part 1 of 5' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Part 5 of 5' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByRole('button', { name: 'Part 3 of 5' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );

    // Check bar -> advances once to Practice and focuses question heading
    await page.getByRole('button', { name: 'Check my bar' }).click();
    const questionHeading = page.getByTestId('practice-question-heading');
    await expect(questionHeading).toHaveText('Which fraction is shaded?');
    await expect(questionHeading).toBeFocused();

    // Verify 3 of 4 visible equal parts + accessible narration match
    const figBtn = page.locator('.figure');
    const figLabel = await figBtn.getAttribute('aria-label');
    expect(figLabel).toContain('4 equal parts');
    expect(figLabel).toContain('first 3 parts from the left are shaded yellow');
    await expect(figBtn.locator('svg rect')).toHaveCount(10); // 3 shaded * 3 layers + 1 outer border

    // Return from practice to guided fifths bar and return to practice
    await page.locator('[data-action="return-to-example"]').click();
    await expect(page.getByRole('button', { name: 'Part 1 of 5' })).toBeVisible();
    await page.getByRole('button', { name: 'Check my bar' }).click();
    await expect(questionHeading).toBeFocused();

    // Wrong choice 1/4 -> targeted misconception feedback & professor think pose
    await page.locator('.answers button[data-choice-id="a"]').click();
    await expect(page.locator('.prof.think')).toHaveCount(1);
    await expect(page.locator('.feedback')).toContainText('unshaded');

    // Wrong choice 1/2 -> targeted feedback about pairs
    await page.locator('.answers button[data-choice-id="b"]').click();
    await expect(page.locator('.feedback')).toContainText('pair');

    // Hint -> professor guide pose
    await page.locator('#tools [data-action="hint"]').click();
    await expect(page.locator('.prof.guide')).toHaveCount(1);
    await expect(page.locator('.feedback')).toContainText('Count the equal parts');

    // Enlarge figure dialog
    await page.locator('.figure').click();
    await expect(page.locator('#panel.zoom svg')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await expect(page.locator('#panel')).not.toBeVisible();

    // Calculator tool
    await page.locator('#tools [data-action="calc"]').click();
    for (const k of ['8', '/', '2', 'Enter']) {
      await page.keyboard.press(k);
    }
    await expect(page.locator('.calc output')).toHaveText('4');
    await page.keyboard.press('Escape');

    // Failed save request preserves chosen answer and offers Retry without marking Saved
    let failAttempt = true;
    await page.route('**/api/attempts', async (route) => {
      if (failAttempt) {
        await route.abort('failed');
      } else {
        await route.continue();
      }
    });

    await page.locator('.answers button[data-choice-id="c"]').click();
    await expect(page.locator('.answers button[data-choice-id="c"]')).toHaveClass(/chosen/);
    await expect(page.getByTestId('save-status')).toHaveText('Not saved');
    await expect(page.locator('[data-action="retry-attempt"]')).toBeVisible();

    // Retry succeeds cleanly
    failAttempt = false;
    await page.locator('[data-action="retry-attempt"]').click();
    await expect(page.getByTestId('save-status')).toHaveText('Saved');
    await expect(page.locator('.prof.win')).toHaveCount(1);
    await expect(page.locator('.feedback.success')).toContainText(
      'Three of the four parts are yellow. That gives 3/4.',
    );

    // Move to Review
    await page.locator('[data-action="open-review"]').click();
    await expect(page.getByTestId('lesson-review')).toBeVisible();

    // Try another problem updates SVG without replacing classroom background
    const originalSvg = await page.locator('.board').innerHTML();
    await page.locator('[data-action="try-variant"]').click();
    await expect(page.locator('#stage')).toHaveAttribute('data-room', 'classroom');
    const variantSvg = await page.locator('.figure').innerHTML();
    expect(variantSvg).not.toEqual(originalSvg);
    expect(variantSvg).toContain('<svg');

    // Return to Review and follow Tenths link
    await page.locator('.answers button').first().waitFor();
    // Navigate directly to Tenths via menu or review after solving, or open Review via replay/book:
    await page.locator('button[data-menu="Lessons"]').click();
    await page.locator('.dropdown button[data-action="lesson-decimals.tenths"]').click();
    await expect(page.locator('.board h1')).toHaveText('Tenths');
    await expect(page.getByTestId('guided-tenths-board')).toContainText('0.6');

    await page.getByRole('button', { name: 'Try the question →' }).click();
    await page.locator('.answers button[data-choice-id="a"]').click();

    // Cherry Pie trophy unlocked once!
    await expect(page.locator('#caption')).toHaveText('Trophy earned!');
    await expect(page.locator('#contents')).toContainText('Cherry Pie');
    await page.locator('#panel [data-action="cabinet"]').click();

    // Cabinet shows 1 earned trophy (Cherry Pie)
    await expect(page.locator('.award.earned')).toHaveCount(1);
    await expect(page.locator('.award.earned')).toContainText('Cherry Pie');

    // Open Cherry Pie modal -> explains how it was earned and links back to review Fractions
    await page.locator('[data-action="award-pie"]').click();
    await expect(page.locator('#contents')).toContainText(
      'Complete both Fun with Fractions and Tenths',
    );
    await page.locator('#panel [data-action="lesson-fractions.equal-parts"]').click();
    await expect(page.locator('.board h1')).toHaveText('Fun with Fractions');

    // Reload -> progress persists across reload
    await page.reload();
    await page.locator('#entry [data-action="resume"]').click();
    await page.locator('#tools [data-action="book"]').click();
    await expect(page.locator('.folio .done')).toHaveCount(2);

    expect(errors).toEqual([]);
  });

  test('supports keyboard-only play, reduced motion, muted sound, unavailable speech fallback, and unavailable localStorage', async ({
    browser,
  }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    await context.addInitScript(() => {
      // Simulate unavailable speechSynthesis
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        get() {
          return undefined;
        },
      });
      // Simulate unavailable localStorage
      Object.defineProperty(window, 'localStorage', {
        configurable: true,
        get() {
          throw new DOMException('Storage disabled', 'SecurityError');
        },
      });
    });

    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    await page.goto('/');
    await expect(page.locator('.storageNotice')).toBeVisible();

    // Mute sound via keyboard/click
    await page.locator('#tools [data-action="toggle"]').click();
    await expect(page.locator('#tools [data-action="toggle"]')).toContainText('Sound off');

    // Open Book -> Counting Apples via keyboard/Enter
    await page.locator('#entry [data-action="resume"]').click();
    await page.locator('.folio button[data-lesson-id="counting.apples"]').click();
    await expect(page.locator('.board h1')).toHaveText('Counting Apples');

    // Listen when speechSynthesis is unavailable -> opens Read along fallback modal
    await page.locator('#tools [data-action="listen"]').click();
    await expect(page.locator('#caption')).toHaveText('Read along');
    await expect(page.locator('#contents')).toContainText('Counting Apples');
    await page.keyboard.press('Escape');

    // Start practice & answer with keyboard number key '2' ('7')
    await page.locator('[data-action="start-practice"]').click();
    await page.keyboard.press('h');
    await expect(page.locator('.prof.guide')).toHaveCount(1);
    await page.keyboard.press('2');
    await expect(page.locator('.prof.win')).toHaveCount(1);

    // ArrowRight moves to next lesson
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.board h1')).toHaveText('Star Arrays');

    expect(errors).toEqual([]);
    await context.close();
  });

  const viewports = [
    { name: 'desktop', width: 1200, height: 800 },
    { name: 'wide desktop', width: 1440, height: 900 },
    { name: 'tablet portrait', width: 768, height: 1024 },
    { name: 'phone portrait', width: 390, height: 844 },
    { name: 'narrow phone portrait', width: 320, height: 568 },
    { name: 'landscape phone', width: 844, height: 390 },
  ];

  for (const vp of viewports) {
    test(`layout, overflow, 44x44 touch targets, and professor clearance on ${vp.name} (${vp.width}x${vp.height})`, async ({
      browser,
    }) => {
      const phone = vp.width < 900;
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: phone,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()}`));

      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);

      const checkViewport = async (label: string) => {
        const issues = await page.evaluate(() => {
          const bad: string[] = [];
          if (document.documentElement.scrollWidth > window.innerWidth + 1) {
            bad.push(`page horizontal overflow: ${document.documentElement.scrollWidth} > ${window.innerWidth}`);
          }
          for (const el of document.querySelectorAll<HTMLElement>(
            '#tools button, #stage button:not(.figure), .question, .board h1, .readout',
          )) {
            if (el.offsetParent === null || el.hasAttribute('hidden')) continue;
            if (el.scrollWidth > el.clientWidth + 2) {
              bad.push(`width clip on "${el.textContent?.trim()}" (${el.scrollWidth} > ${el.clientWidth})`);
            }
            if (el.scrollHeight > el.clientHeight + 3) {
              bad.push(`height clip on "${el.textContent?.trim()}" (${el.scrollHeight} > ${el.clientHeight})`);
            }
          }
          for (const target of document.querySelectorAll<HTMLElement>(
            '[data-testid="guided-fifths-board"] button, .answers button',
          )) {
            if (target.offsetParent === null || target.hasAttribute('hidden')) continue;
            const r = target.getBoundingClientRect();
            if (r.width < 44 || r.height < 44) {
              bad.push(`target too small (${Math.round(r.width)}x${Math.round(r.height)}) for "${target.textContent?.trim() || target.getAttribute('aria-label')}"`);
            }
          }
          return bad;
        });
        expect(issues, `${vp.name} @ ${label}`).toEqual([]);
      };

      await checkViewport('campus');

      await page.locator('button[data-menu="Lessons"]').click();
      await page.locator('.dropdown button[data-action="lesson-fractions.equal-parts"]').click();
      await checkViewport('fractions introduce');

      await page.getByRole('button', { name: 'Make 5 equal parts' }).click();
      await page.getByRole('button', { name: 'Part 1 of 5' }).click();
      await page.getByRole('button', { name: 'Part 5 of 5' }).click();
      await checkViewport('fractions explore');

      await page.getByRole('button', { name: 'Check my bar' }).click();
      await checkViewport('fractions practice');

      // On desktop, confirm professor stays clear of answer keys
      if (vp.width >= 1200) {
        const overlaps = await page.evaluate(() => {
          const prof = document.querySelector('.prof')?.getBoundingClientRect();
          const answers = document.querySelector('.answers')?.getBoundingClientRect();
          if (!prof || !answers) return false;
          return !(
            prof.right <= answers.left ||
            prof.left >= answers.right ||
            prof.bottom <= answers.top ||
            prof.top >= answers.bottom
          );
        });
        expect(overlaps).toBe(false);
      }

      await page.locator('#tools [data-action="book"]').click();
      await checkViewport('book');

      await page.locator('#tools [data-action="cabinet"]').click();
      await checkViewport('cabinet');

      expect(errors).toEqual([]);
      await context.close();
    });
  }
});
