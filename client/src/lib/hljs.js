// Slim highlight.js build — register only the languages we support plus the
// ones the AI is likely to emit in its rewrite blocks. Keeps the bundle small.
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import java from 'highlight.js/lib/languages/java';
import cpp from 'highlight.js/lib/languages/cpp';
import go from 'highlight.js/lib/languages/go';
import plaintext from 'highlight.js/lib/languages/plaintext';
import diff from 'highlight.js/lib/languages/diff';

hljs.registerLanguage('python', python);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('java', java);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('go', go);
// Needed for fallbacks (plaintext) and PR diffs (diff) — the core build does
// not bundle these automatically.
hljs.registerLanguage('plaintext', plaintext);
hljs.registerLanguage('diff', diff);

// Map our dropdown labels to highlight.js language ids.
export const HLJS_LANG = {
  Python: 'python',
  JavaScript: 'javascript',
  Java: 'java',
  'C++': 'cpp',
  TypeScript: 'typescript',
  Go: 'go',
};

export default hljs;
