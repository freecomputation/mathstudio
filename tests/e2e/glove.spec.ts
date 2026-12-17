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
  await check();
  await close.click();
  await expect(page.locator('body > #studio-glove')).toBeVisible();
  await check();
});
