const API_BASE = '/api';

export interface Template {
    id: string;
    name: string;
    description: string;
    thumbnail: string;
    nodes: any[];
    edges: any[];
    context_memory: Record<string, any>;
    created_at: string;
    updated_at: string;
}

export interface GenerationResult {
    success: boolean;
    result: any;
    optimizedPrompt?: string;
    evaluation?: any;
    mock?: boolean;
    error?: string;
}

// Template API
export async function fetchTemplates(): Promise<Template[]> {
    const res = await fetch(`${API_BASE}/templates`);
    if (!res.ok) throw new Error('Failed to fetch templates');
    return res.json();
}

export async function fetchTemplate(id: string): Promise<Template> {
    const res = await fetch(`${API_BASE}/templates/${id}`);
    if (!res.ok) throw new Error('Failed to fetch template');
    return res.json();
}

export async function createTemplate(data: Partial<Template> = {}): Promise<Template> {
    const res = await fetch(`${API_BASE}/templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to create template');
    return res.json();
}

export async function updateTemplate(id: string, data: Partial<Template>): Promise<Template> {
    const res = await fetch(`${API_BASE}/templates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error('Failed to update template');
    return res.json();
}

export async function deleteTemplate(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/templates/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete template');
}

// AI Generation API
export async function generateText(prompt: string, config = {}, contextMemory = {}): Promise<GenerationResult> {
    const res = await fetch(`${API_BASE}/generate/text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, config, contextMemory })
    });
    return res.json();
}

export async function generateImage(prompt: string, config = {}, contextMemory = {}): Promise<GenerationResult> {
    const res = await fetch(`${API_BASE}/generate/image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, config, contextMemory })
    });
    return res.json();
}

export async function generateVideo(prompt: string, config = {}, contextMemory = {}): Promise<GenerationResult> {
    const res = await fetch(`${API_BASE}/generate/video`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, config, contextMemory })
    });
    return res.json();
}
