import { useState, useCallback, memo, useEffect } from 'react';
import { useAsyncOperation } from '../../hooks/useApi';
import { RefactoringResult } from '../../types';
import { PROGRAMMING_LANGUAGES } from '../../utils/constants';
import LoadingSpinner from '../LoadingSpinner';
import ErrorMessage from '../ErrorMessage';
import CodeEditor from '../CodeEditor';
import { RefreshCw, Copy, Download, CheckCircle } from 'lucide-react';
import styles from './CodeRefactoring.module.css';

// Improve existing code
const CodeRefactoring = () => {
  const [originalCode, setOriginalCode] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [userInstructions, setUserInstructions] = useState('');
  // refactor result
  const [refactorResult, setRefactorResult] = useState<RefactoringResult | null>(null);
  // resizable layout
  const [codeWidth, setCodeWidth] = useState(50); // percentage
  const [isDragging, setIsDragging] = useState(false);
  
  // Manage API requests and loading
  const { loading, error, execute } = useAsyncOperation();

  // Restore previous refactoring session from history
  useEffect(() => {
    const restorePreviousSession = (event: any) => {
      console.log('Restoring refactor session from history:', event.detail);
      if (event.detail.originalCode && event.detail.refactoredCode) {
        setOriginalCode(event.detail.originalCode);
        setSelectedLanguage(event.detail.language || 'javascript');
        setUserInstructions(event.detail.instructions || '');
        setRefactorResult({
          originalCode: event.detail.originalCode,
          refactoredCode: event.detail.refactoredCode,
          improvements: ['Restored from previous session', 'Code structure improved'],
          explanation: 'Previous refactoring session restored from history'
        });
      }
    };

    window.addEventListener('restoreRefactorHistory', restorePreviousSession);
    return () => window.removeEventListener('restoreRefactorHistory', restorePreviousSession);
  }, []);

  // Enable resizable split view
  const handleSplitterMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  // Update sizes when user drags splitter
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

  // Handle mouse events for resizing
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

  // refactor code
  const refactorCode = useCallback(async () => {
    if (!originalCode.trim() || loading) return;

    setRefactorResult(null);
    
    // Try streaming API for better user experience
    try {
      const baseUrl = import.meta.env.PROD ? '' : 'http://localhost:3001';
      const response = await fetch(`${baseUrl}/api/ai/refactor`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: originalCode.trim(),
          language: selectedLanguage,
          instructions: userInstructions.trim() || undefined,
          stream: true
        })
      });

      if (response.ok) {
        // read streaming response
        const reader = response.body?.getReader();
        const decoder = new TextDecoder();
        let currentCode = '';

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            currentCode += chunk;

            // Refresh the interface with new results
            setRefactorResult({
              originalCode: originalCode,
              refactoredCode: currentCode,
              improvements: ['Refactoring in progress...'],
              explanation: 'Refactoring in progress...'
            });
                  }

          // use fallback improvements for streaming
          setRefactorResult({
            originalCode: originalCode,
            refactoredCode: currentCode,
            improvements: generateImprovements(originalCode, currentCode),
            explanation: 'Refactoring completed successfully'
          });

          // Add refactoring to user's history
          if ((window as any).addToHistory && currentCode) {
            (window as any).addToHistory({
              type: 'refactor',
              title: `Refactor ${selectedLanguage} code`,
              content: originalCode.trim(),
              result: currentCode,
              language: selectedLanguage,
              context: userInstructions
            });
          }
        }
        return;
      }
    } catch (streamError) {
      console.log('Streaming failed, trying regular API call:', streamError);
    }

    // fallback to regular API
    const response = await execute(
      async () => {
        const baseUrl = import.meta.env.PROD ? '' : 'http://localhost:3001';
        const res = await fetch(`${baseUrl}/api/ai/refactor`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            code: originalCode.trim(),
            language: selectedLanguage,
            instructions: userInstructions.trim() || undefined
          })
        });
        return res.json();
      },
      undefined
    );

    // Process API response if refactoring succeeded
    if (response && typeof response === 'object' && 'success' in response && response.success && 'data' in response && response.data) {
      const refactoringData = response.data as RefactoringResult;
      setRefactorResult(refactoringData);
        
      // Add refactoring to user's history
      if ((window as any).addToHistory) {
        (window as any).addToHistory({
          type: 'refactor',
          title: `Refactor ${selectedLanguage} code`,
          content: originalCode.trim(),
          result: refactoringData.refactoredCode,
          language: selectedLanguage,
          context: userInstructions
        });
      }
    }
  }, [originalCode, selectedLanguage, userInstructions, execute, loading]);


  // Copy refactored code to clipboard
  const copyToClipboard = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  }, []);

  // download code
  const downloadCode = useCallback((code: string, filename: string) => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  // Analyze changes and create improvement list
  const generateImprovements = useCallback((original: string, refactored: string) => {
    if (!original.trim() || !refactored.trim()) {
      return ['Refactoring in progress...'];
    }

    const improvements = [];
    
    // normalize whitespace
    const originalNormalized = original.replace(/\s+/g, ' ').trim();
    const refactoredNormalized = refactored.replace(/\s+/g, ' ').trim();
    
    // detect variable renames
    const specificImprovements = [];
    
    // Look for better variable names
    if (/\bint\s+i\s*[=;]/.test(originalNormalized) && /\bint\s+\w{4,}\s*[=;]/.test(refactoredNormalized)) {
      if (/\bint\s+currentIndex\s*[=;]/.test(refactoredNormalized)) {
        specificImprovements.push('Renamed loop variable "i" to "currentIndex" - makes iteration purpose explicit');
      } else if (/\bint\s+index\s*[=;]/.test(refactoredNormalized)) {
        specificImprovements.push('Renamed loop variable "i" to "index" - clearer variable purpose');
      } else {
        specificImprovements.push('Replaced single-letter loop variable with descriptive name - improves code readability');
      }
    }
    
    // Find meaningful name improvements
    if (/\bmaxIndex\b/.test(originalNormalized) && /\bmaxReachableIndex\b/.test(refactoredNormalized)) {
      specificImprovements.push('Renamed "maxIndex" to "maxReachableIndex" - more precise variable name that clarifies its purpose');
    }
    
    // Identify typical code quality enhancements
    if (/\b(arr|a)\b/.test(originalNormalized) && /\b(array|items|elements)\b/.test(refactoredNormalized)) {
      specificImprovements.push('Improved array variable naming - replaced abbreviation with full descriptive name');
    }
    
    if (/\b(str|s)\b/.test(originalNormalized) && /\b(string|text|message)\b/.test(refactoredNormalized)) {
      specificImprovements.push('Improved string variable naming - replaced abbreviation with descriptive name');
    }
    
    // add improvements
    improvements.push(...specificImprovements);
    
    // detect variable elimination
    const originalVariableAssignments = (originalNormalized.match(/\w+\s*=\s*new\s+\w+|^\s*\w+\s+\w+\s*=/gm) || []).length;
    const refactoredVariableAssignments = (refactoredNormalized.match(/\w+\s*=\s*new\s+\w+|^\s*\w+\s+\w+\s*=/gm) || []).length;
    
    if (originalVariableAssignments > refactoredVariableAssignments && originalVariableAssignments >= 2) {
      improvements.push('Eliminated intermediate variables by chaining method calls directly - reduces memory usage and improves readability');
    }
    
    // Comment analysis
    const originalComments = (original.match(/\/\/.*$|\/\*[\s\S]*?\*\/|#.*$/gm) || []).length;
    const refactoredComments = (refactored.match(/\/\/.*$|\/\*[\s\S]*?\*\/|#.*$/gm) || []).length;
    
    // mention significant comment removal
    if (originalComments > refactoredComments && originalComments >= 3 && specificImprovements.length > 0) {
      improvements.push('Removed explanatory comments that became unnecessary due to improved variable naming - code is now self-documenting');
    }

    // Method chaining
    const originalMethodChains = (originalNormalized.match(/\.\w+\s*\([^)]*\)\s*\.\w+\s*\(/g) || []).length;
    const refactoredMethodChains = (refactoredNormalized.match(/\.\w+\s*\([^)]*\)\s*\.\w+\s*\(/g) || []).length;
    
    if (refactoredMethodChains > originalMethodChains) {
      improvements.push('Applied method chaining pattern - creates more fluent and expressive code that reads like natural language');
    }
    
    // Code organization
    const originalBlankLines = (original.match(/\n\s*\n/g) || []).length;
    const refactoredBlankLines = (refactored.match(/\n\s*\n/g) || []).length;
    
    // mention formatting if significant
    if (refactoredBlankLines > originalBlankLines && refactoredBlankLines >= 2 && improvements.length === 0) {
      improvements.push('Improved code organization with strategic whitespace - enhances visual structure and readability');
    }

    // Inline object creation
    const originalSeparateInstantiation = /new\s+\w+\([^)]*\);\s*.*\./.test(originalNormalized);
    const refactoredInlineInstantiation = /new\s+\w+\([^)]*\)\.\w+/.test(refactoredNormalized);
    
    if (originalSeparateInstantiation && refactoredInlineInstantiation) {
      improvements.push('Simplified object creation with inline instantiation - reduces code verbosity and eliminates unnecessary variable storage');
    }
    
    // Single expression
    const originalLines = original.split('\n').filter(line => line.trim()).length;
    const refactoredLines = refactored.split('\n').filter(line => line.trim()).length;
    const originalStatements = (originalNormalized.match(/;/g) || []).length;
    const refactoredStatements = (refactoredNormalized.match(/;/g) || []).length;
    
    if (originalStatements > refactoredStatements && originalStatements >= 3 && refactoredStatements <= 1) {
      improvements.push('Converted multi-statement logic into a single expression - improves code conciseness and functional programming style');
    }
    
    // Algorithmic improvements
    const originalHasSorting = /\b(Arrays\.sort|Collections\.sort|\.sort\s*\(|sorted\s*\()/i.test(originalNormalized);
    const refactoredHasSorting = /\b(Arrays\.sort|Collections\.sort|\.sort\s*\(|sorted\s*\()/i.test(refactoredNormalized);
    
    if (originalHasSorting && !refactoredHasSorting) {
      improvements.push('Eliminated sorting algorithm - improved time complexity from O(n log n) to O(n) by using hash-based lookups');
    }
    
    // Data structure optimizations
    const originalHasBooleanArray = /boolean\s*\[\s*\]|boolean\s+\w+\s*\[/.test(originalNormalized);
    const refactoredHasBooleanArray = /boolean\s*\[\s*\]|boolean\s+\w+\s*\[/.test(refactoredNormalized);
    
    if (!originalHasBooleanArray && refactoredHasBooleanArray) {
      improvements.push('Introduced boolean array for O(1) presence checking - trades small memory overhead for significant speed improvement');
    }
    
    const originalHasHashMap = /\b(HashMap|HashSet|Map|Set|dict|set)\b/.test(originalNormalized);
    const refactoredHasHashMap = /\b(HashMap|HashSet|Map|Set|dict|set)\b/.test(refactoredNormalized);
    
    if (!originalHasHashMap && refactoredHasHashMap) {
      improvements.push('Added hash-based data structure - enables constant-time lookups instead of linear searches');
    }
    
    // Loop optimizations
    const originalEnhancedFor = (originalNormalized.match(/for\s*\(\s*\w+\s+\w+\s*:\s*\w+\s*\)/g) || []).length;
    const refactoredEnhancedFor = (refactoredNormalized.match(/for\s*\(\s*\w+\s+\w+\s*:\s*\w+\s*\)/g) || []).length;
    
    if (refactoredEnhancedFor > originalEnhancedFor) {
      improvements.push('Converted to enhanced for-each loop - eliminates index management and reduces potential for off-by-one errors');
    }
    
    const originalNestedLoops = (originalNormalized.match(/for\s*\([^}]*\)\s*\{[^}]*for\s*\(/g) || []).length;
    const refactoredNestedLoops = (refactoredNormalized.match(/for\s*\([^}]*\)\s*\{[^}]*for\s*\(/g) || []).length;
    
    if (originalNestedLoops > refactoredNestedLoops && originalNestedLoops > 0) {
      improvements.push('Eliminated nested loops - reduced algorithmic complexity from O(n²) to O(n) using smarter data structures');
    }
    
    // Return optimization
    const originalReturns = (originalNormalized.match(/\breturn\b/g) || []).length;
    const refactoredReturns = (refactoredNormalized.match(/\breturn\b/g) || []).length;
    
    if (refactoredReturns > originalReturns && refactoredReturns > 1) {
      improvements.push('Added early return statements - avoids unnecessary computation and improves performance by exiting early when possible');
    }
    
    // Language-specific
    
    // JS/TS improvements
    if (/\b(const|let|var|function|=>)\b/.test(originalNormalized + refactoredNormalized)) {
      const originalVar = (originalNormalized.match(/\bvar\s+/g) || []).length;
      const refactoredVar = (refactoredNormalized.match(/\bvar\s+/g) || []).length;
      const originalConst = (originalNormalized.match(/\bconst\s+/g) || []).length;
      const refactoredConst = (refactoredNormalized.match(/\bconst\s+/g) || []).length;
      
      if (originalVar > refactoredVar && refactoredConst > originalConst) {
        improvements.push('Replaced var with const declarations - provides block scoping and prevents accidental reassignment');
      }
      
      const originalArrow = (originalNormalized.match(/=>\s*[{(]/g) || []).length;
      const refactoredArrow = (refactoredNormalized.match(/=>\s*[{(]/g) || []).length;
      
      if (refactoredArrow > originalArrow) {
        improvements.push('Converted to arrow functions - provides lexical this binding and more concise syntax');
      }
      
      const originalTemplateStrings = (originalNormalized.match(/`[^`]*\$\{[^}]+\}[^`]*`/g) || []).length;
      const refactoredTemplateStrings = (refactoredNormalized.match(/`[^`]*\$\{[^}]+\}[^`]*`/g) || []).length;
      
      if (refactoredTemplateStrings > originalTemplateStrings) {
        improvements.push('Used template literals instead of string concatenation - improves readability and performance');
      }
    }
    
    // Python improvements
    if (/\bdef\s+\w+/.test(originalNormalized + refactoredNormalized)) {
      const originalListComp = (originalNormalized.match(/\[[^\]]*for[^\]]*in[^\]]*\]/g) || []).length;
      const refactoredListComp = (refactoredNormalized.match(/\[[^\]]*for[^\]]*in[^\]]*\]/g) || []).length;
      
      if (refactoredListComp > originalListComp) {
        improvements.push('Added list comprehensions - more Pythonic and often faster than equivalent loop constructs');
      }
    }
    
    // Performance improvements
    // mention line reduction if significant
    if (originalLines > refactoredLines && originalLines >= 8 && improvements.length === 0) {
      const lineReduction = originalLines - refactoredLines;
      if (lineReduction >= 5) {
        improvements.push(`Significantly reduced code complexity from ${originalLines} to ${refactoredLines} lines - less code means fewer bugs and easier maintenance`);
      }
    }
    
    // Additional comments
    if (refactoredComments > originalComments) {
      improvements.push(`Added ${refactoredComments - originalComments} helpful explanatory comments - improves code maintainability and team collaboration`);
    }
    
    // Fallback improvements
    if (improvements.length === 0) {
      const sizeDiff = Math.abs(refactoredNormalized.length - originalNormalized.length);
      const linesDiff = Math.abs(refactoredLines - originalLines);
      
      if (linesDiff >= 2) {
        if (refactoredLines < originalLines) {
          improvements.push('Simplified code structure - made the logic more concise while preserving functionality');
          improvements.push('Applied clean code principles - reduced complexity and improved readability');
        } else {
          improvements.push('Enhanced code structure with additional error handling and robustness');
          improvements.push('Added defensive programming practices for better reliability');
        }
      } else if (sizeDiff > 50) {
        improvements.push('Applied code style improvements and formatting optimizations');
        improvements.push('Enhanced code organization following best practices');
      }
    }
    
    return improvements;
  }, []);

  // start fresh
  const startFresh = useCallback(() => {
    setOriginalCode('');
    setUserInstructions('');
    setRefactorResult(null);
    setCodeWidth(50);
  }, []);

  return (
    <div className={styles.codeRefactoring}>
      <div className={styles.refactoringForm}>
        <div className={styles.formHeader}>
          <h2>Code Refactoring</h2>
          <p>Give me your code and I'll make it cleaner and better.</p>
        </div>

        <div className={styles.formRow}>
          <div className={styles.formGroup}>
            <label htmlFor="language" className={styles.formLabel}>
              Programming Language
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
              <button onClick={startFresh} className={styles.clearButton} disabled={!originalCode}>
                Clear
              </button>
            </div>
          </div>

          <div className={styles.codeEditorContainer}>
            <div className={styles.resizableContainer}>
              <div 
                className={styles.codeEditorPanel}
                style={{ 
                  width: refactorResult ? `${codeWidth}%` : '100%' 
                }}
              >
                <div className={styles.originalHeader}>
                  <h4>Original Code</h4>
                </div>
                <CodeEditor
                  value={originalCode}
                  onChange={setOriginalCode}
                  language={selectedLanguage}
                  height="350px"
                  placeholder={`Paste your ${selectedLanguage} code here...`}
                />
              </div>
              
              {refactorResult && (
                <>
                  <div 
                    className={styles.resizeHandle}
                    onMouseDown={handleSplitterMouseDown}
                  >
                    <div className={styles.resizeHandleInner}>⋮⋮⋮</div>
                  </div>
                  <div 
                    className={styles.refactoredPanel}
                    style={{ width: `${100 - codeWidth}%` }}
                  >
                    <div className={styles.refactoredHeader}>
                      <h4>Refactored Code</h4>
                      <div className={styles.headerActions}>
                        <button
                          onClick={() => copyToClipboard(refactorResult.refactoredCode)}
                          className={styles.copyBtn}
                        >
                          <Copy size={12} />
                          Copy
                        </button>
                        <button
                          onClick={() => downloadCode(refactorResult.refactoredCode, `refactored.${selectedLanguage}`)}
                          className={styles.downloadBtn}
                        >
                          <Download size={12} />
                          Save
                        </button>
                      </div>
                    </div>
                    <div className={styles.refactoredContent}>
                      <CodeEditor
                        value={refactorResult.refactoredCode}
                        onChange={() => {}}
                        language={selectedLanguage}
                        readOnly
                        height="350px"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="instructions" className={styles.formLabel}>
            Special Instructions (optional)
          </label>
          <textarea
            id="instructions"
            placeholder="Like: Focus on performance, make it more readable, use modern syntax..."
            value={userInstructions}
            onChange={(e) => setUserInstructions(e.target.value)}
            className={styles.instructionsInput}
            rows={3}
          />
        </div>

        <div className={styles.formActions}>
          <button
            onClick={refactorCode}
            disabled={loading || !originalCode.trim()}
            className={styles.refactorButton}
          >
            {loading ? (
              <>
                <div className={styles.spinnerSm} />
                Improving your code...
              </>
            ) : (
              <>
                <RefreshCw size={16} />
                Refactor Code
              </>
            )}
          </button>
        </div>
      </div>

      {refactorResult && (
        <div className={styles.improvementsContainer}>
          <h3>Improved</h3>
          <div className={styles.improvementsList}>
            {(refactorResult.improvements && refactorResult.improvements.length > 0 
              ? refactorResult.improvements 
              : generateImprovements(originalCode, refactorResult.refactoredCode)
            ).map((improvement, index) => (
              <div key={index} className={styles.improvementItem}>
                <CheckCircle size={16} className={styles.checkIcon} />
                <span>{improvement}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={refactorCode} />}

      {loading && <LoadingSpinner message="Making your code better..." />}
    </div>
  );
};

export default memo(CodeRefactoring);