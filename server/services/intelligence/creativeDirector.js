/**
 * Creative Director Agent - Converts user goals into structured creative instructions.
 */

export function interpretIntent(userGoal, contextMemory = {}) {
    const goal = userGoal.toLowerCase();

    const output = {
        optimizedTextPrompt: userGoal,
        optimizedImagePrompt: '',
        optimizedVideoPrompt: '',
        captionText: '',
        styleGuide: detectStyleGuide(goal),
        platformRules: detectPlatform(goal)
    };

    // Enhance prompts based on detected intent
    if (containsVisualIntent(goal)) {
        output.optimizedImagePrompt = buildImagePrompt(userGoal, output.styleGuide);
    }

    if (containsVideoIntent(goal)) {
        output.optimizedVideoPrompt = buildVideoPrompt(userGoal, output.styleGuide);
    }

    if (containsTextIntent(goal)) {
        output.optimizedTextPrompt = buildTextPrompt(userGoal, output.platformRules);
    }

    output.captionText = buildCaption(userGoal, output.platformRules);

    return output;
}

function detectStyleGuide(goal) {
    const guide = { tone: 'professional', mood: 'neutral', lighting: 'natural', composition: 'balanced' };

    if (goal.includes('dramatic') || goal.includes('cinematic')) {
        guide.mood = 'dramatic';
        guide.lighting = 'cinematic';
        guide.composition = 'rule-of-thirds';
    }
    if (goal.includes('fun') || goal.includes('playful')) {
        guide.tone = 'casual';
        guide.mood = 'cheerful';
    }
    if (goal.includes('luxury') || goal.includes('premium') || goal.includes('elegant')) {
        guide.tone = 'sophisticated';
        guide.mood = 'refined';
        guide.lighting = 'studio';
    }
    if (goal.includes('dark') || goal.includes('moody')) {
        guide.mood = 'moody';
        guide.lighting = 'low-key';
    }

    return guide;
}

function detectPlatform(goal) {
    if (goal.includes('instagram') || goal.includes('insta') || goal.includes('reel'))
        return { targetPlatform: 'instagram', formattingNotes: 'Square or 9:16 format, engaging first line' };
    if (goal.includes('youtube') || goal.includes('video'))
        return { targetPlatform: 'youtube', formattingNotes: '16:9 format, hook in first 3 seconds' };
    if (goal.includes('ad') || goal.includes('advertisement') || goal.includes('marketing'))
        return { targetPlatform: 'ads', formattingNotes: 'Clear CTA, brand-consistent messaging' };
    return { targetPlatform: 'general', formattingNotes: 'Flexible format' };
}

function containsVisualIntent(goal) {
    return /image|photo|picture|visual|graphic|design|illustration|poster/i.test(goal);
}

function containsVideoIntent(goal) {
    return /video|animation|motion|clip|reel|film|cinematic/i.test(goal);
}

function containsTextIntent(goal) {
    return /text|write|copy|caption|description|script|blog|article/i.test(goal);
}

function buildImagePrompt(goal, styleGuide) {
    return `${goal}, ${styleGuide.mood} mood, ${styleGuide.lighting} lighting, ${styleGuide.composition} composition, highly detailed, professional quality`;
}

function buildVideoPrompt(goal, styleGuide) {
    return `${goal}, ${styleGuide.mood} atmosphere, smooth camera movement, ${styleGuide.lighting} lighting, professional cinematography`;
}

function buildTextPrompt(goal, platformRules) {
    return `${goal}. Format for ${platformRules.targetPlatform}. ${platformRules.formattingNotes}`;
}

function buildCaption(goal, platformRules) {
    return `Generated caption for: ${goal} (${platformRules.targetPlatform})`;
}
