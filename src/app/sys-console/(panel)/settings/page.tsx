import { PageHeader } from "@/components/admin/page-header";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getSettings } from "@/lib/settings";
import { SettingsForm } from "./settings-form";

export default async function SettingsPage() {
  await requireAdmin("owner");
  const s = await getSettings();
  return (
    <>
      <PageHeader title="Site settings" description="Brand, colours, contact details and policies. Changes go live immediately." />
      <SettingsForm s={s} />
    </>
  );
}
