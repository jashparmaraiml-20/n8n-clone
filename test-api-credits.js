/**
 * Test script to verify Gemini API credentials
 * Run with: node test-api-credits.js
 */

import 'dotenv/config';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

console.log('🧪 Testing API Credentials...\n');

async function testGemini() {
    console.log('📡 Testing Gemini API...');

    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
        console.log('❌ GEMINI_API_KEY not set in .env file\n');
        return;
    }

    try {
        const response = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': GEMINI_API_KEY,
                },
                body: JSON.stringify({
                    contents: [
                        {
                            parts: [{ text: 'Reply with exactly: OK' }],
                        },
                    ],
                    generationConfig: {
                        maxOutputTokens: 10,
                    },
                }),
            }
        );

        const data = await response.json();

        if (response.ok && data.candidates?.[0]?.content?.parts?.length) {
            console.log('✅ Gemini API Key is VALID');
            console.log('✅ Text generation working');
            console.log('   💡 Veo 3.1 video generation requires a paid Gemini API tier\n');
        } else if (response.status === 401 || response.status === 403) {
            console.log('❌ Gemini API Key is INVALID or EXPIRED');
            console.log(`   Error: ${data.error?.message}\n`);
        } else if (response.status === 429) {
            console.log('⚠️  Gemini API Key is valid but RATE LIMITED');
            console.log(`   Error: ${data.error?.message}\n`);
        } else {
            console.log(`⚠️  Unexpected response (status: ${response.status})`);
            console.log(`   Message: ${data.error?.message || JSON.stringify(data)}\n`);
        }
    } catch (error) {
        console.log('❌ Failed to connect to Gemini API');
        console.log(`   Error: ${error.message}\n`);
    }
}

(async () => {
    await testGemini();
    console.log('✨ Testing complete!');
})();
