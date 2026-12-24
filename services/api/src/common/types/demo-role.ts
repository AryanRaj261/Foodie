export const DEMO_ROLES = ["CUSTOMER", "RESTAURANT_OWNER", "DELIVERY_PARTNER", "ADMIN"] as const;
export type DemoRole = (typeof DEMO_ROLES)[number];
export function isDemoRole(value: string): value is DemoRole { return (DEMO_ROLES as readonly string[]).includes(value); }
