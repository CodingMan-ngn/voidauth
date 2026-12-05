import { FolderGit2 } from "lucide-react";
export default function ProjectsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-white tracking-tight">Projects</h1>
      <div className="bg-void-card border border-void-border rounded-xl p-12 flex flex-col items-center justify-center text-center">
        <FolderGit2 className="w-12 h-12 text-zinc-700 mb-4" />
        <h2 className="text-white font-medium mb-2">No projects yet</h2>
        <p className="text-sm text-zinc-500">Project creation UI lands next.</p>
      </div>
    </div>
  );
}
