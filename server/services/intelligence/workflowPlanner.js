/**
 * Workflow Planner Agent - AI Auto-Builder.
 * Designs workflows automatically based on user goals.
 */

const workflowTemplates = {
    'product launch video': [
        { type: 'assistant', label: 'Creative Brief' },
        { type: 'text', label: 'Script Generator' },
        { type: 'image_generator', label: 'Product Visuals' },
        { type: 'video_generator', label: 'Launch Video' }
    ],
    'social media post': [
        { type: 'text', label: 'Caption Writer' },
        { type: 'image_generator', label: 'Post Image' }
    ],
    'blog article': [
        { type: 'assistant', label: 'Research Assistant' },
        { type: 'text', label: 'Article Writer' },
        { type: 'image_generator', label: 'Hero Image' }
    ],
    'ad campaign': [
        { type: 'assistant', label: 'Strategy Planner' },
        { type: 'text', label: 'Ad Copy' },
        { type: 'image_generator', label: 'Ad Visual' },
        { type: 'video_generator', label: 'Video Ad' }
    ],
    'youtube video': [
        { type: 'assistant', label: 'Content Planner' },
        { type: 'text', label: 'Script Writer' },
        { type: 'image_generator', label: 'Thumbnail' },
        { type: 'video_generator', label: 'Video Content' }
    ]
};

export function suggestWorkflow(userGoal) {
    const goal = userGoal.toLowerCase();

    // Find best matching template
    let bestMatch = null;
    let bestScore = 0;

    for (const [template, nodes] of Object.entries(workflowTemplates)) {
        const keywords = template.split(' ');
        const score = keywords.filter(k => goal.includes(k)).length;
        if (score > bestScore) {
            bestScore = score;
            bestMatch = { template, nodes };
        }
    }

    if (!bestMatch || bestScore === 0) {
        // Default workflow
        bestMatch = {
            template: 'custom',
            nodes: [
                { type: 'text', label: 'Content Generator' },
                { type: 'image_generator', label: 'Visual Generator' }
            ]
        };
    }

    // Generate positions for nodes
    const spacing = 300;
    const startX = 100;
    const startY = 200;

    const suggestedNodes = bestMatch.nodes.map((node, i) => ({
        id: `node_${i + 1}`,
        type: node.type,
        position: { x: startX + i * spacing, y: startY },
        data: {
            label: node.label,
            inputs: {},
            outputs: {},
            config: {},
            status: 'idle'
        }
    }));

    const suggestedEdges = suggestedNodes.slice(0, -1).map((node, i) => ({
        id: `edge_${i + 1}`,
        source: node.id,
        target: suggestedNodes[i + 1].id,
        sourceHandle: 'output',
        targetHandle: 'input'
    }));

    return {
        template: bestMatch.template,
        nodes: suggestedNodes,
        edges: suggestedEdges,
        description: `Suggested workflow for: ${userGoal}`
    };
}
