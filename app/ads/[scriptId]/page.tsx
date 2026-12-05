"use client";
import { useState } from "react";
import { Shield, Copy, CheckCircle2 } from "lucide-react";

const PROVIDERS = ["Lootlabs", "Linkvertise", "Work.Ink"];

export default function AdPage() {
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const [key, setKey] = useState<string | null>(null);

  const pct = Math.round((step / PROVIDERS.length) * 100);

  async function advance() {
    if (step + 1 >= PROVIDERS.length) {
      setStep(PROVIDERS.length);
      setDone(true);
      setKey("va_" + Math.random().toString(16).slice(2, 34));
    } else setStep(step + 1);
  }

  return (
    <div className="min-h-screen bg-void-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-void-card border border-void-border rounded-xl p-8 space-y-6">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-indigo-500" />
          <h1 className="text-lg font-mono font-bold text-white">voidAuth / rewards</h1>
        </div>

        <div className="w-full h-2 bg-zinc-900 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${done ? "bg-emerald-500" : "bg-indigo-500"}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="text-sm text-zinc-400 font-mono">
          {done ? "Complete — key ready" : `Step ${step + 1} of ${PROVIDERS.length} — ${PROVIDERS[step]}`}
        </p>

        {!done && (
          <button
            onClick={advance}
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white py-3 rounded-lg font-medium transition-colors"
          >
            Complete {PROVIDERS[step]}
          </button>
        )}

        {done && key && (
          <div className="space-y-4">
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
              <p className="text-xs text-zinc-500 mb-2 font-mono">Your key</p>
              <p className="text-sm text-emerald-400 font-mono break-all">{key}</p>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(key)}
              className="w-full flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white py-3 rounded-lg font-medium transition-colors"
            >
              <Copy className="w-4 h-4" /> Copy Key
            </button>
          </div>
        )}

        <div className="flex items-center justify-center gap-2 text-xs text-zinc-600 font-mono pt-4 border-t border-void-border">
          <CheckCircle2 className="w-3 h-3" /> Protected by voidAuth
        </div>
      </div>
    </div>
  );
}
