import {requireAdmin} from "@/lib/admin";import SettingsManager from "@/components/admin/settings-manager";
export default async function Settings(){await requireAdmin();return <><h1>Site Settings</h1><p className="muted">Manage the company identity, logo and contact details displayed across the website.</p><SettingsManager/></>}
