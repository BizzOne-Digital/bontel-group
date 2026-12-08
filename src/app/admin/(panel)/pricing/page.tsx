import { AdminHeader } from "@/components/admin/ui";
import { SettingsSectionForm } from "@/components/admin/SettingsForms";
import { getSettingsForAdmin } from "@/services/admin";

export const metadata = { title: "Pricing, Tax & Shipping" };

export default async function PricingSettingsPage() {
  const { settings } = await getSettingsForAdmin();
  return (
    <>
      <AdminHeader title="Pricing, Tax & Shipping" description="Checkout currency, tax and shipping options. Product prices are set on each product." />
      <SettingsSectionForm section="commerce" title="Checkout settings" initial={settings.commerce as unknown as Record<string, unknown>} />
    </>
  );
}
