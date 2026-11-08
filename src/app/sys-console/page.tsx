import { redirect } from "next/navigation";
import { GemMark } from "@/components/brand/logo";
import { adminHref } from "@/lib/admin";
import { getEnrollment, readChallenge } from "@/lib/auth/challenge";
import { getCurrentAdmin } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { getSettings } from "@/lib/settings";
import { LoginFlow } from "./login-flow";

export default async function ConsoleLogin() {
  if (await getCurrentAdmin()) redirect(adminHref("/dashboard"));
  const [challenge, s] = await Promise.all([readChallenge(), getSettings()]);
  const enrollment = challenge?.stage === "enroll" ? await getEnrollment() : null;
  const stage = challenge?.stage ?? "password";

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-12">
      <div className="hairline-grid pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute left-1/2 top-0 size-[60vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(closest-side, color-mix(in oklab, var(--brand-accent) 50%, transparent), transparent)" }}
        aria-hidden
      />
      <div className="relative w-full max-w-sm">
        <div className="flex items-center gap-3">
          <GemMark className="size-8" />
          <div>
            <p className="font-display text-sm font-semibold">{s.brandName}</p>
            <p className="text-xs text-faint">Operations console</p>
          </div>
        </div>
        <LoginFlow key={stage} initialStage={stage} enrollment={enrollment} demo={env().DEMO_MODE} />
        <p className="mt-6 text-center text-[11px] text-faint">Protected by 2-step verification. Activity on this page is logged.</p>
      </div>
    </main>
  );
}
