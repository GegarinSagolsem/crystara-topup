"use client";

export type ApiResult<T> = ({ ok: true } & T) | { ok: false; error: string; [k: string]: unknown };

export async function postJson<T = Record<string, unknown>>(url: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      credentials: "same-origin",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) return { ...data, ok: false, error: data.error ?? "Something went wrong. Please try again." } as ApiResult<T>;
    return data as ApiResult<T>;
  } catch {
    return { ok: false, error: "Network error — check your connection and retry." };
  }
}

// ---- Razorpay Checkout loader ----

type RazorpayCtor = new (options: Record<string, unknown>) => { open(): void; on(event: string, cb: (r: unknown) => void): void };
declare global {
  interface Window {
    Razorpay?: RazorpayCtor;
  }
}

let loading: Promise<RazorpayCtor> | null = null;
export function loadRazorpay(): Promise<RazorpayCtor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Razorpay failed to load")));
    s.onerror = () => {
      loading = null;
      reject(new Error("Could not load the payment window. Check your connection."));
    };
    document.body.appendChild(s);
  });
  return loading;
}
