"use client";

import { useEffect, useMemo, useState, FormEvent } from "react";
import { signIn, useSession } from "next-auth/react";
import {
  Key,
  RefreshCw,
  Ban,
  Trash2,
  Download,
  Plus,
  Search,
  Loader2,
  CheckCircle2,
  LogIn,
} from "lucide-react";

interface ProjectOption {
  id: string;
  name: string;
}

interface KeyRow {
  id: string;
  key_string: string;
  discord_id: string | null;
  discord_username: string | null;
  hwid: string | null;
  expires_at: string | null;
  blacklisted: boolean;
  blacklist_reason: string | null;
  is_premium: boolean;
  created_at: string;
}

export default function UsersPage() {
  const { status } = useSession();
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [keys, setKeys] = useState<KeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [massCount, setMassCount] = useState(10);
  const [massDays, setMassDays] = useState("");
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      setLoading(false);
      return;
    }
    if (status !== "authenticated") return;

    async function loadProjects() {
      setLoading(true);
      try {
        const res = await fetch("/api/dashboard/projects", {
          credentials: "include",
          cache: "no-store",
        });
        const json = await res.json();
        if (res.ok && json.success) {
          const list: ProjectOption[] = json.data ?? [];
          setProjects(list);
          const urlProjectId =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search).get("project_id")
              : null;
          if (urlProjectId && list.some((p) => p.id === urlProjectId)) {
            setSelectedProjectId(urlProjectId);
          } else if (list.length > 0) {
            setSelectedProjectId(list[0].id);
          } else {
            setLoading(false);
          }
        } else {
          setError(json.message ?? "Failed to load projects");
          setLoading(false);
        }
      } catch {
        setError("Failed to load projects");
        setLoading(false);
      }
    }
    void loadProjects();
  }, [status]);

  async function loadKeys(projectId: string) {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/dashboard/keys?project_id=${encodeURIComponent(projectId)}`,
        { credentials: "include", cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message ?? "Failed to load keys");
      } else {
        setKeys(json.data ?? []);
      }
    } catch {
      setError("Network error while loading keys");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (status === "authenticated" && selectedProjectId) {
      void loadKeys(selectedProjectId);
    }
  }, [status, selectedProjectId]);

  const filteredKeys = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return keys;
    return keys.filter(
      (k) =>
        k.key_string.toLowerCase().includes(q) ||
        (k.discord_id ?? "").toLowerCase().includes(q) ||
        (k.discord_username ?? "").toLowerCase().includes(q)
    );
  }, [keys, search]);

  async function handleMassGenerate(e: FormEvent) {
    e.preventDefault();
    if (!selectedProjectId) return;
    setGenerating(true);
    setError(null);

    try {
      const parsedDays = massDays.trim() ? Number(massDays) : null;
      const res = await fetch("/api/dashboard/keys", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: selectedProjectId,
          count: Math.min(300, Math.max(1, Number(massCount))),
          expires_in_days: parsedDays,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.message ?? "Failed to generate keys");
      } else {
        setKeys((prev) => [...(json.data ?? []), ...prev]);
      }
    } catch {
      setError("Network error while generating keys");
    } finally {
      setGenerating(false);
    }
  }

  async function handleKeyAction(
    keyString: string,
    action: "reset-hwid" | "blacklist" | "unblacklist"
  ) {
    if (!selectedProjectId) return;
    const res = await fetch("/api/dashboard/keys", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: selectedProjectId,
        key_string: keyString,
        action,
      }),
    });
    if (res.ok) {
      setKeys((prev) =>
        prev.map((row) => {
          if (row.key_string !== keyString) return row;
          if (action === "reset-hwid") return { ...row, hwid: null };
          if (action === "blacklist") return { ...row, blacklisted: true };
          return { ...row, blacklisted: false, blacklist_reason: null };
        })
      );
    }
  }

  async function handleDelete(keyString: string) {
    if (!selectedProjectId) return;
    const res = await fetch("/api/dashboard/keys", {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        project_id: selectedProjectId,
        key_string: keyString,
      }),
    });
    if (res.ok) {
      setKeys((prev) => prev.filter((row) => row.key_string !== keyString));
    }
  }

  function downloadTxt() {
    const content = filteredKeys.map((k) => k.key_string).join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `keys-${selectedProjectId || "export"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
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
          Sign in with Discord to manage whitelist keys.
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
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Users & Keys
          </h1>
          <p className="text-zinc-400 mt-1">
            Generate keys, reset HWID bindings, and manage blacklists.
          </p>
        </div>

        <select
          value={selectedProjectId}
          onChange={(e) => setSelectedProjectId(e.target.value)}
          className="bg-void-card border border-void-border rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-500"
        >
          {projects.length === 0 && <option value="">No projects found</option>}
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm">
          {error}
        </div>
      )}

      <div className="bg-void-card border border-void-border rounded-xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <form
          onSubmit={handleMassGenerate}
          className="flex flex-wrap items-end gap-3"
        >
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Mass Generate Keys (max 300)
            </label>
            <input
              type="number"
              min={1}
              max={300}
              value={massCount}
              onChange={(e) => setMassCount(Number(e.target.value))}
              className="w-36 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">
              Expiry Days (blank = permanent)
            </label>
            <input
              type="number"
              min={1}
              placeholder="Permanent"
              value={massDays}
              onChange={(e) => setMassDays(e.target.value)}
              className="w-40 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="submit"
            disabled={!selectedProjectId || generating}
            className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            Generate
          </button>
        </form>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search key or Discord ID..."
              className="bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={downloadTxt}
            disabled={filteredKeys.length === 0}
            className="inline-flex items-center gap-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-200 px-3.5 py-2 rounded-lg text-sm disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            Download TXT
          </button>
        </div>
      </div>

      <div className="bg-void-card border border-void-border rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-void-border text-xs uppercase font-mono text-zinc-500 bg-black/30">
              <tr>
                <th className="px-5 py-3.5">Key</th>
                <th className="px-5 py-3.5">Discord</th>
                <th className="px-5 py-3.5">HWID</th>
                <th className="px-5 py-3.5">Expiry</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-void-border">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-zinc-500">
                    Loading keys...
                  </td>
                </tr>
              ) : filteredKeys.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-zinc-500">
                    <Key className="w-8 h-8 mx-auto mb-2 text-zinc-700" />
                    No keys found for this project.
                  </td>
                </tr>
              ) : (
                filteredKeys.map((row) => (
                  <tr key={row.id} className="hover:bg-zinc-900/40">
                    <td className="px-5 py-3.5 font-mono text-xs text-emerald-400">
                      <div className="flex items-center gap-2">
                        <span>{row.key_string}</span>
                        {row.blacklisted && (
                          <span className="px-1.5 py-0.5 rounded bg-red-500/15 text-red-400 text-[10px]">
                            BANNED
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-zinc-300 font-mono text-xs">
                      {row.discord_username ?? row.discord_id ?? "Unlinked"}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-zinc-400">
                      {row.hwid ? `${row.hwid.slice(0, 12)}...` : "Unbound"}
                    </td>
                    <td className="px-5 py-3.5 text-zinc-400 text-xs">
                      {row.expires_at
                        ? new Date(row.expires_at).toLocaleDateString()
                        : "Permanent"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          title="Reset HWID"
                          onClick={() => handleKeyAction(row.key_string, "reset-hwid")}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-300"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Reset HWID
                        </button>
                        {row.blacklisted ? (
                          <button
                            type="button"
                            title="Unban"
                            onClick={() =>
                              handleKeyAction(row.key_string, "unblacklist")
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-xs text-emerald-400"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Unban
                          </button>
                        ) : (
                          <button
                            type="button"
                            title="Blacklist"
                            onClick={() =>
                              handleKeyAction(row.key_string, "blacklist")
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-400"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Blacklist
                          </button>
                        )}
                        <button
                          type="button"
                          title="Delete"
                          onClick={() => handleDelete(row.key_string)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-xs text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
