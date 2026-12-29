export const ROLES = {
  admin: "Administrator",
  manager: "Sales manager",
  sales: "Sales consultant",
  editor: "Content editor",
  operations: "Operations",
} as const;
export type Role = keyof typeof ROLES;
export type Permission =
  | "dashboard:read" | "leads:read" | "leads:write" | "leads:all" | "quotes:read" | "quotes:write" | "margins:read"
  | "bookings:read" | "bookings:write" | "content:read" | "content:write" | "flags:write" | "settings:write" | "analytics:read" | "users:write" | "audit:read";

const GRANTS: Record<Role, Permission[] | "*"> = {
  admin: "*",
  manager: ["dashboard:read", "leads:read", "leads:write", "leads:all", "quotes:read", "quotes:write", "margins:read", "bookings:read", "bookings:write", "analytics:read", "content:read"],
  // Consultants see leads assigned to them or not yet assigned, and never see supplier costs saved by others.
  sales: ["leads:read", "leads:write", "quotes:read", "quotes:write", "bookings:read"],
  editor: ["content:read", "content:write", "analytics:read"],
  operations: ["leads:read", "leads:all", "bookings:read", "bookings:write", "quotes:read"],
};
export const can = (role: string, p: Permission) => {
  const g = GRANTS[role as Role];
  return g === "*" || !!g?.includes(p);
};
