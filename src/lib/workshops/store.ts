import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { splitInclusiveGst } from "@/lib/pricing/gst";

export type BookingStatus =
  | "pending"
  | "assigned"
  | "accepted"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface Workshop {
  id: string;
  slug: string;
  name: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  address: string;
  phone: string;
  working_hours: string;
  services: string[];
  install_price_paise: number;
  sac_code: "998729";
  gst_rate: 18;
  is_demo: true;
}

export interface InstallBooking {
  id: string;
  order_number: string;
  workshop_id: string;
  workshop_name: string;
  workshop_city: string;
  scheduled_date: string;
  window_label: string;
  price_paise: number;
  sac_code: "998729";
  gst_rate: 18;
  taxable_paise: number;
  cgst_paise: number;
  sgst_paise: number;
  igst_paise: number;
  status: BookingStatus;
  partner_notes: string;
  created_at: string;
  updated_at: string;
}

export interface NotificationLogEntry {
  id: string;
  channel: "email" | "whatsapp";
  template: string;
  recipient_masked: string;
  created_at: string;
}

export const SLOT_WINDOWS = ["10:00–12:00", "12:30–14:30", "15:00–17:00", "17:00–19:00"] as const;

export const SEED_WORKSHOPS: Workshop[] = [
  {
    id: "ws-manipal",
    slug: "nh66-precision-bay-manipal",
    name: "NH66 Precision Bay — Manipal [DEMO]",
    city: "Manipal",
    district: "Udupi",
    state: "Karnataka",
    pincode: "576104",
    address: "End Point Road, Industrial Bay Unit 4, Manipal 576104 (Fictional Demo Partner)",
    phone: "+91 82000 00104",
    working_hours: "Mon–Sat · 09:30–19:30",
    services: ["Dashcams", "Spoilers & Trim", "Seat Covers", "Floor Mats", "Lighting Aiming"],
    install_price_paise: 69900,
    sac_code: "998729",
    gst_rate: 18,
    is_demo: true,
  },
  {
    id: "ws-udupi",
    slug: "malpe-fitment-works-udupi",
    name: "Malpe Fitment Works — Udupi [DEMO]",
    city: "Udupi",
    district: "Udupi",
    state: "Karnataka",
    pincode: "576103",
    address: "Ambalpadi Service Road, Udupi 576103 (Fictional Demo Partner)",
    phone: "+91 82000 00103",
    working_hours: "Mon–Sat · 10:00–19:00",
    services: ["Floor Mats", "Door Visors", "Detailing Prep", "Dashcams", "Interior Trim"],
    install_price_paise: 59900,
    sac_code: "998729",
    gst_rate: 18,
    is_demo: true,
  },
  {
    id: "ws-mangalore",
    slug: "karavali-torque-studio-mangalore",
    name: "Karavali Torque Studio — Mangalore [DEMO]",
    city: "Mangalore",
    district: "Dakshina Kannada",
    state: "Karnataka",
    pincode: "575001",
    address: "Kankanady Bypass Lane, Mangalore 575001 (Fictional Demo Partner)",
    phone: "+91 82400 00501",
    working_hours: "Mon–Sat · 09:30–20:00",
    services: ["Aero & Diffusers", "Bi-LED Fog Aiming", "Seat Covers", "Dashcams", "4x4 Fitments"],
    install_price_paise: 79900,
    sac_code: "998729",
    gst_rate: 18,
    is_demo: true,
  },
];

interface WorkshopStoreState {
  bookings: InstallBooking[];
  notifications: NotificationLogEntry[];
}

const DATA_DIR = path.join(process.cwd(), ".local-data");
const FILE = path.join(DATA_DIR, "workshops.json");

function readState(): WorkshopStoreState {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE)) {
    const init: WorkshopStoreState = { bookings: [], notifications: [] };
    fs.writeFileSync(FILE, JSON.stringify(init, null, 2), "utf8");
    return init;
  }
  return JSON.parse(fs.readFileSync(FILE, "utf8")) as WorkshopStoreState;
}

function writeState(state: WorkshopStoreState) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(state, null, 2), "utf8");
}

export function listWorkshops(): Workshop[] {
  return SEED_WORKSHOPS;
}

export function getWorkshopById(id: string): Workshop | null {
  return SEED_WORKSHOPS.find((w) => w.id === id) ?? null;
}

export function getUpcomingDates(days = 7): string[] {
  const out: string[] = [];
  const base = new Date();
  for (let i = 1; i <= days; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    if (d.getDay() === 0) continue; // skip Sunday
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

export function createInstallBooking(params: {
  orderNumber: string;
  workshopId: string;
  scheduledDate: string;
  windowLabel: string;
  placeOfSupplyState: string;
}): InstallBooking {
  const ws = getWorkshopById(params.workshopId);
  if (!ws) throw new Error("Workshop not found");

  const state = readState();
  const sameSlotCount = state.bookings.filter(
    (b) =>
      b.workshop_id === ws.id &&
      b.scheduled_date === params.scheduledDate &&
      b.window_label === params.windowLabel &&
      b.status !== "cancelled",
  ).length;
  if (sameSlotCount >= 2) {
    throw new Error("Selected workshop slot is full. Please pick another window.");
  }

  const gst = splitInclusiveGst({
    inclusivePaise: ws.install_price_paise,
    gstRate: 18,
    sellerState: "Karnataka",
    placeOfSupplyState: params.placeOfSupplyState,
  });

  const nowIso = new Date().toISOString();
  const booking: InstallBooking = {
    id: `bk-${crypto.randomUUID().slice(0, 8)}`,
    order_number: params.orderNumber,
    workshop_id: ws.id,
    workshop_name: ws.name,
    workshop_city: ws.city,
    scheduled_date: params.scheduledDate,
    window_label: params.windowLabel,
    price_paise: ws.install_price_paise,
    sac_code: "998729",
    gst_rate: 18,
    taxable_paise: gst.taxable_paise,
    cgst_paise: gst.cgst_paise,
    sgst_paise: gst.sgst_paise,
    igst_paise: gst.igst_paise,
    status: "assigned",
    partner_notes: "",
    created_at: nowIso,
    updated_at: nowIso,
  };

  state.bookings.unshift(booking);
  state.notifications.unshift({
    id: crypto.randomUUID(),
    channel: "whatsapp",
    template: "booking_assigned",
    recipient_masked: `${ws.phone.slice(0, -4)}****`,
    created_at: nowIso,
  });
  writeState(state);
  return booking;
}

export function getBookingByOrderNumber(orderNumber: string): InstallBooking | null {
  return readState().bookings.find((b) => b.order_number === orderNumber) ?? null;
}

export function listBookings(workshopId?: string): InstallBooking[] {
  const all = readState().bookings;
  return workshopId ? all.filter((b) => b.workshop_id === workshopId) : all;
}

export const ALLOWED_BOOKING_TRANSITIONS: Readonly<Record<BookingStatus, BookingStatus[]>> = {
  pending: ["assigned", "cancelled"],
  assigned: ["accepted", "cancelled"],
  accepted: ["in_progress", "completed", "cancelled"],
  in_progress: ["completed"],
  completed: [],
  cancelled: [],
};

export function updateBookingStatus(params: {
  bookingId: string;
  toStatus: BookingStatus;
  workshopIdScope?: string;
  notes?: string;
}): InstallBooking {
  const state = readState();
  const booking = state.bookings.find((b) => b.id === params.bookingId);
  if (!booking) throw new Error("Booking not found");
  if (params.workshopIdScope && booking.workshop_id !== params.workshopIdScope) {
    throw new Error("Forbidden: booking belongs to a different workshop.");
  }
  const allowed = ALLOWED_BOOKING_TRANSITIONS[booking.status] ?? [];
  if (params.toStatus !== booking.status && !allowed.includes(params.toStatus)) {
    throw new Error(`Invalid transition from ${booking.status} to ${params.toStatus}`);
  }
  booking.status = params.toStatus;
  if (params.notes !== undefined) booking.partner_notes = params.notes;
  booking.updated_at = new Date().toISOString();
  state.notifications.unshift({
    id: crypto.randomUUID(),
    channel: "whatsapp",
    template: `booking_${params.toStatus}`,
    recipient_masked: "customer****",
    created_at: booking.updated_at,
  });
  writeState(state);
  return booking;
}
