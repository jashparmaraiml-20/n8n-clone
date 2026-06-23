import { create } from 'zustand';
import {
    applyNodeChanges,
    applyEdgeChanges,
    addEdge,
} from '@xyflow/react';
import type {
    Node,
    Edge,
    OnNodesChange,
    OnEdgesChange,
    OnConnect,
    Connection,
} from '@xyflow/react';

export type NodeStatus = 'idle' | 'running' | 'success' | 'error';

export interface WorkflowNodeData {
    label: string;
    nodeType: 'media' | 'text' | 'image_generator' | 'video_generator' | 'assistant';
    inputs: Record<string, any>;
    outputs: Record<string, any>;
    settings: Record<string, any>;
    status: NodeStatus;
    error?: string;
    [key: string]: unknown;
}

interface WorkflowStore {
    nodes: Node<WorkflowNodeData>[];
    edges: Edge[];
    templateId: string | null;
    workspaceName: string;
    lastSaved: Date | null;
    isExecuting: boolean;
    selectedNodeId: string | null;

    setNodes: (nodes: Node<WorkflowNodeData>[]) => void;
    setEdges: (edges: Edge[]) => void;
    onNodesChange: OnNodesChange;
    onEdgesChange: OnEdgesChange;
    onConnect: OnConnect;
    setTemplateId: (id: string | null) => void;
    setWorkspaceName: (name: string) => void;
    setLastSaved: (date: Date) => void;
    setIsExecuting: (val: boolean) => void;
    setSelectedNodeId: (id: string | null) => void;

    addNode: (type: WorkflowNodeData['nodeType'], position?: { x: number; y: number }) => string;
    removeNode: (id: string) => void;
    removeEdge: (id: string) => void;
    updateNodeData: (nodeId: string, data: Partial<WorkflowNodeData>) => void;
    updateNodeStatus: (nodeId: string, status: NodeStatus, error?: string) => void;
    clearCanvas: () => void;
    loadWorkflow: (nodes: Node<WorkflowNodeData>[], edges: Edge[], templateId: string, name: string) => void;
}

let nodeIdCounter = 0;

const nodeDefaults: Record<string, Partial<WorkflowNodeData>> = {
    media: { label: 'Media', settings: {} },
    text: { label: 'Text Generator', settings: { model: 'gemini-2.5-flash', temperature: 0.7, maxTokens: 1024 } },
    image_generator: { label: 'Image Generator', settings: { width: 512, height: 512, style: 'photorealistic', negativePrompt: '', model: 'gemini-3-pro-image', ratio: '1:1', count: '1' } },
    video_generator: { label: 'Video Generator', settings: { duration: 8, resolution: '720p', fps: 24, model: 'veo-3.1-generate-preview' } },
    assistant: { label: 'Assistant', settings: {} }
};

export const useWorkflowStore = create<WorkflowStore>((set) => ({
    nodes: [],
    edges: [],
    templateId: null,
    workspaceName: 'Untitled Workspace',
    lastSaved: null,
    isExecuting: false,
    selectedNodeId: null,

    setNodes: (nodes) => set({ nodes }),
    setEdges: (edges) => set({ edges }),
    onNodesChange: (changes) => set((s) => ({ nodes: applyNodeChanges(changes, s.nodes) as Node<WorkflowNodeData>[] })),
    onEdgesChange: (changes) => set((s) => ({ edges: applyEdgeChanges(changes, s.edges) })),
    onConnect: (connection: Connection) => set((s) => ({ edges: addEdge({ ...connection, animated: true, style: { stroke: '#5b7aff', strokeWidth: 2 } }, s.edges) })),
    setTemplateId: (templateId) => set({ templateId }),
    setWorkspaceName: (workspaceName) => set({ workspaceName }),
    setLastSaved: (lastSaved) => set({ lastSaved }),
    setIsExecuting: (isExecuting) => set({ isExecuting }),
    setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),

    addNode: (type, position) => {
        const id = `node_${++nodeIdCounter}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const defaults = nodeDefaults[type] || {};
        const newNode: Node<WorkflowNodeData> = {
            id,
            type: type, // React Flow type, also serves as Canvas type if aligned
            position: position || { x: 250 + Math.random() * 200, y: 200 + Math.random() * 100 },
            data: {
                label: defaults.label || type,
                nodeType: type,
                inputs: {},
                outputs: {},
                settings: defaults.settings || {},
                status: 'idle',
                ...defaults
            }
        };
        set((s) => ({ nodes: [...s.nodes, newNode] }));
        return id;
    },

    removeNode: (id) => {
        set((s) => ({
            nodes: s.nodes.filter((n) => n.id !== id),
            edges: s.edges.filter((e) => e.source !== id && e.target !== id)
        }));
    },

    removeEdge: (id) => {
        set((s) => ({ edges: s.edges.filter((e) => e.id !== id) }));
    },

    updateNodeData: (nodeId, data) => {
        set((s) => ({
            nodes: s.nodes.map((n) =>
                n.id === nodeId ? { ...n, data: { ...n.data, ...data } } : n
            )
        }));
    },

    updateNodeStatus: (nodeId, status, error) => {
        set((s) => ({
            nodes: s.nodes.map((n) =>
                n.id === nodeId ? { ...n, data: { ...n.data, status, error } } : n
            )
        }));
    },

    clearCanvas: () => {
        set({ nodes: [], edges: [], selectedNodeId: null });
    },

    loadWorkflow: (nodes, edges, templateId, name) => {
        set({ nodes, edges, templateId, workspaceName: name, selectedNodeId: null });
    }
}));
