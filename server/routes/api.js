import express from 'express';
import 'dotenv/config';

const router = express.Router();

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const KEI_AI_API_KEY = process.env.KEI_AI_API_KEY;

// Import intelligence services
import { optimizePrompt } from '../services/intelligence/promptOptimizer.js';
import { evaluateOutput } from '../services/intelligence/outputEvaluator.js';

// In-memory store to track task types (image vs video)
const taskTypeMap = new Map();

// Health check
router.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Query Task Status (for both Nano Banana Pro and Veo 3.1)
router.get('/task/:taskId', async (req, res) => {
    try {
        const { taskId } = req.params;

        // Handle Mock Tasks
        if (taskId.startsWith('mock-')) {
            const taskType = taskTypeMap.get(taskId) || (taskId.includes('veo') ? 'video-veo' : 'image');

            // ... (Mock logic remains same, just ensure result format matches type)
            // For simplicity, mocks always succeed after delay
            const parts = taskId.split('-');
            const timestamp = parseInt(parts[2] || '0');
            const now = Date.now();

            if (now - timestamp < 5000) {
                return res.json({
                    success: true,
                    status: 'processing',
                    message: 'Simulating generation...'
                });
            }

            if (taskType.includes('video')) {
                return res.json({
                    success: true,
                    status: 'completed',
                    result: {
                        videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
                    }
                });
            } else {
                return res.json({
                    success: true,
                    status: 'completed',
                    result: {
                        imageUrl: 'https://via.placeholder.com/1024x1024/5b7aff/ffffff?text=Mock+AI+Result'
                    }
                });
            }
        }

        if (!KEI_AI_API_KEY || KEI_AI_API_KEY === 'your_kei_ai_key_here') {
            return res.json({
                success: true,
                mock: true,
                status: 'completed',
                result: {
                    imageUrl: 'https://via.placeholder.com/1024x1024/cccccc/000000?text=No+API+Key',
                    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4'
                },
                message: 'Kei.ai API key not configured. Returning mock data.'
            });
        }

        // Determine task type from our stored map
        // Types: 'image' (Nano/Flex), 'video-veo' (Veo), 'video-grok' (Grok)
        const taskType = taskTypeMap.get(taskId) || 'image';

        // Decide polling strategy
        const isVeoAuth = taskType === 'video-veo' || taskType === 'video'; // 'video' is legacy/default mapping for veo

        let apiUrl;
        if (isVeoAuth) {
            // Veo 3.1 - correct endpoint from docs
            apiUrl = `https://api.kie.ai/api/v1/veo/record-info?taskId=${taskId}`;
        } else {
            // Standard /jobs/recordInfo for: Nano Banana, Flex, Grok
            apiUrl = `https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${taskId}`;
        }

        console.log(`[Task Poll] ID: ${taskId}, Type: ${taskType}, URL: ${apiUrl}`);

        const response = await fetch(apiUrl, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${KEI_AI_API_KEY}`
            }
        });

        const data = await response.json();

        if (data.code !== 200) {
            // If it's a 404/error, maybe we mapped it wrong? But for now return error.
            return res.json({
                success: false,
                status: 'failed',
                error: data.msg || 'Task query failed'
            });
        }

        // --- Parsing Logic based on Provider ---

        if (isVeoAuth) {
            // Veo 3.1 uses successFlag
            const successFlag = data.data?.successFlag;

            if (successFlag === 1) {
                // Success
                let videoUrls = [];
                try {
                    videoUrls = JSON.parse(data.data.resultUrls || '[]');
                } catch (e) {
                    videoUrls = data.data.resultUrls ? [data.data.resultUrls] : [];
                }

                const validUrl = videoUrls[0];
                if (!validUrl) {
                    return res.json({
                        success: false,
                        status: 'failed',
                        error: 'Veo generation completed but returned no video URL.'
                    });
                }

                taskTypeMap.delete(taskId);
                return res.json({
                    success: true,
                    status: 'completed',
                    result: { videoUrl: validUrl }
                });
            } else if (successFlag === 2 || successFlag === 3) {
                taskTypeMap.delete(taskId);
                return res.json({
                    success: false,
                    status: 'failed',
                    error: data.msg || 'Video generation failed'
                });
            } else {
                return res.json({
                    success: true,
                    status: 'processing',
                    message: 'Video is being generated (Veo)...'
                });
            }
        } else {
            // Standard Polling (Nano, Flex, Grok) - uses 'state'
            const state = data.data?.state; // waiting, success, fail

            if (state === 'success') {
                // Parse resultJson
                let resultUrls = [];
                try {
                    const resultJson = JSON.parse(data.data.resultJson || '{}');
                    resultUrls = resultJson.resultUrls || [];
                } catch (e) {
                    resultUrls = [];
                }

                taskTypeMap.delete(taskId);

                // Determine result based on expected type
                if (taskType.includes('video')) { // video-grok, video-kling
                    return res.json({
                        success: true,
                        status: 'completed',
                        result: { videoUrl: resultUrls[0] || null }
                    });
                } else {
                    // Image (Nano or Flex)
                    return res.json({
                        success: true,
                        status: 'completed',
                        result: { imageUrl: resultUrls[0] || null }
                    });
                }

            } else if (state === 'fail') {
                taskTypeMap.delete(taskId);
                return res.json({
                    success: false,
                    status: 'failed',
                    error: data.data?.failMsg || data.msg || 'Generation failed'
                });
            } else {
                return res.json({
                    success: true,
                    status: 'processing',
                    message: 'Generation in progress...'
                });
            }
        }

    } catch (error) {
        console.error('[Task Poll Error]', error);
        res.status(500).json({
            success: false,
            status: 'error',
            error: error.message
        });
    }
});

// Text Generation (Groq)
router.post('/text', async (req, res) => {
    try {
        const { prompt, config = {}, contextMemory = {} } = req.body;
        console.log(`[Text Gen Request] Prompt: "${prompt?.substring(0, 50)}...", Model: ${config.model || 'default'}`);

        // Optimize prompt using intelligence layer
        const optimizedPrompt = optimizePrompt(prompt, 'text', contextMemory);

        if (!GROQ_API_KEY || GROQ_API_KEY === 'your_groq_key_here') {
            return res.json({
                success: true,
                mock: true,
                result: `[MOCK] Generated text based on: "${prompt?.substring(0, 50)}..."`,
                optimizedPrompt,
                evaluation: evaluateOutput({ text: `Mock text response for: ${prompt}` }, optimizedPrompt, 'text')
            });
        }

        // Real Groq API call requires key
        const groqModel = mapModelToGroq(config.model || 'openai/gpt-oss-120b');
        console.log(`[Text Gen] Using Groq Model: ${groqModel}`);
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${GROQ_API_KEY}`
            },
            body: JSON.stringify({
                model: groqModel,
                messages: [
                    { role: 'system', content: config.systemPrompt || 'You are a helpful AI assistant.' },
                    { role: 'user', content: optimizedPrompt }
                ],
                temperature: config.temperature ?? 1,
                max_tokens: config.maxTokens || 4096,
                top_p: config.topP ?? 1
            })
        });

        const data = await response.json();

        if (!response.ok) {
            console.error('[Groq API Error Response]', JSON.stringify(data));
            throw new Error(data.error?.message || `Groq API error (${response.status})`);
        }

        if (!data.choices || data.choices.length === 0) {
            console.error('[Groq API Empty Response]', JSON.stringify(data));
            throw new Error('Groq returned no content');
        }

        const generatedText = data.choices[0].message.content;
        const evaluation = evaluateOutput({ text: generatedText }, optimizedPrompt, 'text');

        res.json({
            success: true,
            result: generatedText,
            optimizedPrompt,
            evaluation
        });
    } catch (error) {
        console.error('[Text Gen Error]', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Image Generation with Fallback (Nano -> Flex)
router.post('/image', async (req, res) => {
    try {
        const { prompt, config = {}, contextMemory = {} } = req.body;
        const optimizedPrompt = optimizePrompt(prompt, 'image', contextMemory);
        console.log(`[Image Gen Request] Prompt: "${prompt?.substring(0, 50)}...", Optimized: "${optimizedPrompt?.substring(0, 50)}..."`);

        // MOCK MODE
        if (config.mock || !KEI_AI_API_KEY || KEI_AI_API_KEY === 'your_kei_ai_key_here') {
            // ... mock logic ...
            const mockTaskId = `mock-img-${Date.now()}`;
            taskTypeMap.set(mockTaskId, 'image');
            return res.json({
                success: true,
                mock: true,
                result: { taskId: mockTaskId, taskType: 'image', message: 'Mock Mode', imageUrl: null },
                optimizedPrompt, evaluation: evaluateOutput('Mock image', 'image')
            });
        }

        // --- Model Selection Logic ---
        const modelToUse = config.model || 'nano-banana-pro';
        const useNano = modelToUse !== 'z-image';

        // 1. NANO BANANA PRO (Primary / Default)
        if (useNano) {
            try {
                console.log('[Image Gen] Trying Primary: Nano Banana Pro');
                const response = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${KEI_AI_API_KEY}`
                    },
                    body: JSON.stringify({
                        model: 'nano-banana-pro',
                        input: {
                            prompt: optimizedPrompt,
                            aspect_ratio: config.aspectRatio || mapAspectRatio(config.width, config.height) || '1:1',
                            resolution: config.resolution || '1K',
                            output_format: config.outputFormat || 'png'
                        }
                    })
                });

                const data = await response.json();

                if (data.code === 200) {
                    // Success with primary
                    taskTypeMap.set(data.data.taskId, 'image'); // 'image' implies standard polling
                    return res.json({
                        success: true,
                        result: {
                            taskId: data.data.taskId,
                            taskType: 'image',
                            message: 'Image generation started (Nano Banana Pro)',
                            imageUrl: null
                        },
                        optimizedPrompt,
                        evaluation: evaluateOutput('Image generation active', 'image')
                    });
                } else {
                    throw new Error(data.msg || 'Nano Banana failed');
                }

            } catch (primaryError) {
                console.warn('[Image Gen] Primary model failed, trying fallback:', primaryError.message);
                // Continue execution to Z-Image block below
            }
        }

        // 2. Z-IMAGE (Fallback OR Selected Model)
        console.log(`[Image Gen] Attempting ${useNano ? 'Fallback' : 'Selected Model'}: Z-Image`);

        const zResponse = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${KEI_AI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'z-image',
                input: {
                    prompt: optimizedPrompt,
                    aspect_ratio: config.aspectRatio || mapAspectRatio(config.width, config.height) || '1:1'
                }
            })
        });

        const zData = await zResponse.json();
        console.log('[Image Gen] Z-Image Response:', JSON.stringify(zData));

        if (!zResponse.ok) {
            throw new Error(zData.msg || zData.error?.message || `Z-Image API error (${zResponse.status})`);
        }

        if (zData.code === 200) {
            taskTypeMap.set(zData.data.taskId, 'image');
            return res.json({
                success: true,
                result: {
                    taskId: zData.data.taskId,
                    taskType: 'image',
                    message: `Image generation started (${useNano ? 'Fallback: ' : ''}Z-Image)`,
                    imageUrl: null
                },
                optimizedPrompt,
                evaluation: evaluateOutput('Image generation active', 'image')
            });
        } else {
            throw new Error(zData.msg || 'Z-Image failed');
        }

    } catch (error) {
        console.error('[Image Gen Error]', error);
        res.status(500).json({
            success: false,
            status: 'error',
            error: error.message
        });
    }
});

// Video Generation with Model Selection & Fallback
router.post('/video', async (req, res) => {
    try {
        const { prompt, config = {}, contextMemory = {} } = req.body;
        const optimizedPrompt = optimizePrompt(prompt, 'video', contextMemory);

        // MOCK MODE
        if (config.mock || !KEI_AI_API_KEY || KEI_AI_API_KEY === 'your_kei_ai_key_here') {
            const mockTaskId = `mock-veo-${Date.now()}`;
            taskTypeMap.set(mockTaskId, 'video-veo');
            return res.json({
                success: true,
                mock: true,
                result: { taskId: mockTaskId, taskType: 'video', message: 'Mock Video', videoUrl: null, prompt: optimizedPrompt, duration: config.duration },
                optimizedPrompt, evaluation: evaluateOutput('Mock video', 'video')
            });
        }

        // --- Video Model Selection Logic ---
        // Default: Veo 3 (veo3) or Kling (kling-2.6/image-to-video)
        // User config.model comes from frontend selector
        const modelToUse = config.model || 'veo3';
        const useVeo = modelToUse === 'veo3' || modelToUse === 'veo3_fast';

        // 1. VEO 3.1 (Primary / Default)
        if (useVeo) {
            try {
                console.log('[Video Gen] Trying Primary: Veo 3.1');

                const veoPayload = {
                    prompt: optimizedPrompt,
                    model: config.quality === 'fast' ? 'veo3_fast' : 'veo3',
                    aspect_ratio: config.aspectRatio || '16:9'
                };
                if (config.imageUrl) {
                    veoPayload.imageUrls = [config.imageUrl];
                }

                const response = await fetch('https://api.kie.ai/api/v1/veo/generate', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${KEI_AI_API_KEY}` },
                    body: JSON.stringify(veoPayload)
                });

                const data = await response.json();

                if (data.code === 200) {
                    // Success Primary
                    taskTypeMap.set(data.data.taskId, 'video-veo');
                    return res.json({
                        success: true,
                        result: {
                            taskId: data.data.taskId,
                            taskType: 'video', // Frontend just needs 'video', backend tracks 'video-veo' in map
                            message: 'Video generation started (Veo)',
                            videoUrl: null
                        },
                        optimizedPrompt,
                        evaluation: evaluateOutput('Video active', 'video')
                    });
                } else {
                    throw new Error(data.msg || 'Veo 3.1 failed');
                }

            } catch (primaryError) {
                console.warn('[Video Gen] Primary failed, trying fallback:', primaryError.message);
                // Continue to Fallback (Kling)
            }
        }

        // 2. KLING 2.6 (Fallback OR Selected Model)
        console.log(`[Video Gen] Attempting ${useVeo ? 'Fallback' : 'Selected Model'}: Kling 2.6 Image To Video`);

        const klingPayload = {
            model: 'kling-2.6/image-to-video',
            input: {
                prompt: optimizedPrompt,
                duration: (parseInt(config.duration || '5') > 8 ? '10' : '5'),
                sound: false
            }
        };

        if (config.imageUrl) {
            klingPayload.input.image_urls = [config.imageUrl];
        }

        const fallbackResponse = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${KEI_AI_API_KEY}` },
            body: JSON.stringify(klingPayload)
        });

        const fallbackData = await fallbackResponse.json();
        console.log('[Video Gen] Kling Response:', JSON.stringify(fallbackData));

        if (fallbackData.code === 200) {
            taskTypeMap.set(fallbackData.data.taskId, 'video-kling');
            return res.json({
                success: true,
                result: {
                    taskId: fallbackData.data.taskId,
                    taskType: 'video',
                    message: `Video generation started (${useVeo ? 'Fallback: ' : ''}Kling 2.6)`,
                    videoUrl: null
                },
                optimizedPrompt,
                evaluation: evaluateOutput('Video active (Fallback)', 'video')
            });
        } else {
            throw new Error(fallbackData.msg || 'Video generation failed');
        }

    } catch (error) {
        res.status(500).json({
            success: false,
            status: 'error',
            error: error.message
        });
    }
});

// Helper function to map width/height to Kei.ai aspect ratios
function mapAspectRatio(width, height) {
    if (!width || !height) return '1:1';
    const ratio = width / height;
    if (Math.abs(ratio - 1) < 0.1) return '1:1';
    if (Math.abs(ratio - 16 / 9) < 0.1) return '16:9';
    if (Math.abs(ratio - 9 / 16) < 0.1) return '9:16';
    if (Math.abs(ratio - 4 / 3) < 0.1) return '4:3';
    if (Math.abs(ratio - 3 / 4) < 0.1) return '3:4';
    return '1:1'; // default
}

// Helper function to map dimensions to resolution
function mapResolution(width, height) {
    const maxDim = Math.max(width || 512, height || 512);
    if (maxDim >= 2048) return '4K';
    if (maxDim >= 1024) return '2K';
    return '1K';
}

// Helper function to map models to Groq
function mapModelToGroq(model) {
    // Force llama-3.1-8b-instant for all text generation as requested to avoid TPM limits
    return 'llama-3.1-8b-instant';
}

export default router;
