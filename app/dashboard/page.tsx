"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { signIn, useSession } from "next-auth/react";
import {
  Plus,
  FolderGit2,
  Key,
  FileCode2,
  X,
  ShieldCheck,
  Loader2,
  LogIn,
} from "lucide-react";

interface ProjectItem {
  id: string;
  name: string;
  logs_webhook: string | null;
  alert_webhook: string | null;
  allow_hwid_reset: boolean;
  hwid_cooldown_days: number;
  created_at: string;
  script_count: number;
  key_count: number;
}

export default function DashboardPage() {
  const { status } = useSession();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [logsWebhook, setLogsWebhook] = useState("");
  const [alertWebhook, setAlertWebhook] = useState("");
  const [allowHwidReset, setAllowHwidReset] = useState(true);
  const [cooldownDays, setCooldownDays] = useState(7);
  const [submitting, setSubmitting] = useState(false);

  async function fetchProjects() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/projects", {
        credentials: "include",
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message ?? "Failed to load projects");
      } else {
        setProjects(json.data ?? []);
      }
    } catch {
      setError("Network error while loading projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (status === "authenticated") {
      void fetchProjects();
    } else if (status === "unauthenticated") {
      setLoading(false);
    }
  }, [status]);

  async function handleCreateProject(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/dashboard/projects", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          logs_webhook: logsWebhook.trim(),
          alert_webhook: alertWebhook.trim(),
          allow_hwid_reset: allowHwidReset,
          hwid_cooldown_days: Number(cooldownDays),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message ?? "Failed to create project");
      } else {
        setProjects((prev) => [json.data, ...prev]);
        setName("");
        setLogsWebhook("");
        setAlertWebhook("");
        setAllowHwidReset(true);
        setCooldownDays(7);
        setModalOpen(false);
      }
    } catch {
      setError("Network error while creating project");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-500 gap-2">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span>Checking session...</span>
      </div>
    );
  }

  if (status === "unauthenticated") {
    return (
      <div className="bg-void-card border border-void-border rounded-xl p-12 flex flex-col items-center justify-center text-center">
        <LogIn className="w-10 h-10 text-indigo-400 mb-4" />
        <h2 className="text-white font-medium mb-2">Authentication required</h2>
        <p className="text-sm text-zinc-500 mb-6">
          Sign in with Discord to access your projects and keys.
        </p>
        <button
          onClick={() => void signIn("discord")}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Sign in with Discord
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Projects Overview
          </h1>
          <p className="text-zinc-400 mt-1">
            Manage protected scripts, HWID policies, and whitelist keys.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create Project
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20 text-zinc-500 gap-2">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Loading projects...</span>
        </div>
      ) : projects.length === 0 ? (
        <div className="bg-void-card border border-void-border rounded-xl p-12 flex flex-col items-center justify-center text-center">
          <FolderGit2 className="w-12 h-12 text-zinc-700 mb-4" />
          <h2 className="text-white font-medium mb-2">No projects yet</h2>
          <p className="text-sm text-zinc-500 mb-6">
            Create your first project to organize scripts and issue HWID-locked keys.
          </p>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <Plus className="w-4 h-4" />
            Create Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projects.map((project) => (
            <div
              key={project.id}
              className="bg-void-card border border-void-border rounded-xl p-6 flex flex-col justify-between space-y-5 hover:border-zinc-700 transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-white truncate">
                    {project.name}
                  </h2>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-xs font-mono">
                    <ShieldCheck className="w-3 h-3" />
                    Active
                  </span>
                </div>
                <p className="text-xs font-mono text-zinc-500 truncate">
                  {project.id}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
                    <FileCode2 className="w-3.5 h-3.5 text-indigo-400" />
                    Scripts
                  </div>
                  <p className="font-mono text-white text-lg">
                    {project.script_count}
                  </p>
                </div>
                <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-lg p-3">
                  <div className="flex items-center gap-1.5 text-zinc-400 text-xs mb-1">
                    <Key className="w-3.5 h-3.5 text-emerald-400" />
                    Users / Keys
                  </div>
                  <p className="font-mono text-white text-lg">
                    {project.key_count}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-void-border text-xs text-zinc-500">
                <span>
                  HWID Reset:{" "}
                  {project.allow_hwid_reset
                    ? `${project.hwid_cooldown_days}d cooldown`
                    : "Disabled"}
                </span>
                <Link
                  href={`/users?project_id=${project.id}`}
                  className="text-indigo-400 hover:text-indigo-300 font-medium"
                >
                  Manage Keys →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-void-card border border-void-border rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-void-border flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">
                Create Project
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProject} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My Script Hub"
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                  Logs Webhook URL (optional)
                </label>
                <input
                  type="url"
                  value={logsWebhook}
                  onChange={(e) => setLogsWebhook(e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-zinc-300 mb-1.5">
                  Alert Webhook URL (optional)
                </label>
                <input
                  type="url"
                  value={alertWebhook}
                  onChange={(e) => setAlertWebhook(e.target.value)}
                  placeholder="https://discord.com/api/webhooks/..."
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <label className="flex items-center gap-2 text-sm text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowHwidReset}
                    onChange={(e) => setAllowHwidReset(e.target.checked)}
                    className="rounded border-zinc-700 bg-zinc-900 text-indigo-600"
                  />
                  Allow HWID Reset
                </label>

                <div>
                  <label className="block text-xs text-zinc-400 mb-1">
                    Cooldown (days)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={365}
                    value={cooldownDays}
                    onChange={(e) => setCooldownDays(Number(e.target.value))}
                    className="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm text-zinc-400 hover:text-white bg-zinc-900 border border-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
