/**
 * Output Evaluator - Evaluates generated output quality.
 * Provides scores and suggestions for improvement.
 */

export function evaluateOutput(result, prompt, type) {
    const evaluation = {
        score: 0,
        maxScore: 10,
        checks: [],
        suggestions: []
    };

    switch (type) {
        case 'text':
            return evaluateText(result, prompt, evaluation);
        case 'image':
            return evaluateImage(result, prompt, evaluation);
        case 'video':
            return evaluateVideo(result, prompt, evaluation);
        default:
            evaluation.score = 7;
            return evaluation;
    }
}

function evaluateText(result, prompt, evaluation) {
    const text = result.text || '';

    // Check length
    if (text.length > 50) {
        evaluation.score += 3;
        evaluation.checks.push({ name: 'Content Length', passed: true, detail: 'Sufficient content generated' });
    } else {
        evaluation.checks.push({ name: 'Content Length', passed: false, detail: 'Response is too short' });
        evaluation.suggestions.push('Try a more detailed prompt for longer output');
    }

    // Check relevance (simple keyword overlap)
    const promptWords = prompt.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const textWords = text.toLowerCase();
    const relevantWords = promptWords.filter(w => textWords.includes(w));
    const relevanceRatio = promptWords.length > 0 ? relevantWords.length / promptWords.length : 0;

    if (relevanceRatio > 0.3) {
        evaluation.score += 4;
        evaluation.checks.push({ name: 'Prompt Alignment', passed: true, detail: `${Math.round(relevanceRatio * 100)}% keyword match` });
    } else {
        evaluation.score += 1;
        evaluation.checks.push({ name: 'Prompt Alignment', passed: false, detail: 'Low keyword overlap with prompt' });
        evaluation.suggestions.push('Output may not align well with the prompt');
    }

    // Content quality heuristics
    if (!text.includes('error') && !text.includes('Error')) {
        evaluation.score += 3;
        evaluation.checks.push({ name: 'No Errors', passed: true, detail: 'No error indicators in output' });
    }

    return evaluation;
}

function evaluateImage(result, prompt, evaluation) {
    if (result.imageUrl) {
        evaluation.score = 8;
        evaluation.checks.push({ name: 'Image Generated', passed: true, detail: 'Image URL received successfully' });
    } else {
        evaluation.score = 2;
        evaluation.checks.push({ name: 'Image Generated', passed: false, detail: 'No image URL in response' });
        evaluation.suggestions.push('Image generation failed. Try simplifying the prompt.');
    }
    return evaluation;
}

function evaluateVideo(result, prompt, evaluation) {
    if (result.videoUrl) {
        evaluation.score = 8;
        evaluation.checks.push({ name: 'Video Generated', passed: true, detail: 'Video URL received successfully' });
    } else {
        evaluation.score = 2;
        evaluation.checks.push({ name: 'Video Generated', passed: false, detail: 'No video URL in response' });
        evaluation.suggestions.push('Video generation failed. Try a shorter duration or simpler prompt.');
    }
    return evaluation;
}
