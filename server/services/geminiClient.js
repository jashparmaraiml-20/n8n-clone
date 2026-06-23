const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';

export const TEXT_MODELS = {
    default: 'gemini-2.5-flash',
    pro: 'gemini-2.5-pro',
};

export const IMAGE_MODELS = {
    'gemini-3-pro-image': 'gemini-3-pro-image',
    'nano-banana-pro': 'gemini-3-pro-image',
    'gemini-3.1-flash-image': 'gemini-3.1-flash-image',
    'z-image': 'gemini-3.1-flash-image',
};

export const VIDEO_MODELS = {
    veo3: 'veo-3.1-generate-preview',
    'veo-3.1-generate-preview': 'veo-3.1-generate-preview',
    veo3_fast: 'veo-3.1-fast-generate-preview',
    'veo-3.1-fast-generate-preview': 'veo-3.1-fast-generate-preview',
    veo3_lite: 'veo-3.1-lite-generate-preview',
    'veo-3.1-lite-generate-preview': 'veo-3.1-lite-generate-preview',
    'kling-2.6-image-to-video': 'veo-3.1-lite-generate-preview',
};

function getApiKey() {
    return process.env.GEMINI_API_KEY;
}

export function isGeminiConfigured() {
    const key = getApiKey();
    return Boolean(key && key !== 'your_gemini_api_key_here');
}

function geminiHeaders() {
    return {
        'Content-Type': 'application/json',
        'x-goog-api-key': getApiKey(),
    };
}

export function mapTextModel(model) {
    if (!model || model === 'gpt-4' || model === 'openai/gpt-oss-120b') {
        return TEXT_MODELS.default;
    }
    if (model === 'gemini-2.5-pro') return TEXT_MODELS.pro;
    return model;
}

export function mapImageModel(model) {
    return IMAGE_MODELS[model] || IMAGE_MODELS['gemini-3-pro-image'];
}

export function mapVideoModel(model, quality) {
    if (quality === 'fast' && (!model || model === 'veo3' || model === 'veo-3.1-generate-preview')) {
        return VIDEO_MODELS.veo3_fast;
    }
    return VIDEO_MODELS[model] || VIDEO_MODELS.veo3;
}

function extractTextFromResponse(data) {
    const parts = data?.candidates?.[0]?.content?.parts || [];
    return parts.map((part) => part.text).filter(Boolean).join('\n').trim();
}

function extractImageFromResponse(data) {
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const part of parts) {
        const inline = part.inlineData || part.inline_data;
        if (inline?.data) {
            const mimeType = inline.mimeType || inline.mime_type || 'image/png';
            return `data:${mimeType};base64,${inline.data}`;
        }
    }
    return null;
}

function mapResolutionToImageSize(resolution) {
    const map = { '1K': '1K', '2K': '2K', '4K': '4K', '0.5K': '512px' };
    return map[resolution] || '1K';
}

/**
 * Fetch image bytes from a data URL or remote URL for Veo img2vid.
 */
export async function fetchImageAsBase64(imageUrl) {
    if (!imageUrl) return null;

    if (imageUrl.startsWith('data:')) {
        const match = imageUrl.match(/^data:([^;]+);base64,(.+)$/);
        if (!match) throw new Error('Invalid data URL for image');
        return { mimeType: match[1], base64: match[2] };
    }

    const response = await fetch(imageUrl);
    if (!response.ok) {
        throw new Error(`Failed to fetch image for video generation (${response.status})`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    const contentType = response.headers.get('content-type') || 'image/png';
    const mimeType = contentType.split(';')[0].trim();
    return { mimeType, base64: buffer.toString('base64') };
}

export async function generateText({ model, systemPrompt, userPrompt, temperature = 1, maxTokens = 4096 }) {
    const geminiModel = mapTextModel(model);
    const body = {
        systemInstruction: {
            parts: [{ text: systemPrompt || 'You are a helpful AI assistant.' }],
        },
        contents: [
            {
                role: 'user',
                parts: [{ text: userPrompt }],
            },
        ],
        generationConfig: {
            temperature,
            maxOutputTokens: maxTokens,
        },
    };

    const response = await fetch(
        `${GEMINI_BASE}/models/${geminiModel}:generateContent`,
        {
            method: 'POST',
            headers: geminiHeaders(),
            body: JSON.stringify(body),
        }
    );

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || `Gemini text API error (${response.status})`);
    }

    const text = extractTextFromResponse(data);
    if (!text) {
        throw new Error('Gemini returned no text content');
    }

    return { text, model: geminiModel };
}

export async function generateImage({ model, prompt, aspectRatio = '1:1', imageSize = '1K' }) {
    const geminiModel = mapImageModel(model);
    const body = {
        contents: [
            {
                parts: [{ text: prompt }],
            },
        ],
        generationConfig: {
            responseModalities: ['IMAGE'],
            imageConfig: {
                aspectRatio,
                imageSize: mapResolutionToImageSize(imageSize),
            },
        },
    };

    const response = await fetch(
        `${GEMINI_BASE}/models/${geminiModel}:generateContent`,
        {
            method: 'POST',
            headers: geminiHeaders(),
            body: JSON.stringify(body),
        }
    );

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || `Gemini image API error (${response.status})`);
    }

    const imageUrl = extractImageFromResponse(data);
    if (!imageUrl) {
        throw new Error('Gemini returned no image content');
    }

    return { imageUrl, model: geminiModel };
}

export async function startVideoGeneration({
    model,
    prompt,
    imageUrl,
    aspectRatio = '16:9',
    durationSeconds = 8,
    resolution = '720p',
}) {
    const veoModel = mapVideoModel(model);
    const instance = { prompt };

    if (imageUrl) {
        const imageData = await fetchImageAsBase64(imageUrl);
        instance.image = {
            mimeType: imageData.mimeType,
            bytesBase64Encoded: imageData.base64,
        };
    }

    const body = {
        instances: [instance],
        parameters: {
            aspectRatio,
            durationSeconds: durationSeconds === 5 ? 5 : 8,
            resolution,
            sampleCount: 1,
        },
    };

    const response = await fetch(
        `${GEMINI_BASE}/models/${veoModel}:predictLongRunning`,
        {
            method: 'POST',
            headers: geminiHeaders(),
            body: JSON.stringify(body),
        }
    );

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || `Gemini video API error (${response.status})`);
    }

    const operationName = data.name;
    if (!operationName) {
        throw new Error('Gemini video API did not return an operation name');
    }

    return { operationName, model: veoModel };
}

function extractVideoUrlFromOperation(data) {
    const generatedVideos =
        data?.response?.generatedVideos ||
        data?.response?.generateVideoResponse?.generatedSamples ||
        [];

    for (const item of generatedVideos) {
        const video = item.video || item;
        if (video?.uri) return video.uri;
        if (video?.fileUri) return video.fileUri;

        const inline = video?.inlineData || video?.inline_data;
        if (inline?.data) {
            const mimeType = inline.mimeType || inline.mime_type || 'video/mp4';
            return `data:${mimeType};base64,${inline.data}`;
        }
    }

    return null;
}

export async function pollOperation(operationName) {
    const url = operationName.startsWith('http')
        ? operationName
        : `${GEMINI_BASE}/${operationName}`;

    const response = await fetch(url, {
        method: 'GET',
        headers: geminiHeaders(),
    });

    const data = await response.json();
    if (!response.ok) {
        return {
            status: 'failed',
            error: data.error?.message || `Operation poll failed (${response.status})`,
        };
    }

    if (data.error) {
        return {
            status: 'failed',
            error: data.error.message || 'Video generation failed',
        };
    }

    if (!data.done) {
        return {
            status: 'processing',
            message: 'Video is being generated (Veo)...',
        };
    }

    const videoUrl = extractVideoUrlFromOperation(data);
    if (!videoUrl) {
        return {
            status: 'failed',
            error: 'Video generation completed but returned no video URL',
        };
    }

    return {
        status: 'completed',
        videoUrl,
    };
}
