import OpenAI from 'openai';
import dotenv from 'dotenv';

dotenv.config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const openaiClient = OPENAI_API_KEY ? new OpenAI({ apiKey: OPENAI_API_KEY }) : null;

function simpleRuleBasedQuote(usageLiters) {
  // usageLiters: number (daily usage in liters)
  if (usageLiters == null) {
    const tips = [
      'Track your daily water to build better habits — small changes add up.',
      'Try taking shorter showers today — even one minute less saves liters!',
      'Fix leaks early: a slow drip can waste many liters per day.'
    ];
    return tips[Math.floor(Math.random() * tips.length)];
  }

  if (usageLiters < 50) {
    return `Great job — your daily water usage (~${usageLiters}L) is low. Keep it up!`;
  }
  if (usageLiters < 150) {
    return `You're doing okay. At ~${usageLiters}L/day, try small steps like shorter showers to reduce it.`;
  }
  return `High usage detected (~${usageLiters}L/day). Check for leaks and consider water-saving fixtures.`;
}

export const getDailyQuote = async (req, res) => {
  try {
    // Accept usage as query or body param
    const usage = req.query.usage ?? req.body?.usage;
    const usageNum = usage != null ? Number(usage) : null;

    // If OpenAI key is present, try to generate a friendly quote
    if (openaiClient) {
      try {
        const prompt = usageNum != null
          ? `Write a short (1-2 sentence) friendly, motivating quote about water usage for someone who uses approximately ${usageNum} liters per day. Include one practical tip.`
          : 'Write a short (1-2 sentence) friendly, motivating quote about reducing everyday water usage. Include one practical tip.';

        const completion = await openaiClient.chat.completions.create({
          model: OPENAI_MODEL,
          messages: [
            { role: 'system', content: 'You are a friendly assistant that writes short motivational tips about water usage.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 80,
          temperature: 0.7
        });

        const text = completion.choices?.[0]?.message?.content?.trim();
        if (text) {
          return res.json({ source: 'openai', quote: text });
        }
      } catch (openErr) {
        console.error('OpenAI error:', openErr?.message ?? openErr);
        // fall back to rule-based
      }
    }

    // Fallback: rule-based generator
    const quote = simpleRuleBasedQuote(usageNum);
    return res.json({ source: 'rules', quote });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to generate quote', error: error.message });
  }
};
