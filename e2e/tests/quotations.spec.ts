import { expect, test } from '@playwright/test';
import { NUSRAT, openDeal, quote, signIn, signOut, TANVIR } from './support';

test.describe('Story P4: the quotation screens', () => {
  test('salesperson creates and sends a quotation', async ({ page }) => {
    await signIn(page, TANVIR);
    await openDeal(page, 'Sofa for the new flat');
    await quote(page, [
      ['Three-seat sofa', 1],
      ['Cushion', 2],
    ]);
    await expect(page.getByText('৳ 63,000.00').last()).toBeVisible();
    await page.getByRole('button', { name: 'Send to customer' }).click();
    await expect(page.getByText('Valid until 30 Dec 2026')).toBeVisible();
    await page.getByRole('link', { name: 'Back to the deal' }).click();
    const version = page.getByTestId('version-1');
    await expect(version.getByText('Sent')).toBeVisible();
    await expect(page.getByText('Proposal').first()).toBeVisible();
  });

  test('large quotation waits for director approval', async ({ page }) => {
    await signIn(page, TANVIR);
    await openDeal(page, 'Master bedroom');
    await quote(page, [
      ['King-size bed', 1],
      ['Three-door wardrobe', 1],
    ]);
    await expect(page.getByText('৳ 1,43,000.00')).toBeVisible();
    await page.getByRole('button', { name: 'Send to customer' }).click();
    await expect(page.getByRole('alert')).toContainText("needs the director's approval");
    await page.getByRole('button', { name: 'Submit for approval' }).click();
    await expect(page.getByText('Waiting for approval')).toBeVisible();
    const url = page.url();
    await signOut(page);

    await signIn(page, NUSRAT);
    await page.getByRole('link', { name: 'Approvals' }).click();
    await page.getByRole('button', { name: 'Approve Master bedroom' }).click();
    await expect(page.getByRole('button', { name: 'Approve Master bedroom' })).toHaveCount(0);
    await signOut(page);

    await signIn(page, TANVIR);
    await page.goto(url);
    await expect(page.getByText('Approved')).toBeVisible();
    await page.getByRole('button', { name: 'Send to customer' }).click();
    await expect(page.getByRole('heading', { name: /Sent/ })).toBeVisible();
  });

  test('accepting a quotation shows the deal as won', async ({ page }) => {
    await signIn(page, TANVIR);
    await openDeal(page, 'Dining room');
    await quote(page, [['Dining table, six seats', 1]]);
    await page.getByRole('button', { name: 'Send to customer' }).click();
    await page.getByRole('button', { name: 'Make a new version' }).click();
    await expect(page.getByRole('heading', { name: /Quotation version 2/ })).toBeVisible();
    await page.getByRole('button', { name: 'Add line' }).click();
    await page.getByLabel('Product for line 2').selectOption({ label: 'Dining chair' });
    await page.getByLabel('Quantity for line 2').fill('6');
    await page.getByRole('button', { name: 'Save lines' }).click();
    await expect(page.getByText('৳ 94,000.00')).toBeVisible();
    await page.getByRole('button', { name: 'Send to customer' }).click();
    await page.getByRole('button', { name: 'Record acceptance' }).click();
    await expect(page.getByRole('heading', { name: /Accepted/ })).toBeVisible();
    await page.getByRole('link', { name: 'Back to the deal' }).click();
    await expect(page.getByText('Won', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('৳ 94,000.00').first()).toBeVisible();
    await expect(page.getByTestId('version-1').getByText('Cancelled')).toBeVisible();
    await expect(page.getByTestId('version-2').getByText('Accepted')).toBeVisible();
  });

  test("director sees this month's numbers", async ({ page }) => {
    await signIn(page, NUSRAT);
    await page.getByRole('link', { name: 'Monthly numbers' }).click();
    const numbers = page.getByLabel('Numbers for 2026-12');
    await expect(numbers).toBeVisible();
    await expect(numbers.getByText(/^৳ \d{1,2}(,\d\d)*,\d{3}\.\d\d$/)).toBeVisible();
    await expect(numbers.getByText(/^\d+ of \d+ sent$/)).toBeVisible();
  });

  test('every action is reachable by keyboard with a label', async ({ page }) => {
    await page.goto('/deals');
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Email')).toBeFocused();
    await page.keyboard.type(TANVIR);
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Password')).toBeFocused();
    await page.keyboard.type('demo-password-1');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
    for (const control of await page.locator('button, a[href], input, select').all()) {
      const name = await control.evaluate(
        (el) => el.getAttribute('aria-label') ?? el.closest('label')?.textContent ?? el.textContent ?? '',
      );
      expect(name.trim().length).toBeGreaterThan(0);
    }
    await page.keyboard.press('Tab');
    const focused = page.locator(':focus');
    await expect(focused).toBeVisible();
    const outline = await focused.evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).not.toBe('none');
  });
});
