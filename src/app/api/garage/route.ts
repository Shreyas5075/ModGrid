import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  GARAGE_COOKIE_NAME,
  encodeGarageCookie,
  getGarageFromCookies,
} from "@/lib/fitment/garage-cookie";
import { getVehicleSummary } from "@/lib/fitment/store";
import type { GarageVehicle } from "@/lib/fitment/types";

const addVehicleSchema = z.object({
  generation_id: z.string().min(1),
  variant_id: z.string().nullable().optional().default(null),
  year: z.number().int().min(1995).max(2035),
  nickname: z.string().trim().max(40).optional().default(""),
});

const patchActiveSchema = z.object({
  vehicle_id: z.string().min(1),
});

export async function GET() {
  const garage = await getGarageFromCookies();
  return NextResponse.json(garage);
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = addVehicleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid vehicle details" }, { status: 400 });
  }

  const summary = getVehicleSummary(parsed.data.generation_id, parsed.data.variant_id);
  if (!summary) {
    return NextResponse.json({ error: "Vehicle generation not found" }, { status: 404 });
  }

  const { vehicles } = await getGarageFromCookies();
  const newCar: GarageVehicle = {
    id: crypto.randomUUID(),
    generation_id: summary.opt.generation_id,
    variant_id: summary.variant?.id ?? null,
    year: parsed.data.year,
    nickname: parsed.data.nickname,
    is_primary: true,
    make_name: summary.opt.make_name,
    model_name: summary.opt.model_name,
    generation_label: summary.opt.generation_label,
    variant_name: summary.variant?.trim_name ?? null,
  };

  const next = [newCar, ...vehicles.map((v) => ({ ...v, is_primary: false }))].slice(0, 5);
  const res = NextResponse.json({ vehicles: next, active: newCar });
  res.cookies.set(GARAGE_COOKIE_NAME, encodeGarageCookie(next), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  return res;
}

export async function PATCH(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = patchActiveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid vehicle id" }, { status: 400 });
  }
  const { vehicles } = await getGarageFromCookies();
  const next = vehicles.map((v) => ({ ...v, is_primary: v.id === parsed.data.vehicle_id }));
  const active = next.find((v) => v.is_primary) ?? next[0] ?? null;
  const res = NextResponse.json({ vehicles: next, active });
  res.cookies.set(GARAGE_COOKIE_NAME, encodeGarageCookie(next), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
  return res;
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  const { vehicles } = await getGarageFromCookies();
  const filtered = id ? vehicles.filter((v) => v.id !== id) : [];
  const next = filtered.map((v, idx) => ({ ...v, is_primary: idx === 0 }));
  const res = NextResponse.json({ vehicles: next, active: next[0] ?? null });
  res.cookies.set(GARAGE_COOKIE_NAME, encodeGarageCookie(next), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.VERCEL_ENV === "production",
    path: "/",
    maxAge: id ? 60 * 60 * 24 * 180 : 0,
  });
  return res;
}
