import { AdminHeader } from "@/components/admin/ui";
import { SettingsSectionForm } from "@/components/admin/SettingsForms";
import { getSettingsForAdmin } from "@/services/admin";

export const metadata = { title: "SEO Settings" };

export default async function SeoPage() {
  const { settings } = await getSettingsForAdmin();
  return (
    <>
      <AdminHeader title="SEO Settings" description="Site-wide defaults. Products and pages have their own SEO fields." />
      <SettingsSectionForm section="seo" title="Search & social defaults" initial={settings.seo as unknown as Record<string, unknown>} />
    </>
  );
}
