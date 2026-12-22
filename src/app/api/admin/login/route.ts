import { NextResponse } from "next/server";
import { getDemoAdminCredentials } from "@/lib/auth/admin";
import { isLocalDemoStoreActive, isSupabaseConfigured } from "@/lib/env";
import { getClientIp, getRateLimiter } from "@/lib/security/rate-limiter";
import {
  ADMIN_SESSION_COOKIE,
  constantTimeEqual,
  createDemoAdminSession,
} from "@/lib/security/tokens";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { adminLoginSchema } from "@/lib/validation/schemas";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = await getRateLimiter().check(`admin-login:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many login attempts. Wait 15 minutes." }, { status: 429 });
  }

  const body = await request.json().catch(() => null);
  const parsed = adminLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter valid email and password." }, { status: 400 });
  }

  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });
    if (error || !data.user) {
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();
    if (profile?.role !== "admin") {
      await supabase.auth.signOut();
      return NextResponse.json({ error: "Admin role required." }, { status: 403 });
    }
    return NextResponse.json({ ok: true, mode: "supabase" });
  }

  if (isLocalDemoStoreActive()) {
    const expected = getDemoAdminCredentials();
    const emailMatch = constantTimeEqual(
      parsed.data.email.toLowerCase(),
      expected.email.toLowerCase(),
    );
    const passMatch = constantTimeEqual(parsed.data.password, expected.password);
    if (!emailMatch || !passMatch) {
      return NextResponse.json({ error: "Invalid demo admin credentials." }, { status: 401 });
    }
    const token = createDemoAdminSession(expected.email);
    const res = NextResponse.json({ ok: true, mode: "demo" });
    res.cookies.set(ADMIN_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.VERCEL_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return res;
  }

  return NextResponse.json({ error: "Auth backend not configured." }, { status: 503 });
}
