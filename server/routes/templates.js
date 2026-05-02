import express from 'express';
import db from '../db.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// GET all templates
router.get('/', (req, res) => {
    try {
        const templates = db.prepare('SELECT * FROM templates ORDER BY updated_at DESC').all();
        const parsed = templates.map(t => ({
            ...t,
            nodes: JSON.parse(t.nodes || '[]'),
            edges: JSON.parse(t.edges || '[]'),
            context_memory: JSON.parse(t.context_memory || '{}')
        }));
        res.json(parsed);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// GET single template
router.get('/:id', (req, res) => {
    try {
        const template = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
        if (!template) return res.status(404).json({ error: 'Template not found' });
        res.json({
            ...template,
            nodes: JSON.parse(template.nodes || '[]'),
            edges: JSON.parse(template.edges || '[]'),
            context_memory: JSON.parse(template.context_memory || '{}')
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// POST create template
router.post('/', (req, res) => {
    try {
        const id = uuidv4();
        const { name = 'Untitled Workspace', description = '', nodes = [], edges = [], context_memory = {} } = req.body;
        db.prepare(
            'INSERT INTO templates (id, name, description, nodes, edges, context_memory) VALUES (?, ?, ?, ?, ?, ?)'
        ).run(id, name, description, JSON.stringify(nodes), JSON.stringify(edges), JSON.stringify(context_memory));
        const template = db.prepare('SELECT * FROM templates WHERE id = ?').get(id);
        res.status(201).json({
            ...template,
            nodes: JSON.parse(template.nodes),
            edges: JSON.parse(template.edges),
            context_memory: JSON.parse(template.context_memory)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// PUT update template
router.put('/:id', (req, res) => {
    try {
        const { name, description, nodes, edges, thumbnail, context_memory } = req.body;
        const existing = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
        if (!existing) return res.status(404).json({ error: 'Template not found' });

        db.prepare(`
      UPDATE templates SET
        name = COALESCE(?, name),
        description = COALESCE(?, description),
        nodes = COALESCE(?, nodes),
        edges = COALESCE(?, edges),
        thumbnail = COALESCE(?, thumbnail),
        context_memory = COALESCE(?, context_memory),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).run(
            name ?? null,
            description ?? null,
            nodes ? JSON.stringify(nodes) : null,
            edges ? JSON.stringify(edges) : null,
            thumbnail ?? null,
            context_memory ? JSON.stringify(context_memory) : null,
            req.params.id
        );

        const updated = db.prepare('SELECT * FROM templates WHERE id = ?').get(req.params.id);
        res.json({
            ...updated,
            nodes: JSON.parse(updated.nodes),
            edges: JSON.parse(updated.edges),
            context_memory: JSON.parse(updated.context_memory)
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// DELETE template
router.delete('/:id', (req, res) => {
    try {
        const result = db.prepare('DELETE FROM templates WHERE id = ?').run(req.params.id);
        if (result.changes === 0) return res.status(404).json({ error: 'Template not found' });
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

export default router;
