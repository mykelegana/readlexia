export const ROLES = ['user', 'evaluator', 'admin'] as const;
export type Role = (typeof ROLES)[number];

/** Roles that can only be granted by the create-staff CLI, never through the API. */
export const STAFF_ROLES = ['evaluator', 'admin'] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];

export function isStaffRole(value: string): value is StaffRole {
  return (STAFF_ROLES as readonly string[]).includes(value);
}
