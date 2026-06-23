import type { Node, Edge } from '@xyflow/react';
import type { WorkflowNodeData } from '../store/useWorkflowStore';
import { generateText, generateImage, generateVideo } from './api';

/**
 * Topological sort for determining node execution order.
 * Ensures nodes are executed after their dependencies.
 */
function topologicalSort(nodes: Node<WorkflowNodeData>[], edges: Edge[]): string[] {
    const inDegree = new Map<string, number>();
    const adjacency = new Map<string, string[]>();

    nodes.forEach((n) => {
        inDegree.set(n.id, 0);
        adjacency.set(n.id, []);
    });

    edges.forEach((e) => {
        adjacency.get(e.source)?.push(e.target);
        inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    });

    const queue: string[] = [];
    inDegree.forEach((deg, id) => {
        if (deg === 0) queue.push(id);
    });

    const sorted: string[] = [];
    while (queue.length > 0) {
        const current = queue.shift()!;
        sorted.push(current);
        adjacency.get(current)?.forEach((neighbor) => {
            const newDeg = (inDegree.get(neighbor) || 1) - 1;
            inDegree.set(neighbor, newDeg);
            if (newDeg === 0) queue.push(neighbor);
        });
    }

    return sorted;
}

/**
 * Get input data for a node from its connected predecessor nodes.
 */
function getNodeInputs(
    nodeId: string,
    edges: Edge[],
    nodeOutputs: Map<string, any>
): Record<string, any> {
    const inputs: Record<string, any> = {};
    edges
        .filter((e) => e.target === nodeId)
        .forEach((e) => {
            const output = nodeOutputs.get(e.source);
            if (output) {
                if (output.text) inputs.prompt = output.text;
                if (output.imageUrl) inputs.imageUrl = output.imageUrl;
                if (output.videoUrl) inputs.videoUrl = output.videoUrl;
                if (output.mediaUrl) inputs.mediaUrl = output.mediaUrl;
            }
        });
    return inputs;
}

/**
 * Poll for task completion with exponential backoff.
 * Gemini Veo operations can take 1-3 minutes; poll with backoff up to 30s.
 */
async function pollTaskStatus(
    taskId: string,
    maxDuration: number = 300000, // 5 minutes default
    onProgress?: (status: string) => void
): Promise<any> {
    const startTime = Date.now();
    let delay = 5000; // Start with 5 seconds
    const maxDelay = 30000; // Max 30 seconds between polls

    while (Date.now() - startTime < maxDuration) {
        try {
            const response = await fetch(`/api/task/${taskId}`);
            const data = await response.json();

            if (data.status === 'completed' && data.success) {
                return data.result;
            }

            if (data.status === 'failed' || (data.status === 'error' && !data.success)) {
                throw new Error(data.error || 'Task failed');
            }

            // Still processing
            if (onProgress) {
                onProgress(data.message || data.status || 'processing');
            }

            // Wait before next poll with exponential backoff
            await new Promise(resolve => setTimeout(resolve, delay));
            delay = Math.min(delay * 1.5, maxDelay); // Increase delay, max 30s

        } catch (error: any) {
            // Re-throw if it's a genuine failure (not a network blip)
            if (error.message && !error.message.includes('fetch')) {
                throw error;
            }
            if (Date.now() - startTime >= maxDuration) {
                throw new Error('Timeout waiting for task completion');
            }
            // If it's a network error, retry with current delay
            await new Promise(resolve => setTimeout(resolve, delay));
        }
    }

    throw new Error('Timeout waiting for task completion');
}


/**
 * Execute a single node based on its type.
 */
async function executeNode(
    node: Node<WorkflowNodeData>,
    inputs: Record<string, any>,
    contextMemory: Record<string, any> = {}
): Promise<any> {
    const { nodeType } = node.data;
    const config = node.data.settings || {}; // Use settings from store (mapped to config for API)
    // Fix: Extract prompt from inputs, fallback to node.data.inputs.prompt OR node.data.settings.prompt
    const prompt = inputs.prompt || node.data.inputs?.prompt || node.data.settings?.prompt || '';

    switch (nodeType) {
        case 'text': {
            // Text node is a simple input - just pass the prompt through
            return { text: prompt };
        }
        case 'image_generator': {
            const result = await generateImage(prompt, config, contextMemory);
            if (!result.success) throw new Error(result.error || 'Image generation failed');

            // If result contains taskId, poll for completion (takes 2-5 min)
            if (result.result?.taskId) {
                const finalResult = await pollTaskStatus(result.result.taskId, 300000); // 5 min timeout
                return {
                    ...result.result,
                    ...finalResult,
                    // Pass optimized prompt (or original) as 'text' for next node (e.g. Assistant)
                    text: result.optimizedPrompt || prompt
                };
            }

            return {
                ...result.result,
                text: result.optimizedPrompt || prompt
            };
        }
        case 'video_generator': {
            const videoPrompt = prompt;
            const imageUrl = inputs.imageUrl || node.data.inputs?.imageUrl; // Get image if available

            // Pass both prompt and imageUrl to the API
            const result = await generateVideo(videoPrompt, { ...config, imageUrl }, contextMemory);

            if (!result.success) throw new Error(result.error || 'Video generation failed');

            // If result contains taskId, poll for completion (takes 2-5 min)
            if (result.result?.taskId) {
                const finalResult = await pollTaskStatus(result.result.taskId, 600000); // 10 min timeout
                return { ...result.result, ...finalResult };
            }

            return result.result;
        }
        case 'assistant': {
            const role = config.role || 'general';
            let systemPrompt = 'You are a helpful AI assistant.';

            if (role === 'image_prompt') {
                systemPrompt = `You are an expert AI prompt engineer.
Your task: Transform the user's idea into a highly detailed, production-quality image prompt.
CRITICAL: Output ONLY the enhanced prompt text. Do not include any introductory text, conversational filler, or explanations (e.g., do NOT start with "Here is your prompt").
Include: visual details, art style, camera angle, lighting, mood.`;
            } else if (role === 'video_prompt') {
                systemPrompt = `You are an expert AI video director.
Your task: Describe a compelling video scene based on the input.
CRITICAL: Output ONLY the video generation prompt text. Do not include any introductory text, conversational filler, or explanations.
Focus on: Camera movement, specific subject motion, atmosphere, and physics.`;
            } else if (role === 'custom') {
                systemPrompt = config.systemPrompt || 'You are a helpful AI assistant.';
            } else {
                // General
                systemPrompt = `You are a creative AI assistant. Help with the following: ${prompt}`;
            }

            const result = await generateText(
                prompt,
                { ...config, model: config.model || 'gemini-2.5-flash', systemPrompt },
                contextMemory
            );

            if (!result.success) throw new Error(result.error || 'Assistant generation failed');

            // Return enhanced prompt AND pass through any image URL from input
            // This allows the flow: Image Gen -> Assistant -> Video Gen (which needs the image)
            return {
                text: result.result,
                imageUrl: inputs.imageUrl // Pass through image if present
            };
        }
        case 'media': {
            // Media nodes just pass through their data
            return {
                mediaUrl: node.data.inputs?.mediaUrl || inputs.mediaUrl || '',
                text: node.data.inputs?.prompt || ''
            };
        }
        default:
            throw new Error(`Unknown node type: ${nodeType}`);
    }
}

export interface ExecutionCallbacks {
    onNodeStart: (nodeId: string) => void;
    onNodeComplete: (nodeId: string, output: any) => void;
    onNodeError: (nodeId: string, error: string) => void;
    onComplete: () => void;
}

/**
 * Execute the entire workflow graph in dependency order.
 */
export async function executeWorkflow(
    nodes: Node<WorkflowNodeData>[],
    edges: Edge[],
    callbacks: ExecutionCallbacks,
    contextMemory: Record<string, any> = {}
): Promise<Map<string, any>> {
    const executionOrder = topologicalSort(nodes, edges);
    const nodeOutputs = new Map<string, any>();

    for (const nodeId of executionOrder) {
        const node = nodes.find((n) => n.id === nodeId);
        if (!node) continue;

        callbacks.onNodeStart(nodeId);

        try {
            const inputs = getNodeInputs(nodeId, edges, nodeOutputs);
            const output = await executeNode(node, inputs, contextMemory);
            nodeOutputs.set(nodeId, output);
            callbacks.onNodeComplete(nodeId, output);
        } catch (error: any) {
            callbacks.onNodeError(nodeId, error.message || 'Execution failed');
            // Continue executing other nodes that don't depend on the failed one
        }
    }

    callbacks.onComplete();
    return nodeOutputs;
}
