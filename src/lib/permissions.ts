/** Admin role -> permission catalogue. Enforced server-side on every admin API. */
export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard.view',
  CUSTOMERS_VIEW: 'customers.view',
  CUSTOMERS_MANAGE: 'customers.manage',
  QRS_VIEW: 'qrs.view',
  QRS_OPERATE: 'qrs.operate',
  PRODUCTS_VIEW: 'products.view',
  PRODUCTS_MANAGE: 'products.manage',
  ORDERS_VIEW: 'orders.view',
  ORDERS_MANAGE: 'orders.manage',
  PAYMENTS_VIEW: 'payments.view',
  PAYMENTS_MANAGE: 'payments.manage',
  REFUNDS_PROCESS: 'refunds.process',
  SUPPORT_VIEW: 'support.view',
  SUPPORT_MANAGE: 'support.manage',
  SECURITY_VIEW: 'security.view',
  AUDIT_VIEW: 'audit.view',
  STAFF_VIEW: 'staff.view',
  STAFF_MANAGE: 'staff.manage',
  SETTINGS_VIEW: 'settings.view',
  SETTINGS_MANAGE: 'settings.manage',
  ANALYTICS_VIEW: 'analytics.view',
  ABUSE_MANAGE: 'abuse.manage',
} as const

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS]

const ALL = Object.values(PERMISSIONS)

export const ROLE_PERMISSIONS: Record<string, Permission[]> = {
  SUPER_ADMIN: ALL,
  ORDER_MANAGER: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.CUSTOMERS_VIEW,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.ORDERS_MANAGE,
    PERMISSIONS.PAYMENTS_VIEW,
    PERMISSIONS.QRS_VIEW,
  ],
  CUSTOMER_SUPPORT: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.CUSTOMERS_VIEW,
    PERMISSIONS.SUPPORT_VIEW,
    PERMISSIONS.SUPPORT_MANAGE,
    PERMISSIONS.QRS_VIEW,
  ],
  PRODUCT_MANAGER: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.PRODUCTS_VIEW,
    PERMISSIONS.PRODUCTS_MANAGE,
    PERMISSIONS.ORDERS_VIEW,
  ],
  FINANCE_MANAGER: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.PAYMENTS_VIEW,
    PERMISSIONS.PAYMENTS_MANAGE,
    PERMISSIONS.REFUNDS_PROCESS,
    PERMISSIONS.ORDERS_VIEW,
  ],
  OPERATIONS_MANAGER: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.ORDERS_VIEW,
    PERMISSIONS.ORDERS_MANAGE,
    PERMISSIONS.QRS_VIEW,
    PERMISSIONS.QRS_OPERATE,
    PERMISSIONS.PRODUCTS_VIEW,
  ],
  SECURITY_REVIEWER: [
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.SECURITY_VIEW,
    PERMISSIONS.AUDIT_VIEW,
    PERMISSIONS.ABUSE_MANAGE,
    PERMISSIONS.QRS_VIEW,
    PERMISSIONS.CUSTOMERS_VIEW,
  ],
}

export function permissionsForRole(role: string, customPerms?: string | null): Permission[] {
  if (role === 'SUPER_ADMIN') return ALL
  if (ROLE_PERMISSIONS[role]) return ROLE_PERMISSIONS[role]
  try {
    const parsed = customPerms ? (JSON.parse(customPerms) as Permission[]) : []
    return parsed.filter((p) => ALL.includes(p))
  } catch {
    return []
  }
}

export function hasPermission(admin: { role: string; customPerms?: string | null }, needed: Permission | Permission[]): boolean {
  const perms = permissionsForRole(admin.role, admin.customPerms)
  const list = Array.isArray(needed) ? needed : [needed]
  return list.some((p) => perms.includes(p))
}

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ORDER_MANAGER: 'Order Manager',
  CUSTOMER_SUPPORT: 'Customer Support',
  PRODUCT_MANAGER: 'Product Manager',
  FINANCE_MANAGER: 'Finance Manager',
  OPERATIONS_MANAGER: 'Operations Manager',
  SECURITY_REVIEWER: 'Security Reviewer',
}
