import { Deal, Product, Quotation } from '../types';

export const DEAL: Deal = {
  id: 'd1',
  title: 'Sofa set for new flat',
  customer: { id: 'c1', name: 'Mr Hasan', name_bn: 'মোঃ হাসান' },
  salesperson: { id: 'u-sales', full_name: 'Tanvir Ahmed' },
  expected_amount: '80000.00',
  stage: 'proposal',
  lost_reason: null,
  won_amount: null,
};

export const SOFA: Product = {
  id: 'p1',
  sku: 'SOF-001',
  name: 'Three-seat sofa',
  name_bn: 'তিন আসনের সোফা',
  unit_price: '60000.00',
  is_active: true,
};

export const QUOTATION: Quotation = {
  id: 'q1',
  deal_id: 'd1',
  version: 1,
  status: 'draft',
  total: '60000.00',
  needs_approval: false,
  return_note: null,
  valid_until: null,
  rejection_reason: null,
  lines: [
    {
      position: 1,
      product_id: 'p1',
      product_name: 'Three-seat sofa',
      unit_price: '60000.00',
      quantity: 1,
      line_total: '60000.00',
    },
  ],
};
