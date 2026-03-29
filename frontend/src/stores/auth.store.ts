import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import type { User, Session } from "@supabase/supabase-js";

interface Profile {
  id: string;
  full_name: string;
  role: "admin" | "almacenero" | "supervisor";
  phone: string | null;
  avatar_url: string | null;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;

  login: (email: string, password: string) => Promise<boolean>;
  register: (email: string, password: string, fullName: string) => Promise<boolean>;
  logout: () => Promise<void>;
  fetchProfile: () => Promise<void>;
  initialize: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  session: null,
  profile: null,
  loading: true,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });

    console.log("[AUTH] Intentando login con:", email);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    console.log("[AUTH] Respuesta:", { user: data?.user?.id, error: error?.message });

    if (error) {
      set({ loading: false, error: error.message });
      return false;
    }

    set({ user: data.user, session: data.session, loading: false });
    console.log("[AUTH] Login exitoso, obteniendo perfil...");
    await get().fetchProfile();
    console.log("[AUTH] Perfil:", get().profile);
    return true;
  },

  register: async (email, password, fullName) => {
    set({ loading: true, error: null });

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });

    if (error) {
      set({ loading: false, error: error.message });
      return false;
    }

    set({ user: data.user, session: data.session, loading: false });
    if (data.session) {
      await get().fetchProfile();
    }
    return true;
  },

  logout: async () => {
    await supabase.auth.signOut();
    set({ user: null, session: null, profile: null, error: null });
  },

  fetchProfile: async () => {
    const { user } = get();
    if (!user) return;

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (data) {
      set({ profile: data as Profile });
    }
  },

  initialize: async () => {
    const { data: { session } } = await supabase.auth.getSession();

    if (session) {
      set({ user: session.user, session, loading: false });
      await get().fetchProfile();
    } else {
      set({ loading: false });
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      set({
        user: session?.user ?? null,
        session,
      });
    });
  },

  clearError: () => set({ error: null }),
}));
