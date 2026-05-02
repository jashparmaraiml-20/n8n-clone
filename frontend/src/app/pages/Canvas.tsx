import { useState, useRef, useCallback, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router";
import { 
  Sparkles,
  Home,
  Search,
  Image,
  Video,
  Palette,
  MessageSquare,
  Plus,
  Settings,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Type,
  Square,
  Copy,
  Trash2,
  X
} from "lucide-react";

interface Position {
  x: number;
  y: number;
}

interface Node {
  id: string;
  type: string;
  position: Position;
  data: {
    label: string;
    prompt?: string;
    status?: string;
    settings?: {
      model: string;
      ratio: string;
      count: string;
    };
  };
}

interface Connection {
  id: string;
  from: string;
  to: string;
}

interface DraggingConnection {
  fromNodeId: string;
  fromPos: Position;
  toPos: Position;
}

export function Canvas() {
  const navigate = useNavigate();
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const nodeType = searchParams.get("node");

  const [nodes, setNodes] = useState<Node[]>([
    {
      id: "node-1",
      type: "text-input",
      position: { x: 100, y: 150 },
      data: {
        label: "Text Input",
        prompt: "Create a image of Dog dancing",
        settings: {
          model: "Seedream 4 4K",
          ratio: "1:1",
          count: "1"
        }
      }
    },
    {
      id: "node-2",
      type: "image-generator",
      position: { x: 500, y: 350 },
      data: {
        label: "Image Generator",
        status: "Image Generating...",
        settings: {
          model: "Seedream 4 4K",
          ratio: "1:1",
          count: "1"
        }
      }
    }
  ]);

  const [connections, setConnections] = useState<Connection[]>([
    { id: "conn-1", from: "node-1", to: "node-2" }
  ]);

  const [draggedNode, setDraggedNode] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<Position>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Position>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Position>({ x: 0, y: 0 });
  const [draggingConnection, setDraggingConnection] = useState<DraggingConnection | null>(null);
  const [showNodeMenu, setShowNodeMenu] = useState(false);
  const [nodeMenuPosition, setNodeMenuPosition] = useState<Position>({ x: 0, y: 0 });
  const canvasRef = useRef<HTMLDivElement>(null);

  const nodeTypes = [
    { id: "media", name: "Media", icon: Square, color: "text-white" },
    { id: "text-input", name: "Text Input", icon: Type, color: "text-emerald-400" },
    { id: "image-generator", name: "Image Generator", icon: Sparkles, color: "text-blue-500" },
    { id: "video-generator", name: "Video Generator", icon: Video, color: "text-purple-500" },
    { id: "assistant", name: "Assistant", icon: MessageSquare, color: "text-cyan-400" }
  ];

  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    if ((e.target as HTMLElement).closest('.node-action-button')) {
      return;
    }
    e.stopPropagation();
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    setDragOffset({
      x: e.clientX - node.position.x,
      y: e.clientY - node.position.y
    });
    setDraggedNode(nodeId);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.button === 1 || e.button === 2 || (e.button === 0 && e.shiftKey)) {
      e.preventDefault();
      setIsPanning(true);
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (draggedNode) {
      setNodes(prev => prev.map(node => 
        node.id === draggedNode
          ? { ...node, position: { x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y } }
          : node
      ));
    } else if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    } else if (draggingConnection) {
      setDraggingConnection(prev => prev ? {
        ...prev,
        toPos: { x: e.clientX, y: e.clientY }
      } : null);
    }
  }, [draggedNode, dragOffset, isPanning, panStart, draggingConnection]);

  const handleMouseUp = useCallback((e: MouseEvent) => {
    if (draggedNode) {
      setDraggedNode(null);
    } else if (isPanning) {
      setIsPanning(false);
    } else if (draggingConnection) {
      setShowNodeMenu(true);
      setNodeMenuPosition({ x: e.clientX, y: e.clientY });
    }
  }, [draggedNode, isPanning, draggingConnection]);

  const handleAddNode = (type: string, fromConnection?: boolean) => {
    const newNode: Node = {
      id: `node-${Date.now()}`,
      type,
      position: fromConnection && draggingConnection 
        ? { x: draggingConnection.toPos.x - 160, y: draggingConnection.toPos.y - 100 }
        : { x: 300, y: 200 },
      data: {
        label: nodeTypes.find(nt => nt.id === type)?.name || type,
        settings: {
          model: "Seedream 4 4K",
          ratio: "1:1",
          count: "1"
        }
      }
    };
    setNodes(prev => [...prev, newNode]);

    if (fromConnection && draggingConnection) {
      const newConnection: Connection = {
        id: `conn-${Date.now()}`,
        from: draggingConnection.fromNodeId,
        to: newNode.id
      };
      setConnections(prev => [...prev, newConnection]);
    }

    setDraggingConnection(null);
    setShowNodeMenu(false);
  };

  const handleDuplicateNode = (nodeId: string) => {
    const nodeToDuplicate = nodes.find(n => n.id === nodeId);
    if (!nodeToDuplicate) return;

    const newNode: Node = {
      ...nodeToDuplicate,
      id: `node-${Date.now()}`,
      position: {
        x: nodeToDuplicate.position.x + 50,
        y: nodeToDuplicate.position.y + 50
      }
    };
    setNodes(prev => [...prev, newNode]);
  };

  const handleDeleteNode = (nodeId: string) => {
    setNodes(prev => prev.filter(n => n.id !== nodeId));
    setConnections(prev => prev.filter(c => c.from !== nodeId && c.to !== nodeId));
  };

  const handleStartConnection = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    const fromPos = {
      x: node.position.x + 320,
      y: node.position.y + 150
    };

    setDraggingConnection({
      fromNodeId: nodeId,
      fromPos,
      toPos: { x: e.clientX, y: e.clientY }
    });
  };

  const getCurvedPath = (from: Position, to: Position) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const offset = Math.min(distance * 0.5, 200);
    
    return `M ${from.x} ${from.y} C ${from.x} ${from.y + offset}, ${to.x} ${to.y - offset}, ${to.x} ${to.y}`;
  };

  const handleRunNode = (nodeId: string) => {
    setNodes(prev => prev.map(node =>
      node.id === nodeId
        ? { ...node, data: { ...node.data, status: "Generating..." } }
        : node
    ));

    setTimeout(() => {
      setNodes(prev => prev.map(node =>
        node.id === nodeId
          ? { ...node, data: { ...node.data, status: "Complete" } }
          : node
      ));
    }, 2000);
  };

  const handleRunAll = () => {
    nodes.forEach(node => handleRunNode(node.id));
  };

  useEffect(() => {
    if (draggedNode || isPanning || draggingConnection) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [draggedNode, isPanning, draggingConnection, handleMouseMove, handleMouseUp]);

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
          <button 
            onClick={() => handleAddNode("media")}
            className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors"
            title="Add Media Node"
          >
            <Image className="w-5 h-5 text-gray-400" />
          </button>
          <button 
            onClick={() => handleAddNode("video-generator")}
            className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors"
            title="Add Video Node"
          >
            <Video className="w-5 h-5 text-gray-400" />
          </button>
          <button 
            onClick={() => handleAddNode("image-generator")}
            className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors"
            title="Add Image Node"
          >
            <Palette className="w-5 h-5 text-gray-400" />
          </button>
          <button 
            onClick={() => handleAddNode("assistant")}
            className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors"
            title="Add Assistant Node"
          >
            <MessageSquare className="w-5 h-5 text-gray-400" />
          </button>
          <button 
            onClick={() => handleAddNode("text-input")}
            className="w-8 h-8 rounded-lg bg-[#1a1a1a] flex items-center justify-center"
            title="Add Text Node"
          >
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
          <button 
            onClick={handleRunAll}
            className="bg-white text-black px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition-colors"
          >
            <span className="text-sm font-medium">▶</span>
            <span className="font-medium">Run All Models</span>
          </button>
        </header>

        {/* Canvas Area */}
        <main 
          ref={canvasRef}
          className="flex-1 relative bg-[#0a0a0a] overflow-hidden cursor-grab active:cursor-grabbing"
          onMouseDown={handleCanvasMouseDown}
          onContextMenu={(e) => e.preventDefault()}
        >
          {/* Grid background */}
          <div 
            className="absolute inset-0 pointer-events-none" 
            style={{
              backgroundImage: `
                linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)
              `,
              backgroundSize: '40px 40px',
              backgroundPosition: `${pan.x}px ${pan.y}px`
            }}
          />

          {/* SVG for connections */}
          <svg 
            className="absolute inset-0 w-full h-full pointer-events-none" 
            style={{ zIndex: 1, transform: `translate(${pan.x}px, ${pan.y}px)` }}
          >
            {connections.map(conn => {
              const fromNode = nodes.find(n => n.id === conn.from);
              const toNode = nodes.find(n => n.id === conn.to);
              if (!fromNode || !toNode) return null;

              const fromPos = { 
                x: fromNode.position.x + 320, 
                y: fromNode.position.y + 150 
              };
              const toPos = { 
                x: toNode.position.x + 160, 
                y: toNode.position.y 
              };

              return (
                <g key={conn.id}>
                  <path
                    d={getCurvedPath(fromPos, toPos)}
                    stroke="white"
                    strokeWidth="2"
                    fill="none"
                  />
                  <circle cx={fromPos.x} cy={fromPos.y} r="6" fill="#0a0a0a" stroke="white" strokeWidth="2" />
                  <circle cx={toPos.x} cy={toPos.y} r="6" fill="#0a0a0a" stroke="white" strokeWidth="2" />
                </g>
              );
            })}

            {/* Dragging connection */}
            {draggingConnection && (
              <g>
                <path
                  d={getCurvedPath(
                    { x: draggingConnection.fromPos.x + pan.x, y: draggingConnection.fromPos.y + pan.y },
                    draggingConnection.toPos
                  )}
                  stroke="white"
                  strokeWidth="2"
                  fill="none"
                  strokeDasharray="5,5"
                />
                <circle 
                  cx={draggingConnection.fromPos.x + pan.x} 
                  cy={draggingConnection.fromPos.y + pan.y} 
                  r="6" 
                  fill="#0a0a0a" 
                  stroke="white" 
                  strokeWidth="2" 
                />
                <circle 
                  cx={draggingConnection.toPos.x} 
                  cy={draggingConnection.toPos.y} 
                  r="6" 
                  fill="#0a0a0a" 
                  stroke="white" 
                  strokeWidth="2" 
                />
              </g>
            )}
          </svg>

          {/* Nodes */}
          <div 
            className="absolute inset-0 pointer-events-none" 
            style={{ zIndex: 2, transform: `translate(${pan.x}px, ${pan.y}px)` }}
          >
            {nodes.map((node) => (
              <div
                key={node.id}
                className="absolute cursor-move pointer-events-auto"
                style={{
                  left: node.position.x,
                  top: node.position.y,
                  transform: `scale(${zoom})`
                }}
                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
              >
                <div className="w-80 bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl overflow-hidden shadow-2xl">
                  {/* Node Header */}
                  <div className="px-3 py-2 border-b border-[#2a2a2a] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-gray-600" />
                      <span className="text-xs text-gray-400">{node.data.label}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => handleDuplicateNode(node.id)}
                        className="node-action-button text-gray-400 hover:text-white p-1 rounded hover:bg-[#2a2a2a] transition-colors"
                        title="Duplicate"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button 
                        onClick={() => handleDeleteNode(node.id)}
                        className="node-action-button text-gray-400 hover:text-red-500 p-1 rounded hover:bg-[#2a2a2a] transition-colors"
                        title="Delete"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <button className="node-action-button text-gray-400 hover:text-white p-1">
                        <Settings className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Node Content */}
                  <div className="aspect-video bg-[#252525] flex items-center justify-center relative">
                    {node.data.status ? (
                      <div className="text-center">
                        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                        <span className="text-white text-sm">{node.data.status}</span>
                      </div>
                    ) : (
                      <textarea
                        placeholder={node.type === "text-input" ? "Enter your prompt..." : "Describe the image you want to generate..."}
                        defaultValue={node.data.prompt || ""}
                        className="w-full h-full bg-transparent text-gray-300 text-sm p-4 resize-none"
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                      />
                    )}
                    {/* Add Connection Button */}
                    <button
                      onMouseDown={(e) => handleStartConnection(e, node.id)}
                      className="node-action-button absolute bottom-2 right-2 w-6 h-6 bg-white rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors shadow-lg"
                      title="Add Connection"
                    >
                      <Plus className="w-4 h-4 text-black" />
                    </button>
                  </div>

                  {/* Node Controls */}
                  <div className="p-3 border-t border-[#2a2a2a]">
                    <div className="flex items-center gap-2">
                      <button className="node-action-button flex-1 bg-[#252525] text-white text-xs px-3 py-2 rounded-lg flex items-center justify-between hover:bg-[#2a2a2a] transition-colors">
                        <span>{node.data.settings?.model || "Seedream 4 4K"}</span>
                        <span className="text-gray-500">▼</span>
                      </button>
                      <button className="node-action-button bg-[#252525] text-white text-xs px-3 py-2 rounded-lg flex items-center gap-2 hover:bg-[#2a2a2a] transition-colors">
                        <span>{node.data.settings?.ratio || "1:1"}</span>
                        <span className="text-gray-500">▼</span>
                      </button>
                      <button className="node-action-button bg-[#252525] text-white text-xs px-3 py-2 rounded-lg flex items-center gap-2 hover:bg-[#2a2a2a] transition-colors">
                        <span>{node.data.settings?.count || "1"}</span>
                        <Plus className="w-3 h-3" />
                      </button>
                      <button className="node-action-button bg-[#252525] text-white w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[#2a2a2a] transition-colors">
                        <Settings className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRunNode(node.id);
                        }}
                        className="node-action-button bg-white text-black w-8 h-8 rounded-lg flex items-center justify-center hover:bg-gray-100 transition-colors"
                      >
                        <span className="text-sm font-bold">▶</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Node Type Selection Menu */}
          {showNodeMenu && (
            <div 
              className="absolute bg-[#1a1a1a] border border-[#2a2a2a] rounded-xl shadow-2xl p-2"
              style={{ 
                left: nodeMenuPosition.x, 
                top: nodeMenuPosition.y,
                zIndex: 100 
              }}
            >
              <div className="flex items-center justify-between px-2 py-1 mb-2 border-b border-[#2a2a2a]">
                <span className="text-xs font-medium text-gray-400">Add Node</span>
                <button 
                  onClick={() => {
                    setShowNodeMenu(false);
                    setDraggingConnection(null);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="space-y-1">
                {nodeTypes.map((nodeType) => {
                  const Icon = nodeType.icon;
                  return (
                    <button
                      key={nodeType.id}
                      onClick={() => handleAddNode(nodeType.id, true)}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#2a2a2a] transition-colors text-left"
                    >
                      <Icon className={`w-4 h-4 ${nodeType.color}`} />
                      <span className="text-sm text-white">{nodeType.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mini Map */}
          <div className="absolute top-4 right-4 w-48 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-4" style={{ zIndex: 3 }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium">Mini Map</span>
              <button className="text-gray-400 hover:text-white">
                <Maximize2 className="w-3 h-3" />
              </button>
            </div>
            <div className="aspect-video bg-[#0a0a0a] rounded border border-[#2a2a2a] relative">
              {nodes.map((node, idx) => (
                <div
                  key={node.id}
                  className={`absolute w-8 h-6 rounded-sm ${
                    idx === 0 ? "border-2 border-purple-500" : "border border-gray-600"
                  }`}
                  style={{
                    left: `${(node.position.x / 1200) * 100}%`,
                    top: `${(node.position.y / 800) * 100}%`
                  }}
                />
              ))}
            </div>
          </div>

          {/* Zoom Controls */}
          <div className="absolute bottom-4 right-4 flex flex-col gap-2 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg p-2" style={{ zIndex: 3 }}>
            <button 
              onClick={() => setZoom(prev => Math.min(prev + 0.1, 2))}
              className="w-8 h-8 rounded-lg hover:bg-[#2a2a2a] flex items-center justify-center transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setZoom(prev => Math.max(prev - 0.1, 0.5))}
              className="w-8 h-8 rounded-lg hover:bg-[#2a2a2a] flex items-center justify-center transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button 
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="w-8 h-8 rounded-lg hover:bg-[#2a2a2a] flex items-center justify-center transition-colors text-xs"
              title="Reset View"
            >
              1:1
            </button>
          </div>

          {/* Canvas Instructions */}
          <div className="absolute bottom-4 left-4 bg-[#1a1a1a] border border-[#2a2a2a] rounded-lg px-4 py-2" style={{ zIndex: 3 }}>
            <p className="text-xs text-gray-400">
              <span className="text-white font-medium">Shift + Drag</span> or <span className="text-white font-medium">Middle Click</span> to pan canvas
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
