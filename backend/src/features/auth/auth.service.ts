import { supabase } from "../../config/supabase";
import { RegisterDto, LoginDto } from "./auth.model";

export class AuthService {
  static async register(dto: RegisterDto) {
    return supabase.auth.signUp({
      email: dto.email,
      password: dto.password,
      options: {
        data: { full_name: dto.full_name },
      },
    });
  }

  static async login(dto: LoginDto) {
    return supabase.auth.signInWithPassword({
      email: dto.email,
      password: dto.password,
    });
  }

  static async logout() {
    return supabase.auth.signOut();
  }

  static async getUser(token: string) {
    return supabase.auth.getUser(token);
  }
}
