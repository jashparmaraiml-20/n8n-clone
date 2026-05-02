/**
 * Test script to verify Kei.ai API credentials and check available credits
 * Run with: node test-api-credits.js
 */

import 'dotenv/config';
import fetch from 'node-fetch';

const KEI_AI_API_KEY = process.env.KEI_AI_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

console.log('🧪 Testing API Credentials...\n');

// Test Kei.ai API
async function testKeiAI() {
    console.log('📡 Testing Kei.ai API...');

    if (!KEI_AI_API_KEY || KEI_AI_API_KEY === 'your_kei_ai_key_here') {
        console.log('❌ KEI_AI_API_KEY not set in .env file\n');
        return;
    }

    try {
        // Try to create a simple image generation task to test credits
        const response = await fetch('https://api.kie.ai/api/v1/jobs/createTask', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${KEI_AI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'nano-banana-pro',
                input: {
                    prompt: 'test image',
                    aspect_ratio: '1:1',
                    resolution: '1K',
                    output_format: 'png'
                }
            })
        });

        const data = await response.json();

        if (data.code === 200) {
            console.log('✅ Kei.ai API Key is VALID');
            console.log('✅ Image generation task created successfully');
            console.log(`   Task ID: ${data.data?.taskId || 'N/A'}`);
            console.log('   💰 You have sufficient credits for image generation\n');
        } else if (data.code === 401 || data.code === 403) {
            console.log('❌ Kei.ai API Key is INVALID or EXPIRED');
            console.log(`   Error: ${data.msg || data.message}\n`);
        } else if (data.code === 402) {
            console.log('⚠️  Kei.ai API Key is valid but INSUFFICIENT CREDITS');
            console.log(`   Error: ${data.msg || data.message}\n`);
        } else {
            console.log(`⚠️  Unexpected response (code: ${data.code})`);
            console.log(`   Message: ${data.msg || data.message}\n`);
        }
    } catch (error) {
        console.log('❌ Failed to connect to Kei.ai API');
        console.log(`   Error: ${error.message}\n`);
    }
}

// Test OpenAI API
async function testOpenAI() {
    console.log('📡 Testing OpenAI API...');

    if (!OPENAI_API_KEY || OPENAI_API_KEY === 'your_openai_key_here') {
        console.log('❌ OPENAI_API_KEY not set in .env file\n');
        return;
    }

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: 'test' }],
                max_tokens: 5
            })
        });

        const data = await response.json();

        if (response.ok) {
            console.log('✅ OpenAI API Key is VALID');
            console.log('✅ Text generation working');
            console.log('   💰 You have sufficient credits for text generation\n');
        } else if (response.status === 401) {
            console.log('❌ OpenAI API Key is INVALID');
            console.log(`   Error: ${data.error?.message}\n`);
        } else if (response.status === 429) {
            console.log('⚠️  OpenAI API Key is valid but RATE LIMITED or INSUFFICIENT CREDITS');
            console.log(`   Error: ${data.error?.message}\n`);
        } else {
            console.log(`⚠️  Unexpected response (status: ${response.status})`);
            console.log(`   Message: ${data.error?.message}\n`);
        }
    } catch (error) {
        console.log('❌ Failed to connect to OpenAI API');
        console.log(`   Error: ${error.message}\n`);
    }
}

// Run tests
(async () => {
    await testKeiAI();
    await testOpenAI();
    console.log('✨ Testing complete!');
})();
