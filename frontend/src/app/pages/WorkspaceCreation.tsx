import { useNavigate, useParams } from "react-router";
import { 
  Sparkles,
  Image,
  Type,
  Video,
  Home,
  Search,
  ImageIcon,
  VideoIcon,
  Palette,
  MessageSquare,
  Square
} from "lucide-react";

export function WorkspaceCreation() {
  const navigate = useNavigate();
  const { id } = useParams();

  const nodeTypes = [
    {
      id: "media",
      name: "Media",
      icon: Square,
      color: "text-white"
    },
    {
      id: "text",
      name: "Text",
      icon: MessageSquare,
      color: "text-emerald-400"
    },
    {
      id: "image-generator",
      name: "Image Generator",
      icon: Sparkles,
      color: "text-blue-500"
    },
    {
      id: "video-generator",
      name: "Video Generator",
      icon: Video,
      color: "text-purple-500"
    },
    {
      id: "assistant",
      name: "Assistant",
      icon: Sparkles,
      color: "text-cyan-400"
    }
  ];

  const handleNodeSelect = (nodeId: string) => {
    navigate(`/workspace/${id}/canvas?node=${nodeId}`);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white flex">
      {/* Left Sidebar */}
      <aside className="w-12 border-r border-[#1a1a1a] flex flex-col items-center py-4 gap-4">
        <button 
          onClick={() => navigate("/")}
          className="w-8 h-8 rounded-lg bg-white flex items-center justify-center hover:bg-gray-100 transition-colors"
        >
          <Sparkles className="w-5 h-5 text-black" />
        </button>
        
        <div className="flex-1 flex flex-col gap-3 mt-4">
          <button 
            onClick={() => navigate("/")}
            className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors"
          >
            <Home className="w-5 h-5 text-gray-400" />
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors">
            <Search className="w-5 h-5 text-gray-400" />
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors">
            <Image className="w-5 h-5 text-gray-400" />
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors">
            <Video className="w-5 h-5 text-gray-400" />
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors">
            <Palette className="w-5 h-5 text-gray-400" />
          </button>
          <button className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors">
            <MessageSquare className="w-5 h-5 text-gray-400" />
          </button>
          <button className="w-8 h-8 rounded-lg bg-[#1a1a1a] flex items-center justify-center">
            <Type className="w-5 h-5 text-white" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <header className="border-b border-[#1a1a1a] px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-purple-500" />
            <span className="font-medium">Untitled Workspace</span>
            <span className="text-gray-500 text-sm">Last saved 2m ago</span>
          </div>
          <button className="bg-white text-black px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition-colors">
            <span className="text-sm font-medium">▶</span>
            <span className="font-medium">Run All Models</span>
          </button>
        </header>

        {/* Canvas Area */}
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-4xl px-8">
            <h1 className="text-5xl font-medium mb-4">Your space is ready</h1>
            <p className="text-gray-400 text-lg mb-12">Choose your first node and start creating</p>

            <div className="flex items-center justify-center gap-6">
              {nodeTypes.map((node) => {
                const Icon = node.icon;
                return (
                  <button
                    key={node.id}
                    onClick={() => handleNodeSelect(node.id)}
                    className="group relative w-32 h-36 rounded-2xl bg-[#1a1a1a] border border-transparent hover:border-[#3a3a3a] transition-all hover:scale-105"
                  >
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                      <div className={`w-12 h-12 rounded-lg bg-[#0a0a0a] flex items-center justify-center`}>
                        <Icon className={`w-6 h-6 ${node.color}`} />
                      </div>
                      <span className="text-white font-medium text-sm">{node.name}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}