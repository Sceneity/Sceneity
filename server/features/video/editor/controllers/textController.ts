import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import { CREDIT_COSTS } from '../../../../config/pricing.js';
import { chargeCreditsForRequest } from './creditUtils.js';

export async function generateText(req: any, res: any) {
  try {
    const { prompt, type } = req.body;
    
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Prompt is required for text generation.' });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'OPENAI_API_KEY is not configured on the server.' });
    }

    let systemPrompt = "You are a creative video editing assistant.";
    if (type === 'script') {
      systemPrompt += " Write a compelling video script based on the user's prompt. Keep it concise, engaging, and format it clearly.";
    } else if (type === 'title') {
      systemPrompt += " Generate 3-5 catchy, high-performing video titles based on the user's prompt. Keep them punchy.";
    } else if (type === 'caption') {
      systemPrompt += " Write an engaging social media caption with a few relevant hashtags for the user's video prompt.";
    }

    // Call OpenAI Chat Completions API
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-4o-mini', // or 'gpt-3.5-turbo'
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        max_tokens: 500,
        temperature: 0.7,
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 60000 // 1 min timeout
      }
    );

    const generatedText = response.data.choices[0]?.message?.content;
    
    if (!generatedText) {
      throw new Error('No text generated from OpenAI.');
    }

    const creditResult = await chargeCreditsForRequest(
      req,
      CREDIT_COSTS.video_editor_text,
      'video_editor_text'
    );

    res.status(201).json({
      success: true,
      media: {
        id: uuidv4(),
        name: `AI Generated ${type || 'Text'}`,
        text: generatedText.trim(),
        kind: 'generated_text',
        createdAt: new Date().toISOString(),
      },
      ...creditResult,
    });
  } catch (err: any) {
    console.error('AI Text generation error:', err.response?.data || err.message);
    res.status(err.status || 500).json({ error: 'Failed to generate text: ' + (err.response?.data?.error?.message || err.message), creditsNeeded: err.creditsNeeded });
  }
}
