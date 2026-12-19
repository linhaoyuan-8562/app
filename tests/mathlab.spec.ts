import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { courses } from '../src/data';

async function contentFits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
}

const devices = [
  { title: '桌面 1280×800', viewport: { width: 1280, height: 800 }, touch: false },
  { title: 'Pad 竖屏 800×1280', viewport: { width: 800, height: 1280 }, touch: true },
  { title: 'Pad 横屏 1180×820', viewport: { width: 1180, height: 820 }, touch: true },
  { title: '手机 390×844', viewport: { width: 390, height: 844 }, touch: true },
];

for (const device of devices) {
  test(`${device.title} 的全部实验、布局和滑块`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: device.viewport, hasTouch: device.touch });
    const page = await context.newPage();
    const failures: string[] = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
    await page.goto('http://127.0.0.1:4173/');
    await expect(page.getByRole('heading', { name: '数学实验室' })).toBeVisible();
    await contentFits(page);

    for (const item of ['知识地图', '训练中心', '错题本', '设置与备份']) {
      await page.getByRole('navigation').getByRole('link', { name: item }).click();
      await expect(page.getByRole('heading', { level: 1, name: item })).toBeVisible();
      await contentFits(page);
    }

    await page.getByRole('searchbox').fill('二次');
    await expect(page.getByRole('list', { name: '搜索结果' }).getByRole('link', { name: '不等式' })).toBeVisible();
    await page.getByRole('searchbox').press('Escape');

    for (const course of courses) {
      await page.evaluate(id => { window.location.hash = `lesson/${id}`; }, course.id);
      await expect(page.getByRole('heading', { level: 1, name: course.title, exact: true })).toBeVisible();
      await contentFits(page);
      const canvas = page.locator('canvas');
      await expect(canvas).toBeVisible();
      await expect.poll(() => canvas.evaluate(node => {
        const ctx = node.getContext('2d');
        if (!ctx || node.width < 50 || node.height < 50) return 0;
        return ctx.getImageData(0, 0, node.width, node.height).data.filter((v, i) => i % 4 === 3 && v !== 0).length;
      })).toBeGreaterThan(100);
      const controls = await page.getByRole('slider').all();
      expect(controls.length).toBeGreaterThan(0);
      const first = controls[0];
      const value = await first.inputValue();
      if (device.touch) {
        const client = await context.newCDPSession(page);
        await first.scrollIntoViewIfNeeded();
        const bounds = await first.boundingBox();
        if (!bounds) throw new Error('滑块未绘制');
        const x = bounds.x + bounds.width / 2;
        const y = bounds.y + bounds.height / 2;
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
        await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bounds.x + bounds.width - 8, y }] });
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await client.detach();
      } else {
        await first.focus();
        await first.press('End');
      }
      await expect(first).not.toHaveValue(value);
      await page.getByRole('button', { name: '重置实验' }).click();
      await expect(first).toHaveValue(value);
      for (const slider of controls) await expect(slider).toBeEnabled();
    }
    expect(failures).toEqual([]);
    await context.close();
  });
}

test('搜索、收藏、进度、错题筛选、重做和持久化', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('基础运算');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.getByRole('heading', { name: '基础运算' })).toBeVisible();
  await page.getByRole('button', { name: '收藏课程' }).click();
  await page.getByRole('button', { name: '标记为学完' }).click();
  await page.getByRole('link', { name: '练习本单元' }).click();
  await page.getByLabel('难度').selectOption('基础');
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByRole('alert')).toContainText('选择');
  await page.getByRole('radio', { name: 'A. 全体实数' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('回答有误，已记入错题本')).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: '错题本' }).click();
  await page.getByLabel('单元').selectOption('trig');
  await expect(page.getByText('当前筛选下没有错题。')).toBeVisible();
  await page.getByLabel('单元').selectOption('algebra');
  await page.getByRole('link', { name: '重做' }).click();
  await page.getByRole('radio', { name: 'B. 除 2 外的全体实数' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('回答正确')).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: '错题本' }).click();
  await page.getByRole('button', { name: '标记掌握' }).click();
  await page.getByLabel('掌握状态').selectOption('mastered');
  await expect(page.getByRole('button', { name: '恢复待复习' })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: '学习概览' }).click();
  await page.reload();
  await expect(page.getByRole('link', { name: '继续学习 · 基础运算' })).toBeVisible();
  await expect(page.getByLabel('已完成单元')).toHaveAttribute('value', '1');
  await expect(page.getByRole('heading', { name: '收藏课程' }).locator('..').getByRole('link')).toContainText('基础运算');
  await page.goto('/#train/probability/probability-binomial');
  await page.getByLabel('数值答案').fill('1/2');
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('回答正确')).toBeVisible();
});

test('备份下载、非法文件、确认清空、恢复与显示设置', async ({ page }) => {
  await page.goto('/#lesson/sets');
  await page.getByRole('button', { name: '收藏课程' }).click();
  await page.getByRole('navigation').getByRole('link', { name: '设置与备份' }).click();
  const original = await page.locator('body').evaluate(body => getComputedStyle(body).color);
  await page.getByLabel('配色').selectOption('light');
  await page.getByLabel('玻璃效果').selectOption('high');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.locator('body').evaluate(body => getComputedStyle(body).color)).not.toBe(original);
  expect(await page.locator('.sidebar').evaluate(node => getComputedStyle(node).backdropFilter)).toBe('blur(14px)');
  const ready = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出备份' }).click();
  const download = await ready;
  const path = await download.path();
  const originalFile = await readFile(path);
  expect(JSON.parse(originalFile.toString()).favorites).toEqual(['sets']);

  await page.getByLabel('选择备份文件').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(page.getByRole('status').filter({ hasText: '备份格式或版本无效' })).toBeVisible();
  await page.getByRole('button', { name: '清空学习记录' }).click();
  await page.getByRole('button', { name: '取消', exact: true }).click();
  await page.getByRole('button', { name: '清空学习记录' }).click();
  await page.getByRole('button', { name: '确认清空' }).click();
  await expect(page.getByRole('status').filter({ hasText: '学习记录已清空' })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mathlab:learning')!).favorites)).toEqual([]);

  await page.getByLabel('选择备份文件').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: originalFile });
  await page.getByRole('button', { name: '确认恢复' }).click();
  await expect(page.getByRole('status').filter({ hasText: '备份已恢复' })).toBeVisible();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mathlab:learning')!).favorites)).toEqual(['sets']);
});

test('子路径 manifest、断网重载、重新联网与缓存升级', async ({ page, context, request }) => {
  await page.goto('/subpath/#lesson/conics');
  await expect(page.locator('html')).toHaveAttribute('data-offline-ready', 'true');
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  const manifest = await (await request.get('/subpath/manifest.webmanifest')).json();
  for (const size of [192, 512]) {
    const image = await page.evaluate(async size => {
      const img = new Image();
      img.src = `./icon-${size}.png`;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }, size);
    expect(image).toEqual([size, size]);
    expect(manifest.icons.some((icon: { sizes: string }) => icon.sizes === `${size}x${size}`)).toBe(true);
  }
  expect(manifest.start_url).toBe('./');
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: '解析几何' })).toBeVisible();
  await page.getByRole('slider', { name: '曲线编号' }).press('End');
  await expect(page.locator('#lab-result')).toContainText('抛物线');
  await page.getByRole('link', { name: '练习本单元' }).click();
  await page.getByRole('radio', { name: 'C. 双曲线' }).check();
  await page.getByRole('button', { name: '提交答案' }).click();
  await expect(page.getByText('回答正确')).toBeVisible();

  await context.setOffline(false);
  const update = await request.post('/upgrade-fixture');
  expect(update.ok()).toBe(true);
  await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update(); });
  await expect(page.locator('html')).toHaveAttribute('data-fixture-version', 'updated');
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter(key => key.startsWith('mathlab:/subpath/:')))).toEqual([expect.stringMatching(/-new$/)]);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-fixture-version', 'updated');
  await expect(page.getByRole('heading', { name: '训练中心' })).toBeVisible();
});
