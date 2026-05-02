import { useState } from "react";
import { useNavigate } from "react-router";
import { 
  Search, 
  Plus, 
  Folder, 
  Share2, 
  Grid3x3, 
  List,
  Sparkles,
  ChevronDown
} from "lucide-react";

export function Dashboard() {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const workflowCards = [
    {
      id: 1,
      title: "Nova Flow Welcome",
      image: "figma:asset/dda858865f72f099ac8c440f59b89927e6cfc3ae.png",
      gradient: "from-orange-500 to-yellow-500"
    },
    {
      id: 2,
      title: "Multiple Image Models V2",
      image: "figma:asset/dda858865f72f099ac8c440f59b89927e6cfc3ae.png",
      gradient: "from-green-500 to-emerald-500"
    },
    {
      id: 3,
      title: "Editing Images",
      image: "figma:asset/dda858865f72f099ac8c440f59b89927e6cfc3ae.png",
      gradient: "from-purple-500 to-pink-500"
    },
    {
      id: 4,
      title: "Compositor Node",
      image: "figma:asset/dda858865f72f099ac8c440f59b89927e6cfc3ae.png",
      gradient: "from-slate-700 to-slate-900"
    }
  ];

  const myFiles = [
    {
      id: 1,
      name: "My First Weary",
      lastEdited: "Last edited 3 days ago"
    }
  ];

  const handleCreateNewFile = () => {
    navigate("/workspace/new");
  };

  const handleFileClick = (fileId: number) => {
    navigate(`/workspace/${fileId}`);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="border-b border-[#1a1a1a] px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-[#1a1a1a] rounded-md flex items-center justify-center border border-[#2a2a2a]">
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="2" fill="currentColor"/>
                <circle cx="6" cy="12" r="2" fill="currentColor"/>
                <circle cx="18" cy="12" r="2" fill="currentColor"/>
                <circle cx="12" cy="6" r="2" fill="currentColor"/>
                <circle cx="12" cy="18" r="2" fill="currentColor"/>
                <line x1="12" y1="8" x2="12" y2="10" stroke="currentColor" strokeWidth="1.5"/>
                <line x1="12" y1="14" x2="12" y2="16" stroke="currentColor" strokeWidth="1.5"/>
                <line x1="8" y1="12" x2="10" y2="12" stroke="currentColor" strokeWidth="1.5"/>
                <line x1="14" y1="12" x2="16" y2="12" stroke="currentColor" strokeWidth="1.5"/>
              </svg>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold">MASTER MIND</span>
              <ChevronDown className="w-4 h-4 text-gray-400" />
            </div>
          </div>
          <div className="flex-1 max-w-md mx-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search"
                className="w-full bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg pl-10 pr-4 py-2 text-sm focus:border-[#3a3a3a]"
              />
            </div>
          </div>
          <div className="w-32" />
        </div>
      </header>

      {/* Main Content */}
      <div className="flex">
        {/* Sidebar */}
        <aside className="w-48 border-r border-[#1a1a1a] min-h-[calc(100vh-73px)]">
          <div className="p-4">
            <button
              onClick={handleCreateNewFile}
              className="w-full bg-white text-black rounded-lg px-4 py-2.5 flex items-center justify-center gap-2 hover:bg-gray-100 transition-colors mb-4"
            >
              <Plus className="w-4 h-4" />
              <span className="font-medium">Create New File</span>
            </button>

            <nav className="space-y-1">
              <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg bg-[#1a1a1a] text-white border border-[#2a2a2a]">
                <Folder className="w-4 h-4" />
                <span className="text-sm">My Files</span>
              </button>
              <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:bg-[#1a1a1a] hover:text-white transition-colors">
                <Share2 className="w-4 h-4" />
                <span className="text-sm">Shared with Me</span>
              </button>
              <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-gray-400 hover:bg-[#1a1a1a] hover:text-white transition-colors">
                <Grid3x3 className="w-4 h-4" />
                <span className="text-sm">Apps</span>
              </button>
            </nav>
          </div>

          <div className="absolute bottom-4 left-4">
            <button className="flex items-center gap-2 text-gray-400 hover:text-white transition-colors">
              <div className="w-8 h-8 rounded-lg bg-[#1a1a1a] flex items-center justify-center border border-[#2a2a2a]">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9.5 2C6.5 2 4 4.5 4 7.5c0 2.89 2.22 5.5 6.5 11 4.28-5.5 6.5-8.11 6.5-11 0-3-2.5-5.5-5.5-5.5zm0 7.5c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z"/>
                </svg>
              </div>
              <span className="text-sm">Discord</span>
            </button>
          </div>
        </aside>

        {/* Main Area */}
        <main className="flex-1 p-8">
          {/* Workspace Header */}
          <div className="mb-8">
            <h1 className="text-3xl mb-2">MASTER MIND's Workspace</h1>
            <p className="text-gray-400">Master your files and projects AI models below.</p>
          </div>

          {/* Workflow Library */}
          <section className="mb-12">
            <div className="flex items-center gap-6 mb-6">
              <button className="text-white border-b-2 border-purple-500 pb-2">
                Workflow Library
              </button>
              <button className="text-gray-400 pb-2 hover:text-white transition-colors">
                Tutorials
              </button>
            </div>

            <div className="grid grid-cols-4 gap-4">
              {workflowCards.map((card) => (
                <div
                  key={card.id}
                  className="group relative aspect-video rounded-xl overflow-hidden cursor-pointer bg-gradient-to-br bg-[#1a1a1a] border border-[#2a2a2a] hover:border-[#3a3a3a] transition-colors"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-black/60 to-black/40" />
                  <div className="absolute inset-0 flex items-end p-4">
                    <h3 className="text-white font-medium">{card.title}</h3>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* My Files */}
          <section>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl">My files</h2>
              <div className="flex items-center gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search"
                    className="bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg pl-10 pr-4 py-2 text-sm focus:border-[#3a3a3a]"
                  />
                </div>
                <div className="flex items-center gap-1 bg-[#1a1a1a] rounded-lg p-1 border border-[#2a2a2a]">
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded ${
                      viewMode === "list" ? "bg-[#2a2a2a]" : ""
                    }`}
                  >
                    <List className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded ${
                      viewMode === "grid" ? "bg-[#2a2a2a]" : ""
                    }`}
                  >
                    <Grid3x3 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-4">
              {myFiles.map((file) => (
                <div
                  key={file.id}
                  onClick={() => handleFileClick(file.id)}
                  className="group relative aspect-video rounded-xl overflow-hidden cursor-pointer bg-[#1a1a1a] border border-[#2a2a2a] hover:border-[#3a3a3a] transition-colors"
                >
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-12 h-12 rounded-full bg-[#2a2a2a] flex items-center justify-center">
                      <Sparkles className="w-6 h-6 text-gray-400" />
                    </div>
                  </div>
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
                    <h3 className="text-white font-medium mb-1">{file.name}</h3>
                    <p className="text-gray-400 text-xs">{file.lastEdited}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Footer */}
          <footer className="mt-16 text-center text-gray-500 text-xs">
            © 2025 Master Mind. All rights reserved.
          </footer>
        </main>
      </div>
    </div>
  );
}