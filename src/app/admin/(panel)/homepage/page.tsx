import { AdminHeader } from "@/components/admin/ui";
import { HomeSectionsForm, SettingsSectionForm } from "@/components/admin/SettingsForms";
import { getSettingsForAdmin } from "@/services/admin";

export const metadata = { title: "Homepage" };

export default async function HomepageAdmin() {
  const { settings, sections } = await getSettingsForAdmin();
  return (
    <>
      <AdminHeader title="Homepage" description="Hero content and images, plus the order and content of every homepage section." />
      <div className="space-y-6">
        <SettingsSectionForm section="hero" title="Hero section" initial={settings.hero as unknown as Record<string, unknown>} />
        <HomeSectionsForm initial={sections} />
      </div>
    </>
  );
}
