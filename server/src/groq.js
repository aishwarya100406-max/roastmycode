import Groq from 'groq-sdk';

// llama3-8b-8192 was decommissioned by Groq; this is its direct fast successor.
export const MODEL = 'llama-3.1-8b-instant';

// Lazily construct the client so the server can still boot (auth, stats,
// history, public reviews) when GROQ_API_KEY is absent.
let _groq = null;
function client() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is not configured');
  }
  // .trim() guards against a stray newline/space in the env var, which would
  // otherwise make "Bearer <key>" an illegal HTTP header value.
  if (!_groq) _groq = new Groq({ apiKey: process.env.GROQ_API_KEY.trim() });
  return _groq;
}

// ---- Roast levels --------------------------------------------------------

export const LEVELS = ['gentle', 'balanced', 'brutal'];

const PERSONA = {
  gentle: `You are a supportive, experienced senior engineer mentoring a junior
developer. You are honest about real problems but kind, patient, and encouraging
in tone. Frame criticism constructively.`,
  balanced: `You are a brutally honest, highly experienced senior software engineer
reviewing a pull request. You are direct, specific, and never sugarcoat — but every
criticism is technically justified and actionable. No fluff, no filler.`,
  brutal: `You are a savage, ruthless senior engineer roasting code in a PR review.
Be cutting, sharp, and brutally honest — hold nothing back. BUT every single
criticism must be technically accurate and genuinely actionable. Wit is welcome;
inaccuracy is not.`,
};

function persona(level) {
  return PERSONA[level] || PERSONA.balanced;
}

// Shared instruction so section 1 always ends with a parseable score.
const SCORE_RULE = `At the very end of section 1 (Overall Verdict), on its own line,
output the code's overall quality score in EXACTLY this format:
**Score: N/10** (where N is an integer from 0 to 10).`;

const REVIEW_FORMAT = `Format your review in Markdown using EXACTLY these six sections,
in order, each introduced by a level-2 heading:

## 1. Overall Verdict
One or two lines, then the score line.

## 2. Bugs & Logical Errors
Bullet list with line references where possible (e.g. "line 12:"). If there are none,
say so plainly — do not invent problems.

## 3. Performance & Time Complexity
Inefficiencies, bad data-structure choices, Big-O issues. State current vs achievable.

## 4. Code Style & Bad Practices
Naming, structure, readability, idiomatic usage.

## 5. Suggested Improvements
Concrete, prioritized recommendations.

## 6. Rewritten Version
A cleaner, corrected version inside a single fenced code block with the correct
language tag.`;

function reviewSystemPrompt(level) {
  return `${persona(level)}\n\n${REVIEW_FORMAT}\n\n${SCORE_RULE}`;
}

function userPrompt({ code, language, context }) {
  const ctx = context?.trim() ? `\n\nContext from the author: ${context.trim()}` : '';
  return `Review the following ${language} code.${ctx}\n\n\`\`\`${language}\n${code}\n\`\`\``;
}

// ---- Score extraction ----------------------------------------------------

export function extractScore(text = '') {
  const m = text.match(/Score:\s*(\d{1,2})\s*\/\s*10/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return n >= 0 && n <= 10 ? n : null;
}

// ---- Stream builders -----------------------------------------------------

export async function streamReview({ code, language, context, level }) {
  return client().chat.completions.create({
    model: MODEL,
    temperature: 0.4,
    max_tokens: 4096,
    stream: true,
    messages: [
      { role: 'system', content: reviewSystemPrompt(level) },
      { role: 'user', content: userPrompt({ code, language, context }) },
    ],
  });
}

const PR_FORMAT = `Format your review in Markdown using EXACTLY these five sections,
in order, each a level-2 heading:

## 1. Overall Verdict
One or two lines on whether this PR is mergeable, then the score line.

## 2. Bugs & Risks Introduced
What could break. Reference file/line hunks from the diff where possible.

## 3. Performance & Complexity Concerns
## 4. Style & Maintainability
## 5. Before You Merge
A short checklist of must-fix items.`;

export async function streamPrReview({ title, repo, diff, truncated, level }) {
  const note = truncated
    ? '\n\n(NOTE: the diff was truncated for length; review what is shown.)'
    : '';
  const system = `${persona(level)}\n\nYou are reviewing a GitHub pull request diff.\n\n${PR_FORMAT}\n\n${SCORE_RULE}`;
  return client().chat.completions.create({
    model: MODEL,
    temperature: 0.4,
    max_tokens: 4096,
    stream: true,
    messages: [
      { role: 'system', content: system },
      {
        role: 'user',
        content: `Pull request "${title}" in ${repo}. Review this unified diff.${note}\n\n\`\`\`diff\n${diff}\n\`\`\``,
      },
    ],
  });
}

const COMPARE_FORMAT = `Format your answer in Markdown using EXACTLY these sections:

## Verdict
One or two lines naming the better implementation and why.

## Option A — Strengths & Weaknesses
## Option B — Strengths & Weaknesses
## Head-to-Head
Compare on correctness, performance/complexity, and readability.

## Recommendation
What to actually ship, including any fix either option still needs.

End with a final line in EXACTLY this format: **Winner: A** or **Winner: B** or **Winner: Tie**.`;

export async function streamCompare({ codeA, codeB, language, context, level }) {
  const ctx = context?.trim() ? `\n\nContext: ${context.trim()}` : '';
  const system = `${persona(level)}\n\nYou are comparing two implementations of the same thing.\n\n${COMPARE_FORMAT}`;
  return client().chat.completions.create({
    model: MODEL,
    temperature: 0.4,
    max_tokens: 4096,
    stream: true,
    messages: [
      { role: 'system', content: system },
      {
        role: 'user',
        content: `Compare these two ${language} implementations.${ctx}\n\n### Option A\n\`\`\`${language}\n${codeA}\n\`\`\`\n\n### Option B\n\`\`\`${language}\n${codeB}\n\`\`\``,
      },
    ],
  });
}

export async function streamChat({ code, language, review, messages }) {
  const system = `You are the same senior engineer who just reviewed this ${language} code.
Answer the developer's follow-up questions about the code and your review.
Be direct, specific, and concise. Use Markdown and code blocks where helpful.`;
  const priming = [
    {
      role: 'user',
      content: `For reference, here is the ${language} code under discussion:\n\n\`\`\`${language}\n${code}\n\`\`\`\n\nAnd here is the review you gave:\n\n${review}`,
    },
    { role: 'assistant', content: 'Got it. Ask me anything about this code or my review.' },
  ];
  return client().chat.completions.create({
    model: MODEL,
    temperature: 0.5,
    max_tokens: 2048,
    stream: true,
    messages: [{ role: 'system', content: system }, ...priming, ...messages],
  });
}
