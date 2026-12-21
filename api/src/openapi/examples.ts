/** Example bodies shared by the API documentation. All names and numbers are invented. */

const ID = (n: number) => `01938f2e-0000-7000-8000-${String(n).padStart(12, '0')}`;
const AT = '2026-12-01T05:00:00.000Z';

export const EXAMPLE_IDS = {
  director: ID(1),
  salesperson: ID(2),
  customer: ID(11),
  sofa: ID(21),
  cushion: ID(22),
  deal: ID(31),
  quotation: ID(41),
  quotationV2: ID(42),
};

export function pageExample<T>(item: T) {
  return { data: [item], meta: { page: 1, per_page: 20, total: 1, total_pages: 1 } };
}

export const CUSTOMER_EXAMPLE = {
  id: EXAMPLE_IDS.customer,
  name: 'Mr Hasan',
  name_bn: 'মোঃ হাসান',
  phone: '+8801711000000',
  email: 'hasan@example.com',
  created_at: AT,
  updated_at: AT,
};

export const PRODUCT_EXAMPLE = {
  id: EXAMPLE_IDS.sofa,
  sku: 'SOF-001',
  name: 'Three-seat sofa',
  name_bn: 'তিন আসনের সোফা',
  unit_price: '60000.00',
  currency: 'BDT',
  is_active: true,
  created_at: AT,
  updated_at: AT,
};

export const DEAL_EXAMPLE = {
  id: EXAMPLE_IDS.deal,
  title: 'Sofa set for new flat',
  customer: { id: EXAMPLE_IDS.customer, name: 'Mr Hasan', name_bn: 'মোঃ হাসান' },
  salesperson: { id: EXAMPLE_IDS.salesperson, full_name: 'Tanvir Ahmed' },
  expected_amount: '80000.00',
  currency: 'BDT',
  stage: 'proposal',
  lost_reason: null,
  lost_at: null,
  won_quotation_id: null,
  won_amount: null,
  won_at: null,
  created_at: AT,
  updated_at: AT,
};

export const QUOTATION_EXAMPLE = {
  id: EXAMPLE_IDS.quotation,
  deal_id: EXAMPLE_IDS.deal,
  version: 1,
  status: 'sent',
  total: '63000.00',
  currency: 'BDT',
  needs_approval: false,
  approved_by: null,
  approved_at: null,
  return_note: null,
  sent_at: AT,
  valid_until: '2026-12-16',
  accepted_at: null,
  rejected_at: null,
  rejection_reason: null,
  cancelled_at: null,
  revised_from_id: null,
  lines: [
    {
      position: 1,
      product_id: EXAMPLE_IDS.sofa,
      product_name: 'Three-seat sofa',
      unit_price: '60000.00',
      quantity: 1,
      line_total: '60000.00',
    },
    {
      position: 2,
      product_id: EXAMPLE_IDS.cushion,
      product_name: 'Cushion',
      unit_price: '1500.00',
      quantity: 2,
      line_total: '3000.00',
    },
  ],
  created_at: AT,
  updated_at: AT,
};

export const HISTORY_EXAMPLE = {
  id: ID(51),
  entity_type: 'quotation',
  entity_id: EXAMPLE_IDS.quotation,
  action: 'sent',
  before: { status: 'draft' },
  after: { status: 'sent', valid_until: '2026-12-16' },
  actor: { id: EXAMPLE_IDS.salesperson, full_name: 'Tanvir Ahmed' },
  occurred_at: AT,
};

export const MONTHLY_EXAMPLE = {
  month: '2026-12',
  deals_won: 7,
  won_total: '420000.00',
  currency: 'BDT',
  quotations_sent: 18,
  quotations_accepted: 7,
};
