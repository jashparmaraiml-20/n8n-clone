/**
 * Test script to verify Kei.ai API credentials and check available credits
 * Run with: node test-api-credits.mjs YOUR_KEI_AI_KEY YOUR_OPENAI_KEY
 */

const KEI_AI_API_KEY = process.argv[2];
const OPENAI_API_KEY = process.argv[3];

if (!KEI_AI_API_KEY) {
    console.log('❌ Usage: node test-api-credits.mjs YOUR_KEI_AI_KEY [YOUR_OPENAI_KEY]');
    process.exit(1);
}

console.log('🧪 Testing API Credentials...\n');

// Test Kei.ai API
async function testKeiAI() {
    console.log('📡 Testing Kei.ai API...');
    console.log(`   Using key: ${KEI_AI_API_KEY.substring(0, 10)}...`);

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
                    prompt: 'a simple test image',
                    aspect_ratio: '1:1',
                    resolution: '1K',
                    output_format: 'png'
                }
            })
        });

        const data = await response.json();

        console.log(`   Response status: ${response.status}`);
        console.log(`   Response code: ${data.code}`);

        if (data.code === 200) {
            console.log('✅ Kei.ai API Key is VALID');
            console.log('✅ Image generation task created successfully');
            console.log(`   Task ID: ${data.data?.taskId || 'N/A'}`);
            console.log('   💰 You have sufficient credits for image generation\n');
        } else if (data.code === 401 || data.code === 403) {
            console.log('❌ Kei.ai API Key is INVALID or EXPIRED');
            console.log(`   Error: ${data.msg || data.message}\n`);
        } else if (data.code === 402 || data.msg?.includes('insufficient') || data.msg?.includes('balance')) {
            console.log('⚠️  Kei.ai API Key is valid but INSUFFICIENT CREDITS');
            console.log(`   Error: ${data.msg || data.message}`);
            console.log(`   Current balance: Check your account at https://kie.ai\n`);
        } else {
            console.log(`⚠️  Unexpected response (code: ${data.code})`);
            console.log(`   Message: ${data.msg || data.message}`);
            console.log('   Full response:');
            console.log(JSON.stringify(data, null, 2));
            console.log();
        }
    } catch (error) {
        console.log('❌ Failed to connect to Kei.ai API');
        console.log(`   Error: ${error.message}\n`);
    }
}

// Test OpenAI API
async function testOpenAI() {
    if (!OPENAI_API_KEY) {
        console.log('⚠️  OpenAI API key not provided, skipping...\n');
        return;
    }

    console.log('📡 Testing OpenAI API...');
    console.log(`   Using key: ${OPENAI_API_KEY.substring(0, 10)}...`);

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: [{ role: 'user', content: 'say hi' }],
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
