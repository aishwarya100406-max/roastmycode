import Editor from 'react-simple-code-editor';
import hljs, { HLJS_LANG } from '../lib/hljs.js';

export default function CodeInput({ value, onChange, language }) {
  const langId = HLJS_LANG[language] || 'plaintext';

  return (
    <div className="code-editor overflow-auto rounded-lg border border-zinc-800 bg-zinc-900 font-mono text-sm">
      <Editor
        value={value}
        onValueChange={onChange}
        highlight={(code) =>
          hljs.highlight(code, { language: langId }).value
        }
        padding={16}
        placeholder={`// Paste your ${language} code here...`}
        textareaClassName="hljs"
        preClassName="hljs"
        style={{ minHeight: 360, fontFamily: 'inherit', fontSize: 14 }}
      />
    </div>
  );
}
