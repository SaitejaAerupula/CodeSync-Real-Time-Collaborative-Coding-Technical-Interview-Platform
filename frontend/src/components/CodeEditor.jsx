import { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { Play, Save, Loader2 } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

const LANGUAGE_MAP = {
  javascript: 'javascript',
  python: 'python',
  java: 'java',
};

const DEFAULT_CODE = {
  javascript: '// Write your code here\nconsole.log("Hello, CodeSync!");',
  python: '# Write your code here\nprint("Hello, CodeSync!")',
  java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, CodeSync!");\n    }\n}',
};

const CodeEditor = ({
  code,
  language,
  onChange,
  onRun,
  onSave,
  readOnly = false,
  running = false,
  output = '',
  error = '',
}) => {
  const { darkMode } = useTheme();
  const [localLang, setLocalLang] = useState(language || 'javascript');
  const saveTimeout = useRef(null);

  useEffect(() => {
    if (language) setLocalLang(language);
  }, [language]);

  const handleChange = useCallback(
    (value) => {
      onChange?.(value || '', localLang);

      if (onSave) {
        clearTimeout(saveTimeout.current);
        saveTimeout.current = setTimeout(() => onSave(value || '', localLang), 2000);
      }
    },
    [onChange, onSave, localLang]
  );

  const handleLangChange = (e) => {
    const newLang = e.target.value;
    setLocalLang(newLang);
    if (!code) {
      onChange?.(DEFAULT_CODE[newLang], newLang);
    } else {
      onChange?.(code, newLang);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700">
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-4 py-2 dark:border-gray-700 dark:bg-gray-800">
        <div className="flex items-center gap-3">
          <select
            value={localLang}
            onChange={handleLangChange}
            disabled={readOnly}
            className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm dark:border-gray-600 dark:bg-gray-700"
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
          </select>
          {onSave && (
            <span className="text-xs text-gray-400">Auto-save enabled</span>
          )}
        </div>
        <div className="flex gap-2">
          {onSave && (
            <button
              onClick={() => onSave(code, localLang)}
              className="btn-secondary text-xs"
              disabled={readOnly}
            >
              <Save className="h-3.5 w-3.5" /> Save
            </button>
          )}
          {onRun && (
            <button
              onClick={() => onRun(code, localLang)}
              className="btn-primary text-xs"
              disabled={running || readOnly}
            >
              {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Run
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-[300px]">
        <Editor
          height="100%"
          language={LANGUAGE_MAP[localLang]}
          value={code || DEFAULT_CODE[localLang]}
          onChange={handleChange}
          theme={darkMode ? 'vs-dark' : 'light'}
          options={{
            readOnly,
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily: 'JetBrains Mono, monospace',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            wordWrap: 'on',
          }}
        />
      </div>

      {(output || error) && (
        <div className="border-t border-gray-200 dark:border-gray-700">
          <div className="bg-gray-50 px-4 py-2 text-xs font-medium text-gray-500 dark:bg-gray-800">
            Output
          </div>
          <pre
            className={`max-h-40 overflow-auto p-4 font-mono text-sm ${
              error ? 'text-red-500' : 'text-green-600 dark:text-green-400'
            }`}
          >
            {error || output || 'No output'}
          </pre>
        </div>
      )}
    </div>
  );
};

export default CodeEditor;
