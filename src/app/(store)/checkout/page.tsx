"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Lock, Truck, CheckCircle2, CreditCard, Banknote, Wrench } from "lucide-react";
import { useCart } from "@/components/store/cart-context";
import type { CartItemResolved } from "@/lib/types";
import { formatINR } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

interface ResolvedCheckout {
  items: CartItemResolved[];
  subtotal_paise: number;
  gst_total_paise: number;
  shipping_paise: number;
  grand_total_paise: number;
  cod_max_order_paise: number;
  cod_eligible: boolean;
  cod_reason: string | null;
}

interface PinInfo {
  serviceable: boolean;
  city?: string;
  state?: string;
  district?: string;
  cod_allowed: boolean;
  eta_days_min?: number;
  eta_days_max?: number;
  local_install_hub: boolean;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, clearCart, hydrated } = useCart();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [line1, setLine1] = useState("");
  const [line2, setLine2] = useState("");
  const [pincode, setPincode] = useState("576104");
  const [city, setCity] = useState("Manipal");
  const [district, setDistrict] = useState("Udupi");
  const [state, setState] = useState("Karnataka");

  const [pinInfo, setPinInfo] = useState<PinInfo | null>(null);
  const [summary, setSummary] = useState<ResolvedCheckout | null>(null);
  const [method, setMethod] = useState<"razorpay" | "cod">("razorpay");

  // Optional bundled installation state (Phase 3)
  const [addInstall, setAddInstall] = useState(false);
  const [workshops, setWorkshops] = useState<Array<{ id: string; name: string; city: string; install_price_paise: number }>>([]);
  const [slotDates, setSlotDates] = useState<string[]>([]);
  const [slotWindows, setSlotWindows] = useState<string[]>([]);
  const [selectedWsId, setSelectedWsId] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedWindow, setSelectedWindow] = useState("");

  // COD OTP state
  const [otpChallengeId, setOtpChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [devHintOtp, setDevHintOtp] = useState<string | null>(null);

  // Mock Razorpay confirmation modal state
  const [mockRzp, setMockRzp] = useState<{
    order_number: string;
    guest_token: string;
    razorpay_order_id: string;
    mock_payment_id: string;
    mock_signature: string;
    amount_paise: number;
  } | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Resolve cart server-side whenever items / state / cod flag change
  useEffect(() => {
    if (!hydrated) return;
    if (items.length === 0) return;
    fetch("/api/cart/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items,
        state,
        pincode_cod_allowed: pinInfo ? pinInfo.cod_allowed : true,
      }),
    })
      .then((r) => r.json())
      .then((data: ResolvedCheckout) => {
        setSummary(data);
        if (!data.cod_eligible && method === "cod") {
          setMethod("razorpay");
        }
      })
      .catch(() => null);
  }, [items, hydrated, state, pinInfo, method]);

  async function checkPincode(code: string) {
    if (!/^[1-9][0-9]{5}$/.test(code)) {
      setPinInfo(null);
      return;
    }
    const res = await fetch(`/api/pincodes/check?pincode=${encodeURIComponent(code)}`);
    if (!res.ok) return;
    const data = (await res.json()) as PinInfo;
    setPinInfo(data);
    if (data.serviceable) {
      if (data.city) setCity(data.city);
      if (data.district) setDistrict(data.district);
      if (data.state && data.state !== "Other State") setState(data.state);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/workshops")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { workshops: Array<{ id: string; name: string; city: string; install_price_paise: number }>; dates: string[]; windows: string[] } | null) => {
        if (cancelled || !d) return;
        setWorkshops(d.workshops);
        setSlotDates(d.dates);
        setSlotWindows(d.windows);
        if (d.workshops[0]) setSelectedWsId(d.workshops[0].id);
        if (d.dates[0]) setSelectedDate(d.dates[0]);
        if (d.windows[0]) setSelectedWindow(d.windows[0]);
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/pincodes/check?pincode=576104")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: PinInfo | null) => {
        if (cancelled || !data) return;
        setPinInfo(data);
        if (data.serviceable) {
          if (data.city) setCity(data.city);
          if (data.district) setDistrict(data.district);
          if (data.state && data.state !== "Other State") setState(data.state);
        }
      })
      .catch(() => null);
    return () => {
      cancelled = true;
    };
  }, []);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 text-sm text-[var(--color-text-muted)]">
        Loading checkout…
      </div>
    );
  }

  if (items.length === 0 && !mockRzp) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <h1 className="font-display text-2xl font-bold">Nothing to check out yet</h1>
        <p className="mt-2 text-sm text-[var(--color-text-muted)]">
          Add an upgrade to your cart before heading to checkout.
        </p>
        <Button asChild className="mt-6">
          <Link href="/shop">Shop catalog</Link>
        </Button>
      </div>
    );
  }

  function buildAddressPayload() {
    return {
      recipient_name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      line1: line1.trim(),
      line2: line2.trim(),
      city: city.trim(),
      district: district.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
    };
  }

  async function handleRazorpayStart() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/razorpay/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, address: buildAddressPayload() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not start checkout. Check your address details.");
        return;
      }

      if (data.mode === "mock_test_mode") {
        setMockRzp({
          order_number: data.order_number,
          guest_token: data.guest_token,
          razorpay_order_id: data.razorpay_order_id,
          mock_payment_id: data.mock_payment_id,
          mock_signature: data.mock_signature,
          amount_paise: data.amount_paise,
        });
        return;
      }

      setError("Live Razorpay Checkout popup keys detected — load checkout.js in production build.");
    } catch {
      setError("Network error while creating order.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleMockPaymentConfirm() {
    if (!mockRzp) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/razorpay/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_number: mockRzp.order_number,
          guest_token: mockRzp.guest_token,
          razorpay_order_id: mockRzp.razorpay_order_id,
          razorpay_payment_id: mockRzp.mock_payment_id,
          razorpay_signature: mockRzp.mock_signature,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Payment verification failed.");
        return;
      }
      if (addInstall && selectedWsId && selectedDate && selectedWindow) {
        await fetch("/api/bookings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            order_number: mockRzp.order_number,
            guest_token: mockRzp.guest_token,
            workshop_id: selectedWsId,
            scheduled_date: selectedDate,
            window_label: selectedWindow,
          }),
        }).catch(() => null);
      }
      clearCart();
      router.push(data.redirect_url);
    } catch {
      setError("Could not confirm test payment.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRequestCodOtp() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/cod/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items, address: buildAddressPayload() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not send COD OTP.");
        return;
      }
      setOtpChallengeId(data.challenge_id);
      if (data.dev_hint_otp) {
        setDevHintOtp(data.dev_hint_otp);
      }
    } catch {
      setError("Network error sending OTP.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmCodOrder() {
    if (!otpChallengeId) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout/cod/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items,
          address: buildAddressPayload(),
          otp_code: otpCode.trim(),
          otp_challenge_id: otpChallengeId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "OTP verification failed.");
        return;
      }
      clearCart();
      router.push(data.redirect_url);
    } catch {
      setError("Network error confirming COD order.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (method === "razorpay") {
      handleRazorpayStart();
    } else if (!otpChallengeId) {
      handleRequestCodOtp();
    } else {
      handleConfirmCodOrder();
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-[var(--color-text-primary)]">
          Guest Checkout
        </h1>
        <p className="mt-1 text-sm text-[var(--color-text-muted)]">
          Running in safe <strong>Test Mode</strong> — zero real money is charged.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Contact & Address */}
          <section className="space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <h2 className="font-display text-lg font-semibold">1. Delivery Address</h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="co-name" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  Full Name *
                </label>
                <Input
                  id="co-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Shetty"
                />
              </div>

              <div>
                <label htmlFor="co-phone" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  Mobile Number *
                </label>
                <Input
                  id="co-phone"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9845012345"
                  inputMode="tel"
                />
              </div>

              <div>
                <label htmlFor="co-email" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  Email (for GST Invoice) *
                </label>
                <Input
                  id="co-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@example.com"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-line1" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  Address Line 1 *
                </label>
                <Input
                  id="co-line1"
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Flat 402, Tiger Circle Road, Eshwar Nagar"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="co-line2" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  Landmark (optional)
                </label>
                <Input
                  id="co-line2"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Near MIT Gate 2"
                />
              </div>

              <div>
                <label htmlFor="co-pincode" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  Pincode *
                </label>
                <div className="flex gap-2">
                  <Input
                    id="co-pincode"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      setPincode(val);
                      if (val.length === 6) checkPincode(val);
                    }}
                    className="font-mono"
                    inputMode="numeric"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => checkPincode(pincode)}
                  >
                    Check
                  </Button>
                </div>
              </div>

              <div>
                <label htmlFor="co-city" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  City *
                </label>
                <Input
                  id="co-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="co-state" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  State (sets CGST+SGST vs IGST) *
                </label>
                <Input
                  id="co-state"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="co-district" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">
                  District
                </label>
                <Input
                  id="co-district"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                />
              </div>
            </div>

            {pinInfo && (
              <div className="flex items-center gap-2 rounded-lg bg-[var(--color-bg-base)] px-3 py-2 text-xs">
                <Truck className="h-4 w-4 text-[var(--color-accent)] shrink-0" aria-hidden="true" />
                {pinInfo.serviceable ? (
                  <span className="text-[var(--color-text-secondary)]">
                    Deliverable in{" "}
                    <strong className="text-[var(--color-legal-ok)]">
                      {pinInfo.eta_days_min}–{pinInfo.eta_days_max} days
                    </strong>{" "}
                    {pinInfo.local_install_hub && "· Inside Udupi–Manipal–Mangalore install corridor"}
                  </span>
                ) : (
                  <span className="text-[var(--color-legal-offroad)]">Pincode is not serviceable.</span>
                )}
              </div>
            )}
          </section>

          {/* Bundled Installation Add-on (Phase 3) */}
          <section className="space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={addInstall}
                onChange={(e) => setAddInstall(e.target.checked)}
                className="mt-1 accent-[#ff6224]"
                data-testid="add-install-checkbox"
              />
              <div>
                <span className="inline-flex items-center gap-2 font-display text-base font-semibold text-[var(--color-text-primary)]">
                  <Wrench className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                  Add professional installation (Udupi · Manipal · Mangalore)
                </span>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Reserve a demo bay slot — billed separately under SAC 998729 (18% GST) on your invoice PDF.
                </p>
              </div>
            </label>

            {addInstall && workshops.length > 0 && (
              <div className="grid gap-3 border-t border-[var(--color-border-subtle)] pt-4 sm:grid-cols-3">
                <div className="sm:col-span-3">
                  <label htmlFor="co-ws" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Partner Bay</label>
                  <Select id="co-ws" value={selectedWsId} onChange={(e) => setSelectedWsId(e.target.value)}>
                    {workshops.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} — {formatINR(w.install_price_paise)} (incl. GST)
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label htmlFor="co-ws-date" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Date</label>
                  <Select id="co-ws-date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}>
                    {slotDates.map((d) => <option key={d} value={d}>{d}</option>)}
                  </Select>
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="co-ws-win" className="mb-1 block text-xs font-medium text-[var(--color-text-secondary)]">Time Window</label>
                  <Select id="co-ws-win" value={selectedWindow} onChange={(e) => setSelectedWindow(e.target.value)}>
                    {slotWindows.map((w) => <option key={w} value={w}>{w}</option>)}
                  </Select>
                </div>
              </div>
            )}
          </section>

          {/* Payment Method */}
          <section className="space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <h2 className="font-display text-lg font-semibold">2. Payment Method</h2>

            <div className="space-y-3">
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${
                  method === "razorpay"
                    ? "border-[var(--color-accent)] bg-[var(--color-accent)]/5"
                    : "border-[var(--color-border-strong)] bg-[var(--color-bg-base)]"
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="razorpay"
                  checked={method === "razorpay"}
                  onChange={() => setMethod("razorpay")}
                  className="mt-1 accent-[#ff6224]"
                />
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                    <CreditCard className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                    Razorpay Prepaid (Test Mode)
                  </span>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    UPI, debit/credit cards, netbanking. Simulated payment dialog until live keys are added.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 rounded-xl border p-4 transition-colors ${
                  !summary?.cod_eligible
                    ? "cursor-not-allowed opacity-55 border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]"
                    : method === "cod"
                      ? "cursor-pointer border-[var(--color-accent)] bg-[var(--color-accent)]/5"
                      : "cursor-pointer border-[var(--color-border-strong)] bg-[var(--color-bg-base)]"
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value="cod"
                  disabled={!summary?.cod_eligible}
                  checked={method === "cod"}
                  onChange={() => setMethod("cod")}
                  className="mt-1 accent-[#ff6224]"
                />
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text-primary)]">
                    <Banknote className="h-4 w-4 text-[var(--color-legal-ok)]" aria-hidden="true" />
                    Cash on Delivery (OTP Verified)
                  </span>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {summary?.cod_eligible
                      ? `Eligible! Requires 6-digit stubbed OTP confirmation before order placement.`
                      : summary?.cod_reason ?? "Checking COD eligibility…"}
                  </p>
                </div>
              </label>
            </div>

            {method === "cod" && otpChallengeId && (
              <div className="space-y-2 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg-base)] p-4">
                <label htmlFor="cod-otp" className="block text-xs font-semibold text-[var(--color-text-secondary)]">
                  Enter 6-digit COD verification OTP
                </label>
                {devHintOtp && (
                  <p className="font-mono text-[11px] text-[var(--color-legal-warn)]">
                    DEV STUB OTP HINT: {devHintOtp}
                  </p>
                )}
                <Input
                  id="cod-otp"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="424242"
                  className="font-mono max-w-[180px]"
                  inputMode="numeric"
                  required
                />
              </div>
            )}
          </section>

          {error && (
            <div role="alert" className="rounded-lg border border-[#a81e16]/40 bg-[var(--color-legal-offroad-bg)] p-3 text-xs text-[var(--color-legal-offroad)]">
              {error}
            </div>
          )}
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-28 space-y-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
            <h2 className="font-display text-lg font-bold">Order Summary</h2>

            <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
              {summary?.items.map((item) => (
                <div key={item.variant_id} className="flex justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[var(--color-text-primary)]">
                      {item.product_title}
                    </p>
                    <p className="text-[var(--color-text-muted)]">
                      {item.qty} × {item.variant_label} · HSN {item.hsn_code}
                    </p>
                  </div>
                  <span className="font-mono shrink-0 tabular-nums text-[var(--color-text-secondary)]">
                    {formatINR(item.line_total_paise)}
                  </span>
                </div>
              ))}
            </div>

            {summary && (
              <dl className="space-y-2 border-t border-[var(--color-border-subtle)] pt-3 text-sm">
                <div className="flex justify-between text-[var(--color-text-secondary)]">
                  <dt>Subtotal (incl. GST)</dt>
                  <dd className="font-mono tabular-nums">{formatINR(summary.subtotal_paise)}</dd>
                </div>
                <div className="flex justify-between text-xs text-[var(--color-text-muted)]">
                  <dt>
                    {state.trim().toLowerCase() === "karnataka"
                      ? "Included GST (CGST + SGST)"
                      : "Included GST (IGST)"}
                  </dt>
                  <dd className="font-mono tabular-nums">
                    {formatINR(summary.gst_total_paise, { showDecimals: true })}
                  </dd>
                </div>
                <div className="flex justify-between text-[var(--color-text-secondary)]">
                  <dt>Shipping</dt>
                  <dd className="font-mono tabular-nums">
                    {summary.shipping_paise === 0 ? "FREE" : formatINR(summary.shipping_paise)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[var(--color-border-subtle)] pt-3 font-display text-lg font-bold">
                  <dt>Total Payable</dt>
                  <dd className="tabular-nums text-[var(--color-accent)]">
                    {formatINR(summary.grand_total_paise)}
                  </dd>
                </div>
              </dl>
            )}

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={submitting || !summary || summary.items.length === 0 || pinInfo?.serviceable === false}
              data-testid="checkout-submit-btn"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {submitting
                ? "Processing…"
                : method === "razorpay"
                  ? "Pay with Razorpay (Test)"
                  : otpChallengeId
                    ? "Verify OTP & Place COD Order"
                    : "Send COD Verification OTP"}
            </Button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-[var(--color-text-muted)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-legal-ok)]" aria-hidden="true" />
              GST invoice generated automatically with HSN breakup
            </p>
          </div>
        </aside>
      </form>

      {/* Mock Razorpay Test Mode Modal */}
      {mockRzp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#101214]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="rzp-modal-title"
        >
          <div className="w-full max-w-md space-y-5 rounded-2xl border border-[var(--color-border-strong)] bg-[var(--color-bg-surface)] p-6 shadow-2xl">
            <div className="space-y-1">
              <span className="inline-block rounded-full bg-[var(--color-accent)]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[var(--color-accent)]">
                Razorpay Test Mode Simulator
              </span>
              <h2 id="rzp-modal-title" className="font-display text-xl font-bold">
                Complete test payment
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                Order <span className="font-mono text-[var(--color-text-secondary)]">{mockRzp.order_number}</span> ·{" "}
                Amount <strong className="text-[var(--color-text-primary)]">{formatINR(mockRzp.amount_paise)}</strong>
              </p>
            </div>

            <div className="space-y-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-base)] p-3 font-mono text-[11px] text-[var(--color-text-muted)]">
              <p>razorpay_order_id: {mockRzp.razorpay_order_id}</p>
              <p>simulated_payment_id: {mockRzp.mock_payment_id}</p>
              <p className="truncate">hmac_signature: {mockRzp.mock_signature.slice(0, 24)}…</p>
            </div>

            <div className="flex flex-col gap-2.5">
              <Button
                size="lg"
                onClick={handleMockPaymentConfirm}
                disabled={submitting}
                data-testid="simulate-pay-success-btn"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {submitting ? "Verifying signature…" : "Simulate Successful Test Payment"}
              </Button>
              <Button
                variant="outline"
                onClick={() => setMockRzp(null)}
                disabled={submitting}
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
