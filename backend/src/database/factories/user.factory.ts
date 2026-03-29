import { createClient } from "@supabase/supabase-js";
import { UserRole } from "../../features/users/users.model";

const supabaseUrl = process.env.SUPABASE_URL!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

const adminClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

export interface UserSeedData {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  phone?: string;
}

const DEFAULT_USERS: UserSeedData[] = [
  {
    email: "admin@almacen.com",
    password: "Admin123!",
    full_name: "Administrador Principal",
    role: "admin",
    phone: "600000001",
  },
  {
    email: "supervisor@almacen.com",
    password: "Super123!",
    full_name: "Carlos Garcia",
    role: "supervisor",
    phone: "600000002",
  },
  {
    email: "almacenero1@almacen.com",
    password: "Almacen123!",
    full_name: "Ana Martinez",
    role: "almacenero",
    phone: "600000003",
  },
  {
    email: "almacenero2@almacen.com",
    password: "Almacen123!",
    full_name: "Pedro Lopez",
    role: "almacenero",
    phone: "600000004",
  },
];

export class UserFactory {
  static async createUser(data: UserSeedData) {
    const { data: authData, error: authError } =
      await adminClient.auth.admin.createUser({
        email: data.email,
        password: data.password,
        email_confirm: true,
        user_metadata: { full_name: data.full_name },
      });

    if (authError) {
      return { user: null, error: authError.message };
    }

    const { error: profileError } = await adminClient
      .from("profiles")
      .update({ role: data.role, phone: data.phone ?? null })
      .eq("id", authData.user.id);

    if (profileError) {
      return { user: authData.user, error: `Perfil: ${profileError.message}` };
    }

    return { user: authData.user, error: null };
  }

  static async seedAll(users: UserSeedData[] = DEFAULT_USERS) {
    const results = [];

    for (const user of users) {
      const result = await UserFactory.createUser(user);
      results.push({ email: user.email, ...result });
    }

    return results;
  }

  static async deleteAll() {
    const { data } = await adminClient.auth.admin.listUsers();

    if (!data?.users) return;

    for (const user of data.users) {
      await adminClient.auth.admin.deleteUser(user.id);
    }
  }

  static getDefaultUsers() {
    return DEFAULT_USERS;
  }
}
