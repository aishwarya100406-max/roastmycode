import { useMemo } from 'react';
import { Marked } from 'marked';
import hljs from '../lib/hljs.js';

// Dedicated Marked instance so options don't leak globally.
const marked = new Marked({
  breaks: true,
  gfm: true,
  renderer: {
    // marked v14 passes the code token object: { text, lang, escaped }.
    code({ text, lang }) {
      const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
      let highlighted;
      try {
        highlighted = hljs.highlight(text, { language }).value;
      } catch {
        // Never let a highlight failure blank the page.
        highlighted = hljs.highlight(text, { language: 'plaintext' }).value;
      }
      return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`;
    },
  },
});

export default function ReviewMarkdown({ text }) {
  const html = useMemo(() => {
    try {
      return marked.parse(text || '');
    } catch {
      // Fall back to escaped plain text if mid-stream markdown is malformed.
      const div = document.createElement('div');
      div.textContent = text || '';
      return `<pre>${div.innerHTML}</pre>`;
    }
  }, [text]);

  return <div className="review-md" dangerouslySetInnerHTML={{ __html: html }} />;
}
