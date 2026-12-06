export type UserRole =
  | "owner"
  | "manager"
  | "staff"
  | "support"
  | "sales"
  | "sales_lead"
  | "marketing"
  | "warehouse_staff"
  | "inventory_manager"
  | "logistics_officer"
  | "accountant";

export interface User {
  id: string;
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  avatar?: string | null;
  role: UserRole;
  companyRoleId: string;
  status?: "active" | "inactive" | "invited";
  isActive: boolean;
  lastLogin?: string | null;
}

export type RoleRow = {
  name: string;
  description: string;
};
