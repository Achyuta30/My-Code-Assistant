import React, { useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language?: string;
  theme?: string;
  readOnly?: boolean;
  height?: string;
  placeholder?: string;
  options?: object;
}

const CodeEditor: React.FC<CodeEditorProps> = ({
  value,
  onChange,
  language = 'javascript',
  theme = 'vs-dark',
  readOnly = false,
  height = '400px',
  placeholder = 'Put code here...',
  options = {},
}) => {
  const editorRef = useRef<any>(null);

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;
    
    // Configure Monaco editor with language support
    editor.updateOptions({
      fontSize: 14,
      lineHeight: 20,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      wordWrap: 'on',
      folding: true,
      lineNumbers: 'on',
      renderLineHighlight: 'all',
      selectOnLineNumbers: true,
      automaticLayout: true,
      ...options,
    });

    // placeholder support
    if (!value && placeholder) {
      editor.setValue('');
      const placeholderDecoration = editor.deltaDecorations([], [
        {
          range: new monaco.Range(1, 1, 1, 1),
          options: {
            afterContentClassName: 'editor-placeholder',
          },
        },
      ]);

      // Remove placeholder when starts typing
      const disposable = editor.onDidChangeModelContent(() => {
        if (editor.getValue()) {
          editor.deltaDecorations(placeholderDecoration, []);
          disposable.dispose();
        }
      });
    }
  };

  const handleChange = (newValue: string | undefined) => {
    if (newValue !== undefined) {
      onChange(newValue);
    }
  };

  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.getValue()) {
      editorRef.current.setValue(value);
    }
  }, [value]);

  return (
    <div className="code-editor-container" style={{ height }}>
      <Editor
        height="100%"
        language={language}
        theme={theme}
        value={value}
        onChange={handleChange}
        onMount={handleEditorDidMount}
        options={{
          readOnly,
          ...options,
        }}
        loading={
          <div className="editor-loading">
            <div className="loading-spinner"></div>
            <span>Loading editor...</span>
          </div>
        }
      />
      <style>{`
        .code-editor-container {
          border: 1px solid #e0e0e0;
          border-radius: 4px;
          overflow: hidden;
        }

        .editor-loading {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 100%;
          gap: 12px;
          background: #1e1e1e;
          color: #fff;
        }

        .loading-spinner {
          width: 24px;
          height: 24px;
          border: 2px solid #444;
          border-top: 2px solid #007acc;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        :global(.editor-placeholder::after) {
          content: '${placeholder}';
          color: #8c8c8c;
          font-style: italic;
          pointer-events: none;
        }
      `}</style>
    </div>
  );
};

export default CodeEditor;