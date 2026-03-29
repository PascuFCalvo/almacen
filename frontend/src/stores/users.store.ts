import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type UserRole = "admin" | "almacenero" | "supervisor";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface CreateUserData {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  phone?: string;
}

export interface UpdateUserData {
  full_name?: string;
  role?: UserRole;
  phone?: string;
  avatar_url?: string;
}

interface UsersState {
  users: UserProfile[];
  selectedUser: UserProfile | null;
  loading: boolean;
  error: string | null;

  fetchUsers: () => Promise<void>;
  fetchUser: (id: string) => Promise<void>;
  createUser: (data: CreateUserData) => Promise<boolean>;
  updateUser: (id: string, data: UpdateUserData) => Promise<boolean>;
  deleteUser: (id: string) => Promise<boolean>;
  clearError: () => void;
  clearSelectedUser: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${data.session?.access_token}`,
  };
}

export const useUsersStore = create<UsersState>((set) => ({
  users: [],
  selectedUser: null,
  loading: false,
  error: null,

  fetchUsers: async () => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/users`, { headers });

    if (!res.ok) {
      set({ loading: false, error: "Error al cargar usuarios" });
      return;
    }

    const data = await res.json();
    set({ users: data, loading: false });
  },

  fetchUser: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/users/${id}`, { headers });

    if (!res.ok) {
      set({ loading: false, error: "Usuario no encontrado" });
      return;
    }

    const data = await res.json();
    set({ selectedUser: data, loading: false });
  },

  createUser: async (data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();

    const res = await fetch(`${API_URL}/users`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        email: data.email,
        password: data.password,
        full_name: data.full_name,
        role: data.role,
        phone: data.phone || undefined,
      }),
    });

    if (!res.ok) {
      const err = await res.json();
      set({ loading: false, error: err.error || "Error al crear usuario" });
      return false;
    }

    set({ loading: false });
    return true;
  },

  updateUser: async (id, data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/users/${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      set({ loading: false, error: err.error || "Error al actualizar" });
      return false;
    }

    const updated = await res.json();
    set((state) => ({
      loading: false,
      selectedUser: updated,
      users: state.users.map((u) => (u.id === id ? updated : u)),
    }));
    return true;
  },

  deleteUser: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/users/${id}`, {
      method: "DELETE",
      headers,
    });

    if (!res.ok) {
      set({ loading: false, error: "Error al eliminar usuario" });
      return false;
    }

    set((state) => ({
      loading: false,
      users: state.users.filter((u) => u.id !== id),
    }));
    return true;
  },

  clearError: () => set({ error: null }),
  clearSelectedUser: () => set({ selectedUser: null }),
}));
