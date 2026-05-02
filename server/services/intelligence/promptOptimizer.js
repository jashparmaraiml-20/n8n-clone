/**
 * Prompt Optimizer - Enhances prompts for each AI model type.
 * Adds cinematic details, negative prompts, and adapts wording per model.
 */

const styleEnhancements = {
    cinematic: 'cinematic lighting, dramatic atmosphere, professional photography, 8k resolution',
    photorealistic: 'photorealistic, highly detailed, sharp focus, natural lighting, DSLR quality',
    artistic: 'artistic interpretation, painterly style, vibrant colors, creative composition',
    minimal: 'minimalist design, clean lines, elegant simplicity, modern aesthetic'
};

const negativePrompts = {
    image: 'blurry, low quality, distorted, deformed, ugly, duplicate, mutated, watermark, text, signature',
    video: 'low fps, stuttering, glitchy, low resolution, blurry, distorted audio'
};

export function optimizePrompt(prompt, type = 'text', contextMemory = {}) {
    contextMemory = contextMemory || {}; // Handle null explictly passed
    // Remove early return to allow enhancement of empty prompts
    
    let optimized = (prompt || '').trim();

    // Apply context memory influence
    if (contextMemory.brand) {
        const { tone, style } = contextMemory.brand;
        if (tone) optimized = `[Tone: ${tone}] ${optimized}`;
        if (style) optimized = `[Style: ${style}] ${optimized}`;
    }

    switch (type) {
        case 'text':
            return optimizeTextPrompt(optimized, contextMemory);
        case 'image':
            return optimizeImagePrompt(optimized, contextMemory);
        case 'video':
            return optimizeVideoPrompt(optimized, contextMemory);
        default:
            return optimized;
    }
}

function optimizeTextPrompt(prompt, memory) {
    const platform = memory.project?.targetPlatform;
    let enhanced = prompt;

    if (platform) {
        const platformGuides = {
            instagram: 'Write in an engaging, concise style suitable for Instagram captions. Use emojis sparingly.',
            youtube: 'Write in an informative, engaging style suitable for YouTube descriptions and scripts.',
            ads: 'Write persuasive advertising copy. Be concise, impactful, and include a call to action.'
        };
        if (platformGuides[platform]) {
            enhanced = `${platformGuides[platform]}\n\n${enhanced}`;
        }
    }

    return enhanced;
}

function optimizeImagePrompt(prompt, memory) {
    const style = memory.style?.preferred || 'photorealistic';
    const enhancement = styleEnhancements[style] || styleEnhancements.photorealistic;

    let enhanced = prompt ? `${prompt}, ${enhancement}` : enhancement;

    if (memory.brand?.colors) {
        enhanced += `, color palette: ${memory.brand.colors}`;
    }

    return enhanced;
}

function optimizeVideoPrompt(prompt, memory) {
    let baseEnhancement = 'smooth motion, professional quality, cinematic color grading';
    let enhanced = prompt ? `${prompt}, ${baseEnhancement}` : baseEnhancement;

    if (memory.style?.preferred === 'cinematic') {
        enhanced += ', dramatic camera movements, film grain, anamorphic lens';
    }

    return enhanced;
}

export function getNegativePrompt(type) {
    return negativePrompts[type] || '';
}
