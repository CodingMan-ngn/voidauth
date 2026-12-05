import Link from "next/link";
import { ArrowRight, Shield, Zap, Target } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-void-bg flex flex-col selection:bg-indigo-500/30">
      <header className="px-6 py-6 border-b border-void-border flex items-center justify-between max-w-7xl mx-auto w-full">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-indigo-500" />
          <span className="font-mono font-bold text-xl tracking-tight text-white">voidAuth</span>
        </div>
        <Link href="/dashboard" className="bg-white text-black hover:bg-zinc-200 transition-colors px-5 py-2 rounded-md text-sm font-medium">
          Go to Dashboard
        </Link>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 max-w-4xl mx-auto w-full space-y-12">
        <div className="space-y-6 pt-20">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 text-indigo-400 text-xs font-mono border border-indigo-500/20">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            v3.0 Loader Engine Live
          </div>
          <h1 className="text-5xl md:text-7xl font-bold tracking-tighter text-white">
            Protect your scripts.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-emerald-400">
              Monetize your code.
            </span>
          </h1>
          <p className="text-lg text-zinc-400 max-w-2xl mx-auto">
            Enterprise-grade Luau obfuscation, HWID-locked key generation, and seamless ad-reward gateways for Roblox script creators.
          </p>
        </div>

        <div className="flex items-center gap-4">
          <Link href="/dashboard" className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-md text-sm font-medium transition-colors">
            Get Started <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/ads/demo" className="bg-void-card border border-void-border hover:border-zinc-700 text-zinc-300 px-6 py-3 rounded-md text-sm font-medium transition-colors">
            View Ad Gateway Demo
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-24 pb-20 w-full text-left">
          <div className="p-6 rounded-xl bg-void-card border border-void-border">
            <Zap className="w-8 h-8 text-emerald-400 mb-4" />
            <h3 className="text-white font-medium mb-2">Luraph VM Engine</h3>
            <p className="text-sm text-zinc-500">Compile your Luau into a custom instruction set, preventing direct source extraction and reverse engineering.</p>
          </div>
          <div className="p-6 rounded-xl bg-void-card border border-void-border">
            <Target className="w-8 h-8 text-indigo-400 mb-4" />
            <h3 className="text-white font-medium mb-2">HWID Locking</h3>
            <p className="text-sm text-zinc-500">Cryptographically bind keys to a user's hardware ID. No key sharing, no unauthorized execution.</p>
          </div>
          <div className="p-6 rounded-xl bg-void-card border border-void-border">
            <Shield className="w-8 h-8 text-amber-400 mb-4" />
            <h3 className="text-white font-medium mb-2">Ad-Reward Gateway</h3>
            <p className="text-sm text-zinc-500">Force users through Lootlabs or Linkvertise checkpoints to generate their own keys. Pure revenue.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
