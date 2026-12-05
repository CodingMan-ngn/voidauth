import { Settings } from "lucide-react";
export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white tracking-tight">Settings</h1>
      <div className="bg-void-card border border-void-border rounded-xl p-12 flex flex-col items-center justify-center text-center">
        <Settings className="w-12 h-12 text-zinc-700 mb-4" />
        <h2 className="text-white font-medium mb-2">Account Settings</h2>
        <p className="text-sm text-zinc-500">Plan, webhooks, and API rotation land next.</p>
      </div>
    </div>
  );
}
