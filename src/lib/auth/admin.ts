import { cookies } from "next/headers";
import { getServerEnv, isLocalDemoStoreActive, isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  ADMIN_SESSION_COOKIE,
  verifyDemoAdminSession,
} from "@/lib/security/tokens";

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  mode: "supabase" | "demo";
}

export async function getAuthenticatedAdmin(): Promise<AuthenticatedAdmin | null> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServerClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      if (profile?.role !== "admin") return null;
      return { id: user.id, email: user.email ?? "admin", mode: "supabase" };
    } catch {
      return null;
    }
  }

  if (isLocalDemoStoreActive()) {
    const cookieStore = await cookies();
    const raw = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    const session = verifyDemoAdminSession(raw);
    if (!session) return null;
    return { id: "admin-demo", email: session.email, mode: "demo" };
  }

  return null;
}

export function getDemoAdminCredentials(): { email: string; password: string } {
  const env = getServerEnv();
  return { email: env.DEMO_ADMIN_EMAIL, password: env.DEMO_ADMIN_PASSWORD };
}
