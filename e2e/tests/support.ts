import { expect, Page } from '@playwright/test';

export const PASSWORD = 'demo-password-1';
export const TANVIR = 'tanvir@acme-furniture.example';
export const NUSRAT = 'nusrat@acme-furniture.example';

export async function signIn(page: Page, email: string): Promise<void> {
  await page.goto('/deals');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
}

export async function signOut(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
}

/** Opens a deal for the seeded customer Mr Hasan and lands on its page. */
export async function openDeal(page: Page, title: string): Promise<void> {
  await page.getByRole('link', { name: 'Deals' }).click();
  await page.getByRole('combobox', { name: 'Customer', exact: true }).selectOption({ label: 'Mr Hasan' });
  await page.getByLabel('Deal title').fill(title);
  await page.getByLabel('Expected amount (৳)').fill('80000');
  await page.getByRole('button', { name: 'Open deal' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
}

/** Starts a quotation on the open deal page with the given products and quantities, and saves the lines. */
export async function quote(page: Page, lines: [string, number][]): Promise<void> {
  await page.getByRole('button', { name: 'New quotation' }).click();
  await expect(page.getByRole('heading', { name: /Quotation version/ })).toBeVisible();
  for (const [index, [product, quantity]] of lines.entries()) {
    await page.getByRole('button', { name: 'Add line' }).click();
    await page.getByLabel(`Product for line ${index + 1}`).selectOption({ label: product });
    await page.getByLabel(`Quantity for line ${index + 1}`).fill(String(quantity));
  }
  await page.getByRole('button', { name: 'Save lines' }).click();
}
