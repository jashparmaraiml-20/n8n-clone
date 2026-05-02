/**
 * Memory Manager - Persistent context memory system.
 * Ensures creative consistency across a project.
 */

const memoryStore = new Map();

export function getMemory(projectId) {
    if (!memoryStore.has(projectId)) {
        memoryStore.set(projectId, {
            brand: {},
            project: {},
            style: { preferred: 'photorealistic' },
            history: [],
            preferences: {}
        });
    }
    return memoryStore.get(projectId);
}

export function updateMemory(projectId, updates) {
    const memory = getMemory(projectId);

    if (updates.brand) Object.assign(memory.brand, updates.brand);
    if (updates.project) Object.assign(memory.project, updates.project);
    if (updates.style) Object.assign(memory.style, updates.style);
    if (updates.preferences) Object.assign(memory.preferences, updates.preferences);

    return memory;
}

export function addToHistory(projectId, entry) {
    const memory = getMemory(projectId);
    memory.history.push({
        ...entry,
        timestamp: new Date().toISOString()
    });
    // Keep last 50 entries
    if (memory.history.length > 50) {
        memory.history = memory.history.slice(-50);
    }
    return memory;
}

export function clearMemory(projectId) {
    memoryStore.delete(projectId);
}
