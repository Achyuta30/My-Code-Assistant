import React, { useState, useCallback, memo, useEffect, useRef } from 'react';
import { useAsyncOperation } from '../../hooks/useApi';
import { DebuggingResult } from '../../types';
import { PROGRAMMING_LANGUAGES } from '../../utils/constants';
import LoadingSpinner from '../LoadingSpinner';
import ErrorMessage from '../ErrorMessage';
import CodeEditor from '../CodeEditor';
import { Bug, Copy, Download } from 'lucide-react';
import styles from './DebuggingAssistance.module.css';

const DebuggingAssistance: React.FC = () => {
  const [code, setCode] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [errorMessage, setErrorMessage] = useState('');
  const [context, setContext] = useState('');
  const [debugResult, setDebugResult] = useState<DebuggingResult | null>(null);
  
  // resizable layout
  const [codeWidth, setCodeWidth] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  
  // resize ref
  const containerRef = useRef<HTMLDivElement>(null);
  
  const { loading, error, execute } = useAsyncOperation();

  useEffect(() => {
    const handleHistoryRestore = (event: any) => {
      console.log('Debug history restore triggered:', event.detail);
      if (event.detail.code && event.detail.result) {
        setCode(event.detail.code);
        setSelectedLanguage(event.detail.language || 'javascript');
        setErrorMessage(event.detail.errorMessage || '');
        setContext(event.detail.context || '');
        setDebugResult({
          issues: [
            {
              type: 'error' as const,
              description: 'Previous debugging analysis',
              solution: event.detail.result,
            }
          ],
          explanation: event.detail.result,
          fixedCode: undefined
        });
      }
    };

    window.addEventListener('restoreDebugHistory', handleHistoryRestore);
    return () => window.removeEventListener('restoreDebugHistory', handleHistoryRestore);
  }, []);

  // Allow user to resize debug panels
  const handleSplitterMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  // handle resize
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    
    const container = containerRef.current;
    if (!container) return;
    
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    
    // 0%-100% range
    const newWidth = Math.max(0, Math.min(100, percentage));
    setCodeWidth(newWidth);
  }, [isDragging]);

  // stop dragging
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Set up mouse tracking for panel resizing
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleDebug = useCallback(async () => {
    if (!code.trim() || loading) return;

    const response = await execute(
      async () => {
        const baseUrl = import.meta.env.PROD ? '' : 'http://localhost:3001';
        const res = await fetch(`${baseUrl}/api/ai/debug`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: code.trim(),
            language: selectedLanguage,
            error: errorMessage.trim() || undefined,
            context: context.trim() || undefined,
          })
        });
        return res.json();
      },
      undefined
    );

    if (response && typeof response === 'object' && 'success' in response && response.success && 'data' in response && response.data) {
      const debugData = response.data as any;
      setDebugResult(debugData);
      
      // Add debug session to history
      console.log('DebuggingAssistance: Attempting to save to history');
      console.log('addToHistory function available:', !!(window as any).addToHistory);
      console.log('debugData.explanation:', !!debugData.explanation);
      if ((window as any).addToHistory && debugData.explanation) {
        console.log('DebuggingAssistance: Saving to history now!');
        (window as any).addToHistory({
          type: 'debug',
          title: errorMessage ? `Debug: ${errorMessage.substring(0, 40)}...` : 'Debug code analysis',
          content: code.trim(),
          result: debugData.explanation,
          language: selectedLanguage,
          context: errorMessage || context
        });
      } else {
        console.log('DebuggingAssistance: NOT saving to history - function or data missing');
      }
    }
  }, [code, selectedLanguage, errorMessage, context, execute, loading]);


  const clearAll = useCallback(() => {
    setCode('');
    setErrorMessage('');
    setContext('');
    setDebugResult(null);
    setCodeWidth(50);
  }, []);


  const copyToClipboard = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  }, []);

  const downloadCode = useCallback((codeContent: string, filename: string) => {
    const extensions: Record<string, string> = {
      javascript: 'js', typescript: 'ts', python: 'py', java: 'java',
      csharp: 'cs', cpp: 'cpp', c: 'c', go: 'go', rust: 'rs',
    };

    const extension = extensions[selectedLanguage] || 'txt';
    const fullFilename = `${filename}.${extension}`;
    
    const blob = new Blob([codeContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = fullFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [selectedLanguage]);


  const formatSolution = (solution: string) => {
    // Enhanced patterns to detect code blocks and separate explanation from code
    const codeBlockRegex = /```[\w]*\n?([\s\S]*?)\n?```/g;
    const parts = [];
    let lastIndex = 0;
    let match;

    // Process explicit code blocks first
    while ((match = codeBlockRegex.exec(solution)) !== null) {
      // Add text before the code block
      if (match.index > lastIndex) {
        const textPart = solution.substring(lastIndex, match.index).trim();
        if (textPart) {
          parts.push({ type: 'text', content: textPart });
        }
      }
      
      // Add the code block
      parts.push({ type: 'code', content: match[1].trim() });
      lastIndex = match.index + match[0].length;
    }
    
    // Add remaining text after last code block
    if (lastIndex < solution.length) {
      const remainingText = solution.substring(lastIndex).trim();
      if (remainingText) {
        parts.push({ type: 'text', content: remainingText });
      }
    }
    
    // If no explicit code blocks found, intelligently parse content
    if (parts.length === 0) {
      const lines = solution.trim().split('\n');
      let currentSection = { type: 'text', lines: [] as string[] };
      const sections = [];
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmedLine = line.trim();
        
        if (!trimmedLine) {
          // Add an empty line if the section is not empty
          if (currentSection.lines.length > 0) {
            currentSection.lines.push('');
          }
          continue;
        }
        
        // Enhanced code detection patterns
        const codePatterns = [
          // Programming language keywords
          /^(function|def|class|public|private|protected|static|const|let|var|if|else|for|while|return|import|export)\s+/,
          // Function calls and assignments
          /^[a-zA-Z_][a-zA-Z0-9_]*\s*\([^)]*\)\s*[{;]?\s*$/,
          /^[a-zA-Z_][a-zA-Z0-9_]*\s*[=:]\s*[^;]+[;]?\s*$/,
          // Control structures
          /^\s*(if|else|for|while|try|catch|switch)\s*\(/,
          // Code with braces or brackets
          /[{}\[\]]/,
          // Line starts with indentation
          /^\s{4,}/,
          // Comments
          /^\s*(\/\/|\/\*|\#)/,
          // HTML/XML tags
          /^\s*<[^>]+>/,
          // CSS properties
          /^\s*[a-zA-Z-]+\s*:\s*[^;]+;?\s*$/
        ];
        
        const isCodeLine = codePatterns.some(pattern => pattern.test(line));
        
        // Check for problem/solution separators
        const isProblemIndicator = /^(Problem|Issue|Bug|Error|\*\*.*FOUND.*\*\*)(\s|:)/i.test(trimmedLine);
        const isSolutionIndicator = /^(Solution|Fix|Fixed\s+Code|Corrected|Answer|\*\*.*FIXED.*\*\*)(\s|:)/i.test(trimmedLine);
        
        if (isProblemIndicator || isSolutionIndicator) {
          // Finish current section
          if (currentSection.lines.length > 0) {
            sections.push({ ...currentSection, content: currentSection.lines.join('\n').trim() });
          }
          // Start new text section
          currentSection = { type: 'text', lines: [trimmedLine] };
        } else if (isCodeLine) {
          // End the section if we are in text mode
          if (currentSection.type === 'text' && currentSection.lines.length > 0) {
            sections.push({ ...currentSection, content: currentSection.lines.join('\n').trim() });
            currentSection = { type: 'code', lines: [] };
          } else if (currentSection.type !== 'code') {
            currentSection = { type: 'code', lines: [] };
          }
          currentSection.lines.push(line);
        } else {
          // Regular text line
          if (currentSection.type === 'code' && currentSection.lines.length > 0) {
            sections.push({ ...currentSection, content: currentSection.lines.join('\n').trim() });
            currentSection = { type: 'text', lines: [] };
          } else if (currentSection.type !== 'text') {
            currentSection = { type: 'text', lines: [] };
          }
          currentSection.lines.push(trimmedLine);
        }
      }
      
      // Add the last section
      if (currentSection.lines.length > 0) {
        sections.push({ ...currentSection, content: currentSection.lines.join('\n').trim() });
      }
      
      // Render sections
      return sections.map((section, index) => {
        if (section.type === 'code') {
          return (
            <div key={index} className={styles.solutionCodeBlock}>
              <pre className={styles.solutionCode}>
                <code>{section.content}</code>
              </pre>
            </div>
          );
        } else {
          // Clean up explanation text  
          const cleanText = section.content
            .replace(/\*\*BUGS FOUND:\*\*/gi, 'BUGS FOUND:')
            .replace(/\*\*FIXED CODE:\*\*/gi, 'FIXED CODE:')
            .replace(/\*\*([^*]+?):\*\*/g, '$1:')
            .replace(/\*\*([^*]+)\*\*/g, '$1')
            .replace(/^\*\*|\*\*$/gm, '')
            .replace(/\*\*/g, '')
            .replace(/^[•\-\*]\s*/gm, '')
            .replace(/\n\s*\n/g, '\n')
            .trim();
          
          return (
            <div key={index} className={styles.solutionText}>
              {cleanText.split('\n').map((textLine, lineIndex) => {
                const isBoldHeader = /^(BUGS FOUND|FIXED CODE|Problem|Solution):/i.test(textLine);
                const isFixedHeader = /^(FIXED CODE|Solution):/i.test(textLine);
                const headerClass = isBoldHeader ? (isFixedHeader ? styles.greenHeader : styles.redHeader) : '';
                
                // Check if line mentions a line number for which line has debug
                const lineNumberMatch = textLine.match(/line\s+(\d+)[\s:]*/i);
                const hasLineNumber = lineNumberMatch !== null;
                
                return (
                  <div key={lineIndex} className={`${styles.solutionTextLine} ${headerClass}`}>
                    {hasLineNumber ? (
                      <span>
                        Line{' '}
                        <span className={styles.lineNumberHighlight}>
                          {lineNumberMatch[1]}
                        </span>
                        {': '}
                        {textLine.replace(/^[^:]*line\s+\d+[\s:]*/i, '')}
                      </span>
                    ) : (
                      textLine
                    )}
                  </div>
                );
              })}
            </div>
          );
        }
      });
    }
    
    // Put parts into code block format
    return parts.map((part, index) => {
      if (part.type === 'code') {
        return (
          <div key={index} className={styles.solutionCodeBlock}>
            <pre className={styles.solutionCode}>
              <code>{part.content}</code>
            </pre>
          </div>
        );
      } else {
        // Clean explanation text
        const cleanText = part.content
          .replace(/\*\*BUGS FOUND:\*\*/gi, 'BUGS FOUND:')
          .replace(/\*\*FIXED CODE:\*\*/gi, 'FIXED CODE:')
          .replace(/\*\*([^*]+?):\*\*/g, '$1:')
          .replace(/\*\*([^*]+)\*\*/g, '$1')
          .replace(/^\*\*|\*\*$/gm, '')
          .replace(/\*\*/g, '')
          .replace(/^[•\-\*]\s*/gm, '')
          .replace(/\n\s*\n/g, '\n')
          .trim();
        
        return (
          <div key={index} className={styles.solutionText}>
            {cleanText.split('\n').map((textLine, lineIndex) => {
              const isBoldHeader = /^(BUGS FOUND|FIXED CODE|Problem|Solution):/i.test(textLine);
              const isFixedHeader = /^(FIXED CODE|Solution):/i.test(textLine);
              const headerClass = isBoldHeader ? (isFixedHeader ? styles.greenHeader : styles.redHeader) : '';
              
              // Check if line mentions a line number for which line has bug
              const lineNumberMatch = textLine.match(/line\s+(\d+)[\s:]*/i);
              const hasLineNumber = lineNumberMatch !== null;
              
              return (
                <div key={lineIndex} className={`${styles.solutionTextLine} ${headerClass}`}>
                  {hasLineNumber ? (
                    <span>
                      Line{' '}
                      <span className={styles.lineNumberHighlight}>
                        {lineNumberMatch[1]}
                      </span>
                      {': '}
                      {textLine.replace(/^[^:]*line\s+\d+[\s:]*/i, '')}
                    </span>
                  ) : (
                    textLine
                  )}
                </div>
              );
            })}
          </div>
        );
      }
    });
  };

  return (
    <div className={styles.debuggingAssistance}>
      <div className={styles.debugForm}>
        <div className={styles.formHeader}>
          <h2>Debugging Assistance</h2>
          <p>Get help identifying and fixing issues in your code.</p>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label htmlFor="language" className={styles.formLabel}>
              Language
            </label>
            <select
              id="language"
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              className={styles.languageSelect}
            >
              {PROGRAMMING_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.formGroup}>
          <div className={styles.codeHeader}>
            <label className={styles.formLabel}>
              Your Code
            </label>
            <div className={styles.codeActions}>
              <button onClick={clearAll} className={styles.clearButton} disabled={!code && !errorMessage}>
                Clear All
              </button>
            </div>
          </div>
          
          <div className={styles.codeEditorContainer}>
            <div className={styles.resizableContainer} ref={containerRef}>
              <div 
                className={styles.codeEditorPanel}
                style={{ 
                  width: debugResult ? `${codeWidth}%` : '100%' 
                }}
              >
                <div className={styles.codeHeader}>
                  <h4>Your Code</h4>
                </div>
                <CodeEditor
                  value={code}
                  onChange={setCode}
                  language={selectedLanguage}
                  height="400px"
                  placeholder={`Paste your ${selectedLanguage} code here...`}
                />
              </div>
              
              {debugResult && (
                <>
                  <div 
                    className={styles.resizeHandle}
                    onMouseDown={handleSplitterMouseDown}
                  >
                    <div className={styles.resizeHandleInner}>⋮⋮⋮</div>
                  </div>
                  <div 
                    className={styles.debugPanel}
                    style={{ width: `${100 - codeWidth}%` }}
                  >
                    <div className={styles.debugHeader}>
                      <h4>Debug Analysis</h4>
                      <div className={styles.headerActions}>
                        {debugResult.explanation && (
                          <button
                            onClick={() => copyToClipboard(debugResult.explanation)}
                            className={styles.copyBtn}
                          >
                            <Copy size={12} />
                            Copy
                          </button>
                        )}
                        {debugResult.explanation && (
                          <button
                            onClick={() => downloadCode(debugResult.explanation, 'debug-analysis')}
                            className={styles.downloadBtn}
                          >
                            <Download size={12} />
                            Save
                          </button>
                        )}
                      </div>
                    </div>
                    <div className={styles.debugContent}>
                      <div className={styles.analysisSection}>
                        {debugResult.explanation && (
                          <div className={styles.solutionContent}>
                            {formatSolution(debugResult.explanation)}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="error" className={styles.formLabel}>
            Error Message (Optional)
          </label>
          <textarea
            id="error"
            placeholder="Paste any error messages you're seeing..."
            value={errorMessage}
            onChange={(e) => setErrorMessage(e.target.value)}
            className={styles.errorInput}
            rows={3}
          />
        </div>


        <div className={styles.formActions}>
          <button
            onClick={handleDebug}
            disabled={loading || !code.trim()}
            className={styles.debugButton}
          >
            {loading ? (
              <>
                <div className={styles.spinnerSm} />
                Analyzing...
              </>
            ) : (
              <>
                <Bug size={16} />
                Debug Code
              </>
            )}
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={handleDebug} />}

      {loading && <LoadingSpinner message="Analyzing code for issues..." />}
    </div>
  );
};

export default memo(DebuggingAssistance);