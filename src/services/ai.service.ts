import OpenAI from 'openai';
import { env } from '../config/env';
import { AppError } from '../utils/AppError';

let client: OpenAI | null = null;

// Groq exposes an OpenAI-compatible API (same request/response shape as OpenAI's SDK expects),
// just at a different base URL and with different model names. Pointing the official `openai`
// SDK at Groq's endpoint lets us reuse it without a separate Groq-specific library.
function getClient(): OpenAI {
  if (!env.groqApiKey) {
    throw new AppError(
      'AI description generation is not configured on this server (missing GROQ_API_KEY)',
      503
    );
  }
  if (!client) {
    client = new OpenAI({ apiKey: env.groqApiKey, baseURL: 'https://api.groq.com/openai/v1' });
  }
  return client;
}

export async function generateTaskDescription(title: string): Promise<string> {
  const openai = getClient();

  const completion = await openai.chat.completions.create({
    model: 'openai/gpt-oss-20b',
    messages: [
      {
        role: 'system',
        content:
          'You write short, clear task descriptions (1-2 sentences) for a project management app, based only on the task title the user gives you. Reply with only the description text, no preamble or quotes.',
      },
      { role: 'user', content: `Task title: "${title}"` },
    ],
    // openai/gpt-oss models spend some of this budget on an internal reasoning trace before
    // producing the final answer, so this needs headroom well beyond the ~50 tokens the actual
    // 1-2 sentence description needs, or the response can get cut off with empty content.
    max_tokens: 400,
  });

  const description = completion.choices[0]?.message?.content?.trim();
  if (!description) {
    throw new AppError('AI did not return a description', 502);
  }
  return description;
}
