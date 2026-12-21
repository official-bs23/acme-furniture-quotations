export const ROLES = ['salesperson', 'sales_director'] as const;
export type Role = (typeof ROLES)[number];

/** Who is calling, taken from the verified access token only. */
export interface CallerContext {
  userId: string;
  role: Role;
}

export const isDirector = (caller: CallerContext): boolean => caller.role === 'sales_director';
