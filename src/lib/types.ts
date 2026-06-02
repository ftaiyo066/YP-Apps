export type Role = "admin" | "manager" | "staff" | "model";
export type UserStatus = "active" | "inactive";

export type AppUser = {
  id: string;
  name: string;
  role: Role;
  login_id: string;
  status: UserStatus;
  last_login_at: string | null;
};

export type Permission =
  | "manageUsers"
  | "manageModels"
  | "manageProducts"
  | "manageBenefits"
  | "manageEvents"
  | "manageInventory"
  | "editCustomers"
  | "enterSales"
  | "grantBenefits"
  | "viewReports"
  | "deleteRecords";
