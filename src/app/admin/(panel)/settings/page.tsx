import { AdminHeader } from "@/components/admin/ui";
import { SettingsSectionForm } from "@/components/admin/SettingsForms";
import { getSettingsForAdmin } from "@/services/admin";

export const metadata = { title: "Website Settings" };

export default async function SettingsPage() {
  const { settings: s } = await getSettingsForAdmin();
  const asObj = (v: object) => v as unknown as Record<string, unknown>;
  return (
    <>
      <AdminHeader title="Website Settings" description="Branding, header, contact details, footer and navigation. Changes appear on the next page load — no redeploy needed." />
      <div className="space-y-6">
        <SettingsSectionForm section="brand" title="Brand & logo" initial={asObj(s.brand)} />
        <SettingsSectionForm section="announcement" title="Announcement bar" initial={asObj(s.announcement)} />
        <SettingsSectionForm section="contact" title="Contact details" initial={asObj(s.contact)} />
        <SettingsSectionForm section="footer" title="Footer & social links" initial={asObj(s.footer)} />
        <SettingsSectionForm section="nav" title="Navigation" initial={asObj(s.nav)} />
      </div>
    </>
  );
}
