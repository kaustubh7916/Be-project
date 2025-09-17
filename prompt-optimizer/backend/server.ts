const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require('@google/generative-ai');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(bodyParser.json());

// Simple rule-based prompt optimizer (enhanced)
function ruleBasedOptimize(prompt) {
  if (!prompt || typeof prompt !== 'string') return prompt;
  // Normalize whitespace
  let p = prompt.replace(/\s+/g, ' ').trim();
  // Collapse excessive repeated letters (3+ -> 1)
  p = p.replace(/([a-zA-Z])\1{2,}/g, '$1');
  // Common typo corrections (extend as needed)
  const corrections = new Map([
    ['idont', "I don't"],
    ['dont', "don't"],
    ['cant', "can't"],
    ['wont', "won't"],
    ['annme', 'name'],
    ['nmame', 'name'],
    ['myy', 'my'],
    ['hiii', 'hi'],
    ['hii', 'hi'],
    ['hiiii', 'hi'],
    ['singhh', 'singh'],
    ['shirdii', 'shirdi'],
  ]);
  p = p
    .split(' ')
    .map((w) => {
      const bare = w.toLowerCase();
      if (corrections.has(bare)) return corrections.get(bare);
      return w;
    })
    .join(' ');
  // Remove filler phrases
  p = p.replace(/\b(please|can you|could you|would you|i want to|i need to|i would like to)\b/gi, '').trim();
  // Shorten verbose phrases
  p = p.replace(/\bin order to\b/gi, 'to');
  // Deduplicate consecutive duplicate words
  p = p.replace(/\b(\w+)\s+\1\b/gi, '$1');
  // Sentence case: capitalize first letter if seems like a sentence
  p = p.replace(/^\s*([a-z])/, (m, g1) => g1.toUpperCase());
  // Ensure trailing punctuation for statements
  if (!/[.!?]$/.test(p)) p = p + '.';
  return p;
}

// Clean a line returned by LLM: strip bullets, numbering, markdown labels and quotes
function cleanOptimizedLine(line) {
  let s = line.trim();
  // Strip markdown bullets / numbering
  s = s.replace(/^\s*(?:[-*•]+\s*|\d+\.|\d+\)|\([a-zA-Z]\)\s*)/, '');
  // Strip Option-style labels like: **Option 4 (text):**
  s = s.replace(/^\s*(?:\*\*)?Option\s*\d+[^:]*:\s*(?:\*\*)?/i, '');
  // Strip leading/trailing quotes
  s = s.replace(/^"+|"+$/g, '').replace(/^'+|'+$/g, '');
  // Final trim
  s = s.trim();
  return s;
}

app.post('/api/optimize', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || typeof prompt !== 'string') {
    return res.status(400).json({ error: 'Prompt is required.' });
  }
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Gemini API key not set.' });
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    // Rule-based optimization
    const rulePrompt = ruleBasedOptimize(prompt);
    const origTokenResp = await model.countTokens(prompt);
    const ruleTokenResp = await model.countTokens(rulePrompt);
    const initialTokens = origTokenResp.totalTokens;
    const ruleTokens = ruleTokenResp.totalTokens;
    const TOKEN_COST = 0.000002;
    const costBefore = initialTokens * TOKEN_COST;
    const costAfterRule = ruleTokens * TOKEN_COST;
    const costSavedRule = Math.max(costBefore - costAfterRule, 0);

    // LLM optimization with explicit plain-output instruction
    const systemPrompt = `You are a prompt optimizer. Given a user prompt, generate 3-4 improved versions that are clearer, more specific, and likely to yield better results from an AI. Return only the rewritten prompts as separate plain lines: no numbering, no labels, no markdown, no explanations, no quotes.`;
    const result = await model.generateContent([systemPrompt, rulePrompt]);
    const text = result.response.text();
    const optimizedPromptsArr = text
      .split(/\n+/)
      .map(line => cleanOptimizedLine(line))
      .filter(line => line.length > 0);

    // Enforce token constraint: optimized must be <= original
    const optimizedFromLLM = await Promise.all(
      optimizedPromptsArr.map(async (optPrompt) => {
        const optTokenResp = await model.countTokens(optPrompt);
        const optimizedTokens = optTokenResp.totalTokens;
        if (optimizedTokens > initialTokens) return null;
        const costAfter = optimizedTokens * TOKEN_COST;
        const costSaved = Math.max(costBefore - costAfter, 0);
        let suggestion = 'General purpose';
        if (/code|function|script|algorithm/i.test(optPrompt)) suggestion = 'Best for code generation';
        else if (/explain|describe|summarize/i.test(optPrompt)) suggestion = 'Best for explanations';
        else if (/list|steps|instructions/i.test(optPrompt)) suggestion = 'Best for step-by-step tasks';
        return {
          text: optPrompt,
          initialTokens,
          optimizedTokens,
          costSaved: +costSaved.toFixed(6),
          suggestion,
          method: 'llm',
        };
      })
    );

    const responseItems = [];
    // Include rule-based only if it's not longer than original
    if (rulePrompt && rulePrompt !== prompt && ruleTokens <= initialTokens) {
      responseItems.push({
        text: rulePrompt,
        initialTokens,
        optimizedTokens: ruleTokens,
        costSaved: +costSavedRule.toFixed(6),
        suggestion: 'Rule-based concise version',
        method: 'rule-based',
      });
    }
    for (const item of optimizedFromLLM) if (item) responseItems.push(item);

    if (responseItems.length === 0) {
      return res.status(200).json({ optimizedPrompts: [], message: 'Please enter a more specific prompt.' });
    }
    res.json({ optimizedPrompts: responseItems });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to optimize prompt.' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
