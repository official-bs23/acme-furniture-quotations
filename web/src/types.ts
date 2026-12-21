export type Role = 'salesperson' | 'sales_director';
export type DealStage = 'new' | 'qualified' | 'proposal' | 'won' | 'lost';
export type QuotationStatus =
  'draft' | 'pending_approval' | 'approved' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'cancelled';

export interface Me {
  id: string;
  email: string;
  full_name: string;
  role: Role;
}

export interface Page<T> {
  data: T[];
  meta: { page: number; per_page: number; total: number; total_pages: number };
}

export interface Customer {
  id: string;
  name: string;
  name_bn: string | null;
  phone: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  name_bn: string | null;
  unit_price: string;
  is_active: boolean;
}

export interface Deal {
  id: string;
  title: string;
  customer: { id: string; name: string; name_bn: string | null };
  salesperson: { id: string; full_name: string };
  expected_amount: string;
  stage: DealStage;
  lost_reason: string | null;
  won_amount: string | null;
}

export interface QuotationLine {
  position: number;
  product_id: string;
  product_name: string;
  unit_price: string;
  quantity: number;
  line_total: string;
}

export interface Quotation {
  id: string;
  deal_id: string;
  version: number;
  status: QuotationStatus;
  total: string;
  needs_approval: boolean;
  return_note: string | null;
  valid_until: string | null;
  rejection_reason: string | null;
  lines: QuotationLine[];
}

export interface HistoryItem {
  id: string;
  entity_type: string;
  action: string;
  actor: { id: string; full_name: string } | null;
  occurred_at: string;
}

export interface ApprovalItem {
  quotation_id: string;
  version: number;
  total: string;
  deal: { id: string; title: string };
  customer_name: string;
  salesperson_name: string;
}

export interface Monthly {
  month: string;
  deals_won: number;
  won_total: string;
  quotations_sent: number;
  quotations_accepted: number;
}
