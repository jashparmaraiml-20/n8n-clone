import express from 'express';
import 'dotenv/config';

const router = express.Router();

import { optimizePrompt } from '../services/intelligence/promptOptimizer.js';
import { evaluateOutput } from '../services/intelligence/outputEvaluator.js';
import {
    isGeminiConfigured,
    generateText,
    generateImage,
    startVideoGeneration,
    pollOperation,
    mapTextModel,
    mapVideoModel,
} from '../services/geminiClient.js';

const VIDEO_MODEL_FALLBACK = 'veo-3.1-lite-generate-preview';

// In-memory store to track async video operations
const taskTypeMap = new Map();

function encodeOperationTaskId(operationName) {
    return `gemini-${Buffer.from(operationName, 'utf8').toString('base64url')}`;
}

function decodeOperationTaskId(taskId) {
    if (!taskId.startsWith('gemini-')) return null;
    return Buffer.from(taskId.slice('gemini-'.length), 'base64url').toString('utf8');
}

// Health check
router.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Query Task Status (Gemini Veo long-running operations)
router.get('/task/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;

        if (taskId.startsWith('mock-')) {
            const taskType = taskTypeMap.get(taskId) || (taskId.includes('veo') ? 'video-gemini' : 'image');
            const parts = taskId.split('-');
            const timestamp = parseInt(parts[2] || '0');
            const now = Date.now();

            if (now - timestamp < 5000) {
                return res.json({
                    success: true,
                    status: 'processing',
                    message: 'Simulating generation...',
                });
            }

            if (taskType.includes('video')) {
                return res.json({
                    success: true,
                    status: 'completed',
                    result: {
                        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
                    },
                });
            }

            return res.json({
                success: true,
                status: 'completed',
                result: {
                    imageUrl: 'https://via.placeholder.com/1024x1024/5b7aff/ffffff?text=Mock+AI+Result',
                },
            });
        }

        if (!isGeminiConfigured()) {
            return res.json({
                success: true,
                mock: true,
                status: 'completed',
                result: {
                    imageUrl: 'https://via.placeholder.com/1024x1024/cccccc/000000?text=No+API+Key',
                    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
                },
                message: 'Gemini API key not configured. Returning mock data.',
            });
        }

        const operationName = decodeOperationTaskId(taskId);
        if (!operationName) {
            return res.json({
                success: false,
                status: 'failed',
                error: 'Unknown or invalid task ID',
            });
        }

        console.log(`[Task Poll] Operation: ${operationName}`);

        const pollResult = await pollOperation(operationName);

        if (pollResult.status === 'completed') {
            taskTypeMap.delete(taskId);
            return res.json({
                success: true,
                status: 'completed',
                result: { videoUrl: pollResult.videoUrl },
            });
        }

        if (pollResult.status === 'failed') {
            taskTypeMap.delete(taskId);
            return res.json({
                success: false,
                status: 'failed',
                error: pollResult.error,
            });
        }

        return res.json({
            success: true,
            status: 'processing',
            message: pollResult.message || 'Video is being generated...',
        });
    } catch (error) {
        console.error('[Task Poll Error]', error);
        res.status(500).json({
            success: false,
            status: 'error',
            error: error.message,
        });
    }
});

// Text Generation (Gemini)
router.post('/text', async (req, res) => {
    try {
        const { prompt, config = {}, contextMemory = {} } = req.body;
        console.log(`[Text Gen Request] Prompt: "${prompt?.substring(0, 50)}...", Model: ${config.model || 'default'}`);

        const optimizedPrompt = optimizePrompt(prompt, 'text', contextMemory);

        if (!isGeminiConfigured()) {
            return res.json({
                success: true,
                mock: true,
                result: `[MOCK] Generated text based on: "${prompt?.substring(0, 50)}..."`,
                optimizedPrompt,
                evaluation: evaluateOutput({ text: `Mock text response for: ${prompt}` }, optimizedPrompt, 'text'),
            });
        }

        const geminiModel = mapTextModel(config.model);
        console.log(`[Text Gen] Using Gemini Model: ${geminiModel}`);

        const { text } = await generateText({
            model: geminiModel,
            systemPrompt: config.systemPrompt || 'You are a helpful AI assistant.',
            userPrompt: optimizedPrompt,
            temperature: config.temperature ?? 1,
            maxTokens: config.maxTokens || 4096,
        });

        const evaluation = evaluateOutput({ text }, optimizedPrompt, 'text');

        res.json({
            success: true,
            result: text,
            optimizedPrompt,
            evaluation,
        });
    } catch (error) {
        console.error('[Text Gen Error]', error);
        res.status(500).json({
            success: false,
            error: error.message,
        });
    }
});

// Image Generation (Gemini — synchronous)
router.post('/image', async (req, res) => {
    try {
        const { prompt, config = {}, contextMemory = {} } = req.body;
        const optimizedPrompt = optimizePrompt(prompt, 'image', contextMemory);
        console.log(`[Image Gen Request] Prompt: "${prompt?.substring(0, 50)}...", Optimized: "${optimizedPrompt?.substring(0, 50)}..."`);

        if (config.mock || !isGeminiConfigured()) {
            return res.json({
                success: true,
                mock: true,
                result: {
                    imageUrl: 'https://via.placeholder.com/1024x1024/5b7aff/ffffff?text=Mock+AI+Image',
                    message: 'Mock Mode',
                },
                optimizedPrompt,
                evaluation: evaluateOutput('Mock image', 'image'),
            });
        }

        const modelToUse = config.model || 'gemini-3-pro-image';
        const usePro = modelToUse !== 'gemini-3.1-flash-image' && modelToUse !== 'z-image';

        if (usePro) {
            try {
                console.log('[Image Gen] Trying Primary: gemini-3-pro-image');
                const { imageUrl, model } = await generateImage({
                    model: 'gemini-3-pro-image',
                    prompt: optimizedPrompt,
                    aspectRatio: config.aspectRatio || mapAspectRatio(config.width, config.height) || '1:1',
                    imageSize: config.resolution || mapResolution(config.width, config.height),
                });

                return res.json({
                    success: true,
                    result: {
                        imageUrl,
                        message: `Image generated (${model})`,
                    },
                    optimizedPrompt,
                    evaluation: evaluateOutput({ imageUrl }, optimizedPrompt, 'image'),
                });
            } catch (primaryError) {
                console.warn('[Image Gen] Primary model failed, trying fallback:', primaryError.message);
            }
        }

        console.log(`[Image Gen] Attempting ${usePro ? 'Fallback' : 'Selected Model'}: gemini-3.1-flash-image`);
        const { imageUrl, model } = await generateImage({
            model: 'gemini-3.1-flash-image',
            prompt: optimizedPrompt,
            aspectRatio: config.aspectRatio || mapAspectRatio(config.width, config.height) || '1:1',
            imageSize: config.resolution || mapResolution(config.width, config.height),
        });

        res.json({
            success: true,
            result: {
                imageUrl,
                message: `Image generated (${usePro ? 'Fallback: ' : ''}${model})`,
            },
            optimizedPrompt,
            evaluation: evaluateOutput({ imageUrl }, optimizedPrompt, 'image'),
        });
    } catch (error) {
        console.error('[Image Gen Error]', error);
        res.status(500).json({
            success: false,
            status: 'error',
            error: error.message,
        });
    }
});

// Video Generation (Gemini Veo 3.1)
router.post('/video', async (req, res) => {
    try {
        const { prompt, config = {}, contextMemory = {} } = req.body;
        const optimizedPrompt = optimizePrompt(prompt, 'video', contextMemory);

        if (config.mock || !isGeminiConfigured()) {
            const mockTaskId = `mock-veo-${Date.now()}`;
            taskTypeMap.set(mockTaskId, 'video-gemini');
            return res.json({
                success: true,
                mock: true,
                result: {
                    taskId: mockTaskId,
                    taskType: 'video',
                    message: 'Mock Video',
                    videoUrl: null,
                    prompt: optimizedPrompt,
                    duration: config.duration,
                },
                optimizedPrompt,
                evaluation: evaluateOutput('Mock video', 'video'),
            });
        }

        const modelToUse = config.model || 'veo-3.1-generate-preview';
        const useStandard =
            modelToUse === 'veo3' ||
            modelToUse === 'veo-3.1-generate-preview' ||
            modelToUse === 'veo3_fast' ||
            modelToUse === 'veo-3.1-fast-generate-preview';

        const videoModelsToTry = useStandard
            ? [mapVideoModel(modelToUse, config.quality), VIDEO_MODEL_FALLBACK]
            : [mapVideoModel(modelToUse, config.quality)];

        let lastError = null;

        for (const veoModel of videoModelsToTry) {
            try {
                console.log(`[Video Gen] Trying: ${veoModel}`);

                const { operationName } = await startVideoGeneration({
                    model: veoModel,
                    prompt: optimizedPrompt,
                    imageUrl: config.imageUrl,
                    aspectRatio: config.aspectRatio || '16:9',
                    durationSeconds: parseInt(config.duration || '8', 10),
                    resolution: config.resolution || '720p',
                });

                const taskId = encodeOperationTaskId(operationName);
                taskTypeMap.set(taskId, 'video-gemini');

                return res.json({
                    success: true,
                    result: {
                        taskId,
                        taskType: 'video',
                        message: `Video generation started (${veoModel})`,
                        videoUrl: null,
                    },
                    optimizedPrompt,
                    evaluation: evaluateOutput('Video active', 'video'),
                });
            } catch (err) {
                lastError = err;
                console.warn(`[Video Gen] ${veoModel} failed:`, err.message);
            }
        }

        throw lastError || new Error('Video generation failed');
    } catch (error) {
        console.error('[Video Gen Error]', error);
        res.status(500).json({
            success: false,
            status: 'error',
            error: error.message,
        });
    }
});

function mapAspectRatio(width, height) {
    if (!width || !height) return '1:1';
    const ratio = width / height;
    if (Math.abs(ratio - 1) < 0.1) return '1:1';
    if (Math.abs(ratio - 16 / 9) < 0.1) return '16:9';
    if (Math.abs(ratio - 9 / 16) < 0.1) return '9:16';
    if (Math.abs(ratio - 4 / 3) < 0.1) return '4:3';
    if (Math.abs(ratio - 3 / 4) < 0.1) return '3:4';
    return '1:1';
}

function mapResolution(width, height) {
    const maxDim = Math.max(width || 512, height || 512);
    if (maxDim >= 2048) return '4K';
    if (maxDim >= 1024) return '2K';
    return '1K';
}

export default router;
