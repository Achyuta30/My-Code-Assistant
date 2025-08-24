import { useState, useCallback, memo, useEffect } from 'react';
import { useAsyncOperation } from '../../hooks/useApi';
import { ExplanationResult } from '../../types';
import { PROGRAMMING_LANGUAGES } from '../../utils/constants';
import LoadingSpinner from '../LoadingSpinner';
import ErrorMessage from '../ErrorMessage';
import CodeEditor from '../CodeEditor';
import { BookOpen } from 'lucide-react';
import styles from './CodeExplanation.module.css';

// Explain the purpose of the user's code
const CodeExplanation = () => {
  const [userCode, setUserCode] = useState('');
  const [selectedLang, setSelectedLang] = useState('javascript');
  const [explanationResult, setExplanationResult] = useState<ExplanationResult | null>(null);
  // resizable layout
  const [codeWidth, setCodeWidth] = useState(50); // percentage
  const [isDragging, setIsDragging] = useState(false);
  
  // Handle API calls and loading states
  const { loading, error, execute } = useAsyncOperation();

  // Restore previous explanation when user clicks on history
  useEffect(() => {
    const restorePreviousExplanation = (event: any) => {
      console.log('Restoring explanation from history:', event.detail);
      if (event.detail.code && event.detail.explanation) {
        setUserCode(event.detail.code);
        setSelectedLang(event.detail.language || 'javascript');
        setExplanationResult({
          explanation: event.detail.explanation,
          complexity: 'medium',
          breakdown: []
        });
      }
    };

    window.addEventListener('restoreExplainHistory', restorePreviousExplanation);
    return () => window.removeEventListener('restoreExplainHistory', restorePreviousExplanation);
  }, []);

  // Send code to AI for explanation
  const explainCode = useCallback(async () => {
    if (!userCode.trim() || loading) return;

    const response = await execute(
      async () => {
        const baseUrl = import.meta.env.PROD ? '' : 'http://localhost:3001';
        const res = await fetch(`${baseUrl}/api/ai/explain`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: userCode.trim(),
            language: selectedLang,
          })
        });
        return res.json();
      },
      undefined
    );

    // check response
    if (response && typeof response === 'object' && 'success' in response && response.success && 'data' in response && response.data) {
      const explanationData = response.data as ExplanationResult;
      setExplanationResult(explanationData);
      
      // Save explanation to history for later reference
      console.log('Trying to save explanation to history');
      console.log('History function available:', !!((window as any).addToHistory));
      console.log('Got explanation:', !!explanationData.explanation);
      if ((window as any).addToHistory && explanationData.explanation) {
        console.log('Saving explanation to history now!');
        (window as any).addToHistory({
          type: 'explain',
          title: `Explain ${selectedLang} code`,
          content: userCode.trim(),
          result: explanationData.explanation,
          language: selectedLang
        });
      } else {
        console.log('Could not save to history - missing function or data');
      }
    }
  }, [userCode, selectedLang, execute, loading]);


  // handle splitter drag
  const handleSplitterMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  // handle resize
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    
    const container = document.querySelector(`.${styles.resizableContainer}`) as HTMLElement;
    if (!container) return;
    
    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    
    // 10%-90% range
    const newWidth = Math.max(10, Math.min(90, percentage));
    setCodeWidth(newWidth);
  }, [isDragging]);

  // stop dragging
  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // mouse event listeners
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

  // Reset form to start fresh
  const clearEverything = useCallback(() => {
    setUserCode('');
    setExplanationResult(null);
    setCodeWidth(50);
  }, []);


  return (
    <div className={styles.codeExplanation}>
      <div className={styles.explanationForm}>
        <div className={styles.formHeader}>
          <h2>Code Explanation</h2>
          <p>Paste your code here and I'll explain what it does.</p>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label htmlFor="language" className={styles.formLabel}>
              Programming Language
            </label>
            <select
              id="language"
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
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
              <button onClick={clearEverything} className={styles.clearButton} disabled={!userCode}>
                Clear
              </button>
            </div>
          </div>
          
          <div className={styles.codeEditorContainer}>
            <div className={styles.resizableContainer}>
              <div 
                className={styles.codeEditorPanel}
                style={{ 
                  width: explanationResult ? `${codeWidth}%` : '100%' 
                }}
              >
                <CodeEditor
                  value={userCode}
                  onChange={setUserCode}
                  language={selectedLang}
                  height="400px"
                  placeholder={`Paste your ${selectedLang} code here...`}
                />
              </div>
              
              {explanationResult && (
                <>
                  <div 
                    className={styles.resizeHandle}
                    onMouseDown={handleSplitterMouseDown}
                  >
                    <div className={styles.resizeHandleInner}>⋮⋮⋮</div>
                  </div>
                  <div 
                    className={styles.explanationPanel}
                    style={{ width: `${100 - codeWidth}%` }}
                  >
                    <div className={styles.explanationHeader}>
                      <h4>How it works</h4>
                    </div>
                    <div className={styles.explanationContent}>
                      <div 
                        className={styles.explanationText}
                        dangerouslySetInnerHTML={{
                          __html: explanationResult.explanation
                            .replace(/\n\n/g, '<br>')
                            .replace(/\n•\s*/g, '<br>• ')
                            .replace(/\n-\s*/g, '<br>• ')
                            .replace(/(\d+\.\s*[^<\n]*)/g, '<strong>$1</strong>')
                            .replace(/(<strong>[^<]*<\/strong>)<br>/g, '$1')
                            .replace(/\n/g, '<br>')
                        }}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className={styles.formActions}>
          <button
            onClick={explainCode}
            disabled={loading || !userCode.trim()}
            className={styles.explainButton}
          >
            {loading ? (
              <>
                <div className={styles.spinnerSm} />
                Reading your code...
              </>
            ) : (
              <>
                <BookOpen size={16} />
                Explain Code
              </>
            )}
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={explainCode} />}

      {loading && <LoadingSpinner message="Understanding your code..." />}

    </div>
  );
};

export default memo(CodeExplanation);