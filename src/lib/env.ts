import { z } from "zod";

const serverEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
  NEXT_PUBLIC_RAZORPAY_KEY_ID: z.string().optional().default("rzp_test_placeholder"),
  NEXT_PUBLIC_WHATSAPP_NUMBER: z.string().optional().default("910000000000"),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  RAZORPAY_KEY_SECRET: z.string().optional().default(""),
  RAZORPAY_WEBHOOK_SECRET: z.string().optional().default(""),
  GARAGE_COOKIE_SECRET: z.string().optional().default("dev-only-garage-secret-change-in-prod-32b"),
  GUEST_ORDER_TOKEN_SECRET: z.string().optional().default("dev-only-order-secret-change-in-prod-32b"),
  CRON_SECRET: z.string().optional().default("dev-only-cron-secret"),
  ALLOW_LOCAL_DEMO_STORE: z.string().optional().default("true"),
  ALLOW_TEST_OTP_IN_DEV: z.string().optional().default("true"),
  DEMO_ADMIN_EMAIL: z.string().optional().default("admin@modgrid.in"),
  DEMO_ADMIN_PASSWORD: z.string().optional().default("modgrid-local-demo-pass"),
  FEATURE_AI_PREVIEW: z.string().optional().default("false"),
  UPSTASH_REDIS_REST_URL: z.string().optional().default(""),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional().default(""),
  VERCEL_ENV: z.string().optional().default(""),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function getServerEnv(): ServerEnv {
  return serverEnvSchema.parse(process.env);
}

export function isSupabaseConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL &&
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

export function isLocalDemoStoreActive(): boolean {
  const env = getServerEnv();
  if (isSupabaseConfigured()) return false;
  if (env.VERCEL_ENV === "production") {
    throw new Error(
      "Supabase environment variables are missing in production. Local demo store is forbidden in production.",
    );
  }
  return env.ALLOW_LOCAL_DEMO_STORE === "true";
}

export function isLiveRazorpayConfigured(): boolean {
  const env = getServerEnv();
  return Boolean(
    env.NEXT_PUBLIC_RAZORPAY_KEY_ID &&
      env.RAZORPAY_KEY_SECRET &&
      !env.NEXT_PUBLIC_RAZORPAY_KEY_ID.includes("placeholder") &&
      !env.NEXT_PUBLIC_RAZORPAY_KEY_ID.includes("mock"),
  );
}
