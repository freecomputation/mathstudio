import { expect, test } from '@playwright/test';

test('one glove stays on the hotspot across menus, mouse presses and dialogs', async ({page}) => {
  await page.goto('/');
  const glove = page.locator('#studio-glove');
  const root = page.locator('html');
  const check = async () => {
    await expect(glove).toBeVisible();
    const hit = await glove.evaluate(hand => {
      const r = hand.getBoundingClientRect();
      const target = document.elementFromPoint(r.x + 5, r.y + 5);
      const visible = [...hand.querySelectorAll('img')].filter(img =>
        img.complete && img.naturalWidth && getComputedStyle(img).opacity === '1'
      );
      return {
        hiddenPointer: !!target && getComputedStyle(target).cursor === 'none',
        interactiveTarget: !!target && !hand.contains(target),
        frames: visible.length,
        pose: visible[0]?.dataset.pose === document.documentElement.dataset.glove,
      };
    });
    expect(hit).toEqual({hiddenPointer: true, interactiveTarget: true, frames: 1, pose: true});
  };
  for (const name of ['File','Lessons','Tools','Sound','Help']) {
    const tab = page.locator('#bar [data-menu="' + name + '"]');
    await tab.hover();
    await check();
    await page.mouse.down();
    await expect(root).toHaveAttribute('data-glove', 'down');
    await check();
    await page.mouse.up();
    await expect(tab).toHaveAttribute('aria-expanded', 'true');
    await check();
    await page.locator('.dropdown button img').first().hover();
    await check();
  }
  await page.locator('.dropdown [data-action="help"]').click();
  await expect(page.locator('dialog[open] #studio-glove')).toBeVisible();
  const close = page.locator('dialog [data-action="dismiss"]');
  await close.hover();
  await expect(page.locator('dialog[open]')).toHaveCSS('filter', 'none');
  await check();
  await close.click();
  await expect(page.locator('body > #studio-glove')).toBeVisible();
  await check();
});

test('the fingertip stays on dialog controls during hover, press and close', async ({page}) => {
  await page.goto('/');
  await page.locator('#entry [data-action="resume"]').waitFor();
  await page.evaluate(async () => { await document.fonts.ready; });
  const hand = page.locator('#studio-glove');
  const panel = page.locator('dialog[open]');
  const cases = [
    ['File', 'reset', '#contents [data-action="dismiss"]'],
    ['File', 'reset', '#contents [data-action="clear"]'],
    ['Tools', 'calc', '.titlebar button'],
    ['Tools', 'report', '.titlebar button'],
    ['Sound', 'mixer', '.titlebar button'],
    ['Help', 'about', '#contents button'],
  ];
  for (const [menu, action, selector] of cases) {
    await page.locator(`#bar [data-menu="${menu}"]`).click();
    await page.locator(`.dropdown [data-action="${action}"]`).click();
    const button = panel.locator(selector);
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    if (!box) throw new Error(`Missing ${action} control`);
    const x = Math.round(box.x + box.width / 2);
    const y = Math.round(box.y + box.height / 2);
    // Measure against the mouse itself. A clipped hand can still have a visible DOM box.
    const checkPosition = async () => {
      await expect(hand).toBeVisible();
      const tip = await hand.evaluate(el => {
        const rect = el.getBoundingClientRect();
        return [Math.round(rect.left + 5), Math.round(rect.top + 5)];
      });
      expect(tip, action).toEqual([x, y]);
    };
    await page.mouse.move(x, y);
    await expect(button).toHaveCSS('cursor', 'none');
    await checkPosition();
    await page.mouse.down();
    await checkPosition();
    await page.mouse.up();
    await expect(panel).toHaveCount(0);
    await expect(page.locator('body > #studio-glove')).toBeVisible();
    await checkPosition();
  }
});
