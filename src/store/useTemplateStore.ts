import { create } from 'zustand';
import type { Template } from '../services/api';
import { fetchTemplates, createTemplate, updateTemplate, deleteTemplate } from '../services/api';

interface TemplateStore {
    templates: Template[];
    loading: boolean;
    searchQuery: string;
    viewMode: 'grid' | 'list';
    setSearchQuery: (q: string) => void;
    setViewMode: (mode: 'grid' | 'list') => void;
    loadTemplates: () => Promise<void>;
    addTemplate: (data?: Partial<Template>) => Promise<Template>;
    saveTemplate: (id: string, data: Partial<Template>) => Promise<void>;
    removeTemplate: (id: string) => Promise<void>;
    filteredTemplates: () => Template[];
}

export const useTemplateStore = create<TemplateStore>((set, get) => ({
    templates: [],
    loading: false,
    searchQuery: '',
    viewMode: 'grid',

    setSearchQuery: (searchQuery) => set({ searchQuery }),
    setViewMode: (viewMode) => set({ viewMode }),

    loadTemplates: async () => {
        set({ loading: true });
        try {
            const templates = await fetchTemplates();
            set({ templates, loading: false });
        } catch (err) {
            console.error('Failed to load templates:', err);
            set({ loading: false });
        }
    },

    addTemplate: async (data) => {
        const template = await createTemplate(data);
        set((s) => ({ templates: [template, ...s.templates] }));
        return template;
    },

    saveTemplate: async (id, data) => {
        await updateTemplate(id, data);
        set((s) => ({
            templates: s.templates.map((t) => (t.id === id ? { ...t, ...data, updated_at: new Date().toISOString() } : t))
        }));
    },

    removeTemplate: async (id) => {
        await deleteTemplate(id);
        set((s) => ({ templates: s.templates.filter((t) => t.id !== id) }));
    },

    filteredTemplates: () => {
        const { templates, searchQuery } = get();
        if (!searchQuery) return templates;
        const q = searchQuery.toLowerCase();
        return templates.filter(
            (t) => t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q)
        );
    }
}));
