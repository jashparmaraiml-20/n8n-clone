import { useState, useRef, useCallback, useEffect } from "react";
import { useParams, useSearchParams, useNavigate } from "react-router-dom";
import { useWorkflowStore } from "../../store/useWorkflowStore";
import { fetchTemplate } from "../../services/api";
import { executeWorkflow } from "../../services/workflowExecutor";

import {
  Sparkles,
  Home,
  Search,
  Image as ImageIcon,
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
  X,
  Download
} from "lucide-react";

interface Position {
  x: number;
  y: number;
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

  // Global Store State
  const nodes = useWorkflowStore((s) => s.nodes);
  const edges = useWorkflowStore((s) => s.edges);
  const addNode = useWorkflowStore((s) => s.addNode);
  const removeNode = useWorkflowStore((s) => s.removeNode);
  const updateNodeStatus = useWorkflowStore((s) => s.updateNodeStatus);
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData);
  const setNodes = useWorkflowStore((s) => s.setNodes);
  const onConnect = useWorkflowStore((s) => s.onConnect);
  const loadWorkflow = useWorkflowStore((s) => s.loadWorkflow);
  const isExecuting = useWorkflowStore((s) => s.isExecuting);
  const setIsExecuting = useWorkflowStore((s) => s.setIsExecuting);

  useEffect(() => {
    if (id && id !== 'new') {
      fetchTemplate(id).then(template => {
        // Map template nodes/edges to store format if needed, or pass directly if strictly typed
        // Assuming template.nodes and template.edges match store types
        loadWorkflow(template.nodes, template.edges, template.id, template.name);
      }).catch(err => {
        console.error("Failed to load workflow:", err);
        // Optional: navigate to 404 or show error
      });
    }
  }, [id, loadWorkflow]);

  // Local UI State
  const [draggedNode, setDraggedNode] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<Position>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Position>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Position>({ x: 0, y: 0 });
  const [draggingConnection, setDraggingConnection] = useState<DraggingConnection | null>(null);
  const [showNodeMenu, setShowNodeMenu] = useState(false);
  const [nodeMenuPosition, setNodeMenuPosition] = useState<Position>({ x: 0, y: 0 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<{ url: string; type: 'image' | 'video' } | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const nodeTypes = [
    { id: "media", name: "Media", icon: Square, color: "text-white" },
    { id: "text", name: "Text Input", icon: Type, color: "text-emerald-400" },
    { id: "image_generator", name: "Image Generator", icon: Sparkles, color: "text-blue-500" },
    { id: "video_generator", name: "Video Generator", icon: Video, color: "text-purple-500" },
    { id: "assistant", name: "Assistant", icon: MessageSquare, color: "text-cyan-400" }
  ];




  // Helper: Screen to World
  const screenToWorld = (x: number, y: number) => ({
    x: (x - pan.x) / zoom,
    y: (y - pan.y) / zoom
  });

  const handleNodeMouseDown = (e: React.MouseEvent, nodeId: string) => {
    if ((e.target as HTMLElement).closest('.node-action-button') || (e.target as HTMLElement).closest('select') || (e.target as HTMLElement).closest('input') || (e.target as HTMLElement).closest('textarea')) {
      return;
    }
    e.stopPropagation();
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    const worldMouse = screenToWorld(e.clientX, e.clientY);
    setDragOffset({
      x: worldMouse.x - node.position.x,
      y: worldMouse.y - node.position.y
    });
    setDraggedNode(nodeId);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0 || e.button === 1 || e.button === 2) {
      if ((e.target as HTMLElement).closest('select') || (e.target as HTMLElement).closest('input') || (e.target as HTMLElement).closest('textarea')) return;

      e.preventDefault();
      setIsPanning(true);
      // Pan logic remains in screen space for generic movement
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (draggedNode) {
      // Calculate new world position
      const worldX = (e.clientX - pan.x) / zoom;
      const worldY = (e.clientY - pan.y) / zoom;

      setNodes(nodes.map(node =>
        node.id === draggedNode
          ? { ...node, position: { x: worldX - dragOffset.x, y: worldY - dragOffset.y } }
          : node
      ));
    } else if (isPanning) {
      setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    } else if (draggingConnection) {
      const worldMouse = {
        x: (e.clientX - pan.x) / zoom,
        y: (e.clientY - pan.y) / zoom
      };
      setDraggingConnection(prev => prev ? {
        ...prev,
        toPos: worldMouse
      } : null);
    }
  }, [draggedNode, dragOffset, isPanning, panStart, draggingConnection, nodes, setNodes, pan, zoom]);

  const handleMouseUp = useCallback((e: MouseEvent) => {
    if (draggedNode) {
      setDraggedNode(null);
    } else if (isPanning) {
      setIsPanning(false);
    } else if (draggingConnection) {
      if (hoveredNodeId && hoveredNodeId !== draggingConnection.fromNodeId) {
        // Connect to existing node
        onConnect({
          source: draggingConnection.fromNodeId,
          target: hoveredNodeId,
          sourceHandle: 'output',
          targetHandle: 'input'
        });
        setDraggingConnection(null);
      } else if (hoveredNodeId === null) {
        // Dropped in empty space - Add Node logic using World Coordinates
        const worldMouse = {
          x: (e.clientX - pan.x) / zoom,
          y: (e.clientY - pan.y) / zoom
        };
        // ... logic to trigger adding node menu or auto-add
        // Ideally we open the menu at screen coordinates, but place node at world coordinates
        // For now, we clear connection. If we want "Drag to Add", we need to handle it here.

        // Re-enabling the "Drag to Add" feature:
        setShowNodeMenu(true);
        setNodeMenuPosition({ x: e.clientX, y: e.clientY }); // Menu is fixed UI, prefers screen coords
      } else {
        setDraggingConnection(null);
      }
    }
  }, [draggedNode, isPanning, draggingConnection, hoveredNodeId, onConnect, pan, zoom]);

  const handleAddNode = (type: string, fromConnection?: boolean) => {
    // Store addNode expects type and position
    // If adding from sidebar, we want center screen? Or random?
    // Since existing logic was random screen-ish, we stick to world random logic or context logic

    let pos;
    if (fromConnection && draggingConnection) {
      // toPos is already world space in new logic
      pos = { x: draggingConnection.toPos.x - 160, y: draggingConnection.toPos.y - 100 };
    } else {
      // Random scatter near center of view
      // View center in world space:
      // CenterScreen = (WinW/2, WinH/2)
      // WorldCenter = (CenterScreen - Pan) / Zoom
      // For robust "add anywhere", sticking to undefined (store handles random) is safe,
      // BUT store random is likely fixed range (250+rand). 
      // If user panned far away, store random might be off-screen.
      // Let's calculate visible center.
      if (canvasRef.current) {
        const rect = canvasRef.current.getBoundingClientRect();
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const worldCX = (centerX - pan.x) / zoom;
        const worldCY = (centerY - pan.y) / zoom;
        pos = { x: worldCX - 160 + (Math.random() * 40 - 20), y: worldCY - 100 + (Math.random() * 40 - 20) };
      } else {
        pos = undefined; // Fallback
      }
    }

    const newNodeId = addNode(type as any, pos);

    if (fromConnection && draggingConnection && newNodeId) {
      onConnect({
        source: draggingConnection.fromNodeId,
        target: newNodeId,
        sourceHandle: 'output',
        targetHandle: 'input'
      });
    }

    setDraggingConnection(null);
    setShowNodeMenu(false);
  };

  const handleStartConnection = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    const fromPos = {
      x: node.position.x + 320,
      y: node.position.y + 150
    };

    // Initial toPos is mouse world pos
    const worldMouse = screenToWorld(e.clientX, e.clientY);

    setDraggingConnection({
      fromNodeId: nodeId,
      fromPos,
      toPos: worldMouse
    });
  };

  const downloadMedia = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error("Download failed:", e);
      window.open(url, '_blank');
    }
  };

  const executeGraph = async () => {
    setIsExecuting(true);
    try {
      await executeWorkflow(nodes, edges, {
        onNodeStart: (id) => updateNodeStatus(id, 'running'),
        onNodeComplete: (id, output) => {
          updateNodeStatus(id, 'success');
          // Store output in node data if needed
          updateNodeData(id, { outputs: output }); // Store expects 'outputs'
        },
        onNodeError: (id, err) => updateNodeStatus(id, 'error', err),
        onComplete: () => setIsExecuting(false)
      });
    } catch (e) {
      console.error(e);
      setIsExecuting(false);
    }
  };

  const getCurvedPath = (from: Position, to: Position) => {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const offset = Math.min(distance * 0.5, 200);

    return `M ${from.x} ${from.y} C ${from.x} ${from.y + offset}, ${to.x} ${to.y - offset}, ${to.x} ${to.y}`;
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
      {/* ... Sidebar ... */}
      <aside className="w-12 border-r border-[#1a1a1a] flex flex-col items-center py-4 gap-4">
        {/* ... (sidebar content same) ... */}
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

          {nodeTypes.map(type => (
            <button
              key={type.id}
              onClick={() => handleAddNode(type.id)}
              className="w-8 h-8 rounded-lg hover:bg-[#1a1a1a] flex items-center justify-center transition-colors"
              title={`Add ${type.name}`}
            >
              <type.icon className={`w-5 h-5 ${type.color === 'text-white' ? 'text-gray-400' : type.color.replace('text-', 'text-')}`} />
            </button>
          ))}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* ... Header ... */}
        <header className="border-b border-[#1a1a1a] px-6 py-4 flex items-center justify-between">
          {/* ... header content ... */}
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-purple-500" />
            <span className="font-medium">{useWorkflowStore.getState().workspaceName}</span>
            <span className="text-gray-500 text-sm">Last saved recently</span>
          </div>
          <button
            onClick={executeGraph}
            disabled={isExecuting}
            className={`bg-white text-black px-4 py-2 rounded-lg flex items-center gap-2 hover:bg-gray-100 transition-colors ${isExecuting ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <span className="text-sm font-medium">{isExecuting ? 'Running...' : '▶'}</span>
            <span className="font-medium">{isExecuting ? 'Executing' : 'Run All Models'}</span>
          </button>
        </header>

        <main
          ref={canvasRef}
          className={`flex-1 relative bg-[#0a0a0a] overflow-hidden ${isPanning ? 'cursor-grabbing' : 'cursor-grab'}`}
          onMouseDown={handleCanvasMouseDown}
          onContextMenu={(e) => e.preventDefault()}
          onWheel={(e) => {
            // Add Zoom on Wheel
            const sensitivity = 0.001;
            const delta = -e.deltaY * sensitivity;
            const newZoom = Math.min(Math.max(zoom + delta, 0.1), 5);
            setZoom(newZoom);
          }}
        >
          {/* Grid background (Static pattern, moved by pan/zoom) */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(rgba(255, 255, 255, 0.03) 1px, transparent 1px),
                linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px)
              `,
              backgroundSize: `${40 * zoom}px ${40 * zoom}px`, // Grid scales with zoom
              backgroundPosition: `${pan.x}px ${pan.y}px`
            }}
          />

          {/* World Container - Applies Pan and Zoom to EVERYTHING */}
          <div
            className="absolute inset-0 w-full h-full pointer-events-none transform-origin-0-0"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0'
            }}
          >
            {/* Edges SVG */}
            <svg className="absolute inset-0 w-full h-full overflow-visible">
              {edges.map(edge => {
                const fromNode = nodes.find(n => n.id === edge.source);
                const toNode = nodes.find(n => n.id === edge.target);
                if (!fromNode || !toNode) return null;

                const fromPos = {
                  x: fromNode.position.x + 320,
                  y: fromNode.position.y + 150
                };

                const toPos = {
                  x: toNode.position.x, // Input at Left Center
                  y: toNode.position.y + 150
                };

                return (
                  <g key={edge.id}>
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
                      draggingConnection.fromPos,
                      draggingConnection.toPos
                    )}
                    stroke="white"
                    strokeWidth="2"
                    fill="none"
                    strokeDasharray="5,5"
                  />
                </g>
              )}
            </svg>

            {/* Nodes */}
            {nodes.map((node) => (
              <div
                key={node.id}
                className="absolute cursor-move pointer-events-auto"
                style={{
                  left: node.position.x,
                  top: node.position.y,
                  // transform: `scale(${zoom})` // REMOVED - handled by container
                }}
                onMouseDown={(e) => handleNodeMouseDown(e, node.id)}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
              >
                <div className={`w-80 bg-[#1a1a1a] border rounded-xl overflow-hidden shadow-2xl ${node.data.status === 'running' ? 'border-purple-500' : 'border-[#2a2a2a]'}`}>
                  {/* Node Header */}
                  <div className="px-3 py-2 border-b border-[#2a2a2a] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400">{node.data.label}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => removeNode(node.id)}
                        className="node-action-button text-gray-400 hover:text-red-500 p-1 rounded hover:bg-[#2a2a2a] transition-colors"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Model Selector (New Feature) */}
                  {(node.data.nodeType === 'image_generator' || node.data.nodeType === 'video_generator') && (
                    <div className="px-3 py-2 border-b border-[#2a2a2a]">
                      <select
                        className="w-full bg-[#0a0a0a] text-xs text-gray-300 border border-[#2a2a2a] rounded px-2 py-1 focus:outline-none focus:border-purple-500"
                        value={node.data.settings?.model || (node.data.nodeType === 'image_generator' ? 'gemini-3-pro-image' : 'veo-3.1-generate-preview')}
                        onChange={(e) => updateNodeData(node.id, { settings: { ...node.data.settings, model: e.target.value } })}
                        onMouseDown={(e) => e.stopPropagation()}
                      >
                        {node.data.nodeType === 'image_generator' ? (
                          <>
                            <option value="gemini-3-pro-image">Gemini 3 Pro Image</option>
                            <option value="gemini-3.1-flash-image">Gemini 3.1 Flash Image</option>
                          </>
                        ) : (
                          <>
                            <option value="veo-3.1-generate-preview">Veo 3.1</option>
                            <option value="veo-3.1-fast-generate-preview">Veo 3.1 Fast</option>
                            <option value="veo-3.1-lite-generate-preview">Veo 3.1 Lite</option>
                          </>
                        )}
                      </select>
                    </div>
                  )}

                  {/* Node Content */}
                  <div className="aspect-video bg-[#252525] flex items-center justify-center relative">
                    {node.data.status === 'running' ? (
                      <div className="text-center">
                        <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                        <span className="text-white text-sm">Generating...</span>
                      </div>
                    ) : node.data.nodeType === 'assistant' ? (
                      <div className="w-full h-full flex flex-col p-2 gap-2">
                        {/* Role Selector */}
                        <div className="border-b border-[#333] pb-2">
                          <label className="text-[10px] text-gray-500 block mb-1">Assistant Role</label>
                          <select
                            className="w-full bg-[#1a1a1a] text-xs text-gray-300 border border-[#333] rounded px-2 py-1 focus:outline-none focus:border-purple-500"
                            value={node.data.settings?.role || 'general'}
                            onChange={(e) => updateNodeData(node.id, { settings: { ...node.data.settings, role: e.target.value } })}
                            onMouseDown={(e) => e.stopPropagation()}
                          >
                            <option value="general">General Assistant</option>
                            <option value="image_prompt">Image Prompt Engineer</option>
                            <option value="video_prompt">Video Prompt Engineer</option>
                            <option value="custom">Custom Engineer</option>
                          </select>
                        </div>

                        {/* Custom System Prompt (Only if Custom role selected) */}
                        {node.data.settings?.role === 'custom' && (
                          <div className="h-1/3 min-h-[50px] border-b border-[#333] pb-2">
                            <span className="text-[10px] text-gray-500 mb-1 block">System Instructions</span>
                            <textarea
                              placeholder="You are a helpful assistant..."
                              value={node.data.settings?.systemPrompt || ""}
                              onChange={(e) => updateNodeData(node.id, { settings: { ...node.data.settings, systemPrompt: e.target.value } })}
                              className="w-full h-full bg-[#1a1a1a] text-gray-300 text-xs p-2 rounded resize-none focus:outline-none focus:border-purple-500 border border-transparent"
                              onMouseDown={(e) => e.stopPropagation()}
                            />
                          </div>
                        )}

                        {/* User Input / Response */}
                        <div className="flex-1 min-h-0 flex flex-col gap-1">
                          <div className="flex-1 min-h-0">
                            <span className="text-[10px] text-gray-500 mb-1 block">User Prompt</span>
                            <textarea
                              placeholder="Enter your request..."
                              value={node.data.settings?.prompt || ""}
                              onChange={(e) => updateNodeData(node.id, { settings: { ...node.data.settings, prompt: e.target.value } })}
                              className="w-full h-full bg-[#1a1a1a] text-gray-300 text-xs p-2 rounded resize-none focus:outline-none focus:border-purple-500 border border-transparent"
                              onMouseDown={(e) => e.stopPropagation()}
                            />
                          </div>
                          
                          {node.data.outputs?.text && (
                            <div className="flex-1 min-h-0 flex flex-col pt-1 border-t border-[#333]">
                              <span className="text-[10px] text-purple-400 mb-1 block">AI Response (Enhanced Prompt)</span>
                              <div className="flex-1 overflow-y-auto bg-[#0a0a0a] p-2 rounded text-[11px] text-gray-300 whitespace-pre-wrap border border-purple-500/20">
                                {node.data.outputs.text}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : node.data.nodeType === 'media' ? (
                      <div className="w-full h-full flex flex-col p-2 gap-2">
                        {/* Media Display */}
                        {node.data.inputs?.mediaUrl ? (
                          <div className="relative flex-1 min-h-0 bg-[#0a0a0a] rounded border border-[#333] overflow-hidden group">
                            {node.data.inputs.mediaUrl.match(/\.(mp4|webm|mov)$/i) ? (
                              <video 
                                src={node.data.inputs.mediaUrl} 
                                className="w-full h-full object-contain cursor-pointer" 
                                onClick={() => setSelectedMedia({ url: node.data.inputs.mediaUrl, type: 'video' })}
                              />
                            ) : (
                              <img 
                                src={node.data.inputs.mediaUrl} 
                                className="w-full h-full object-contain cursor-pointer" 
                                alt="Media" 
                                onClick={() => setSelectedMedia({ url: node.data.inputs.mediaUrl, type: 'image' })}
                              />
                            )}
                            <button
                              onClick={() => updateNodeData(node.id, { inputs: { ...node.data.inputs, mediaUrl: '' } })}
                              className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500/50"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <div
                            className="flex-1 border-2 border-dashed border-[#333] rounded flex flex-col items-center justify-center cursor-pointer hover:border-purple-500 transition-colors"
                            onClick={() => {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = 'image/*,video/*';
                              input.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file) {
                                  const url = URL.createObjectURL(file);
                                  updateNodeData(node.id, { inputs: { ...node.data.inputs, mediaUrl: url } });
                                }
                              };
                              input.click();
                            }}
                          >
                            <div className="w-8 h-8 rounded-full bg-[#1a1a1a] flex items-center justify-center mb-2">
                              <Plus className="w-4 h-4 text-gray-400" />
                            </div>
                            <span className="text-xs text-gray-400">Upload Media</span>
                            <span className="text-[10px] text-gray-600 mt-1">System only</span>
                          </div>
                        )}

                        {/* Instructions / System Prompt Override */}
                        <div className="h-1/3 min-h-[60px] border-t border-[#333] pt-2">
                          <span className="text-[10px] text-gray-500 mb-1 block">Instructions (Optional)</span>
                          <textarea
                            placeholder="Describe how to use this media..."
                            value={node.data.inputs?.prompt || ""}
                            onChange={(e) => updateNodeData(node.id, { inputs: { ...node.data.inputs, prompt: e.target.value } })}
                            className="w-full h-full bg-[#1a1a1a] text-gray-300 text-xs p-2 rounded resize-none focus:outline-none focus:border-purple-500 border border-transparent"
                            onMouseDown={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                    ) : node.data.outputs?.imageUrl ? (
                      <img 
                        src={node.data.outputs.imageUrl} 
                        className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity" 
                        onClick={() => setSelectedMedia({ url: node.data.outputs.imageUrl, type: 'image' })}
                      />
                    ) : node.data.outputs?.videoUrl ? (
                      <video 
                        src={node.data.outputs.videoUrl} 
                        className="w-full h-full object-cover cursor-pointer hover:opacity-90 transition-opacity" 
                        onClick={() => setSelectedMedia({ url: node.data.outputs.videoUrl, type: 'video' })}
                      />
                    ) : (
                      <textarea
                        placeholder="Enter prompt..."
                        defaultValue={node.data.settings?.prompt || ""}
                        onChange={(e) => updateNodeData(node.id, { settings: { ...node.data.settings, prompt: e.target.value } })}
                        className="w-full h-full bg-transparent text-gray-300 text-sm p-4 resize-none focus:outline-none"
                        onMouseDown={(e) => e.stopPropagation()}
                      />
                    )}

                    {/* Add Connection Button */}
                    <button
                      onMouseDown={(e) => handleStartConnection(e, node.id)}
                      className="node-action-button absolute bottom-2 right-2 w-6 h-6 bg-white rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors shadow-lg"
                    >
                      <Plus className="w-4 h-4 text-black" />
                    </button>
                  </div>

                  {/* Node Controls */}
                  <div className="p-3 border-t border-[#2a2a2a]">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-500">{node.data.status}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Node Type Selection Menu */}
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
              <div className="space-y-1">
                {nodeTypes.map((nt) => (
                  <button
                    key={nt.id}
                    onClick={() => handleAddNode(nt.id as any, true)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#2a2a2a] transition-colors text-left"
                  >
                    <nt.icon className={`w-4 h-4 ${nt.color}`} />
                    <span className="text-sm text-white">{nt.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

        </main>
      </div>

      {/* Lightbox Modal */}
      {selectedMedia && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/90 backdrop-blur-sm p-8" onClick={() => setSelectedMedia(null)}>
          <div className="relative max-w-7xl max-h-full flex flex-col items-center gap-4" onClick={e => e.stopPropagation()}>
            {selectedMedia.type === 'image' ? (
              <img src={selectedMedia.url} className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl" alt="Preview" />
            ) : (
              <video src={selectedMedia.url} controls autoPlay className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl" />
            )}
            
            <div className="flex items-center gap-4">
              <button
                onClick={() => downloadMedia(selectedMedia.url, `pletorai-${Date.now()}.${selectedMedia.type === 'image' ? 'png' : 'mp4'}`)}
                className="bg-white text-black px-6 py-2 rounded-full font-medium flex items-center gap-2 hover:bg-gray-200 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>
              <button
                onClick={() => setSelectedMedia(null)}
                className="bg-white/10 text-white px-6 py-2 rounded-full font-medium hover:bg-white/20 transition-colors"
              >
                Close
              </button>
            </div>

            <button
              onClick={() => setSelectedMedia(null)}
              className="absolute -top-12 right-0 p-2 text-white/50 hover:text-white transition-colors"
            >
              <X className="w-8 h-8" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
