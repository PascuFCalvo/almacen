export type UserRole = "admin" | "almacenero" | "supervisor";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateProfileDto {
  full_name: string;
  role?: UserRole;
  phone?: string;
  avatar_url?: string;
}

export interface UpdateProfileDto {
  full_name?: string;
  role?: UserRole;
  phone?: string;
  avatar_url?: string;
}
