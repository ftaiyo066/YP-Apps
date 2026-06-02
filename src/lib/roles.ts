import type { Permission, Role } from "@/lib/types";

const permissions: Record<Role, Permission[]> = {
  admin: [
    "manageUsers",
    "manageModels",
    "manageProducts",
    "manageBenefits",
    "manageEvents",
    "manageInventory",
    "editCustomers",
    "enterSales",
    "grantBenefits",
    "viewReports",
    "deleteRecords",
  ],
  manager: [
    "manageModels",
    "manageProducts",
    "manageBenefits",
    "manageEvents",
    "manageInventory",
    "editCustomers",
    "enterSales",
    "grantBenefits",
    "viewReports",
  ],
  staff: ["editCustomers", "enterSales", "grantBenefits", "viewReports"],
  model: ["editCustomers", "enterSales", "grantBenefits", "viewReports"],
};

export function can(role: Role | undefined, permission: Permission) {
  return role ? permissions[role].includes(permission) : false;
}

export function canOverrideInventory(role: Role | undefined) {
  return role === "admin" || role === "manager";
}
