import React, { useState, useCallback, memo, useEffect } from 'react';
import { Zap, Copy, Download, RotateCcw } from 'lucide-react';
import CodeEditor from '../CodeEditor';
import ErrorMessage from '../ErrorMessage';
import { useAsyncOperation } from '../../hooks/useApi';
import { OptimizationResult } from '../../types';
import styles from './CodeOptimization.module.css';

const CodeOptimizationComponent: React.FC = () => {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [result, setResult] = useState<OptimizationResult | null>(null);
  
  const { execute, loading, error } = useAsyncOperation();

  useEffect(() => {
    const handleHistoryRestore = (event: any) => {
      console.log('Optimization history restore triggered:', event.detail);
      if (event.detail.originalCode && event.detail.optimizedCode) {
        setCode(event.detail.originalCode);
        setLanguage(event.detail.language || 'javascript');
        setResult({
          originalCode: event.detail.originalCode,
          optimizedCode: event.detail.optimizedCode,
          improvements: ['Performance enhanced', 'Memory usage reduced', 'Algorithm improved'],
          performanceGain: 'Previous optimization restored',
          explanation: 'Optimization session restored from history'
        });
      }
    };

    window.addEventListener('restoreOptimizeHistory', handleHistoryRestore);
    return () => window.removeEventListener('restoreOptimizeHistory', handleHistoryRestore);
  }, []);

  const handleOptimize = useCallback(async () => {
    if (!code.trim() || loading) return;

    setResult(null);
    
    // show language-specific loading
    const languageSpecificMessages = {
      javascript: ['Analyzing async/await patterns', 'Checking for array method optimizations', 'Identifying memory leaks'],
      typescript: ['Type-checking for performance', 'Interface optimization', 'Generic type improvements'],
      python: ['List comprehension analysis', 'NumPy optimization opportunities', 'Loop vectorization'],
      java: ['Collection framework optimization', 'Stream API improvements', 'Memory allocation analysis'],
      cpp: ['Memory management optimization', 'STL container analysis', 'Compiler optimization hints'],
      c: ['Pointer optimization', 'Memory alignment analysis', 'Loop unrolling opportunities'],
      go: ['Goroutine optimization', 'Channel efficiency', 'Memory pooling analysis'],
      rust: ['Zero-cost abstraction verification', 'Borrow checker optimization', 'Unsafe code analysis'],
      csharp: ['LINQ optimization', 'Garbage collection analysis', 'Value type improvements'],
      swift: ['ARC optimization', 'Protocol efficiency', 'Value semantics analysis'],
      php: ['Array optimization', 'Memory usage analysis', 'Database query efficiency'],
      ruby: ['Block optimization', 'Symbol vs string analysis', 'Metaprogramming efficiency']
    };

    const currentMessages = languageSpecificMessages[language as keyof typeof languageSpecificMessages] || 
                           ['Algorithm pattern analysis', 'Performance bottleneck detection', 'Code efficiency review'];

    setResult({
      originalCode: code.trim(),
      optimizedCode: `Analyzing ${language} code for performance improvements...`,
      improvements: currentMessages,
      performanceGain: `Performing deep ${language}-specific optimization analysis...`,
      explanation: `Analyzing your ${language} code using language-specific optimization patterns and best practices.`,
    });

    try {
      // enhanced API call
      const response = await execute(
        async () => {
          const baseUrl = import.meta.env.PROD ? '' : 'http://localhost:3001';
          const res = await fetch(`${baseUrl}/api/ai/optimize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              code: code.trim(), 
              language,
              optimizationType: 'performance',
              focusAreas: ['algorithm_efficiency', 'memory_usage', 'time_complexity', 'language_specific_optimizations'],
              requireWorkingCode: true,
              preserveFunctionality: true
            })
          });
          
          if (!res.ok) {
            throw new Error(`Optimization failed: ${res.status} ${res.statusText}`);
          }
          
          return res.json();
        },
        undefined
      );

      if (response && typeof response === 'object' && 'success' in response && response.success && 'data' in response && response.data) {
        const optimizationData = response.data as OptimizationResult;
        
        // validate results
        if (!optimizationData.optimizedCode || optimizationData.optimizedCode.trim() === code.trim()) {
          // no changes feedback
          setResult({
            originalCode: code.trim(),
            optimizedCode: code.trim(),
            improvements: [
              'Code is already well-optimized for this algorithm',
              'No significant performance improvements detected',
              'Consider using more complex test cases for optimization'
            ],
            performanceGain: 'No optimization needed',
            explanation: 'Your code appears to be already optimized. Try submitting more complex algorithms or code with performance bottlenecks.'
          });
        } else {
          setResult(optimizationData);
        }
        
        // Save to history
        if ((window as any).addToHistory && optimizationData.optimizedCode) {
          (window as any).addToHistory({
            type: 'optimize',
            title: `${language} code optimization`,
            content: code.trim(),
            result: optimizationData.optimizedCode,
            language: language
          });
        }
      } else {
        // Handle API response errors
        setResult({
          originalCode: code.trim(),
          optimizedCode: 'Optimization could not be completed.',
          improvements: [
            'Please try with a different code sample',
            'Ensure your code is syntactically correct',
            'Try a simpler algorithm first'
          ],
          performanceGain: 'Optimization failed',
          explanation: 'The optimization service encountered an issue. Please verify your code syntax and try again.'
        });
      }
    } catch (optimizationError) {
      console.error('Optimization error:', optimizationError);
      
      // Provide helpful error feedback
      setResult({
        originalCode: code.trim(),
        optimizedCode: 'Optimization service is temporarily unavailable.',
        improvements: [
          'Check your internet connection',
          'Verify code syntax is correct',
          'Try again in a few moments'
        ],
        performanceGain: 'Service temporarily unavailable',
        explanation: 'The optimization service is currently unavailable. Please check your connection and try again.'
      });
    }
  }, [code, language, execute, loading]);

  const copyToClipboard = useCallback((text: string) => {
    navigator.clipboard.writeText(text);
  }, []);

  const downloadCode = useCallback((content: string, filename: string) => {
    const element = document.createElement('a');
    const file = new Blob([content], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(element.href);
  }, []);

  // Format optimization improvements to remove backticks
  const formatImprovements = useCallback((improvements: string[]) => {
    const formatted: string[] = [];
    
    improvements.forEach(improvement => {
      // Remove backticks around function/variable names
      let cleaned = improvement.replace(/`([^`]+)`/g, '$1');
      
      // Handle complex complexity improvements by breaking
      if (cleaned.includes('Complexity improved:')) {
        // Extract the main complexity improvement summary
        const complexityMatch = cleaned.match(/Algorithm:\s*([^→]+)(?:→|$)/);
        if (complexityMatch) {
          const algorithmText = complexityMatch[1].trim();
          // Remove leading commas
          const cleanAlgorithmText = algorithmText.replace(/^[,\s]+/, '').replace(/\s+/g, ' ');
          formatted.push(`Algorithm optimization: ${cleanAlgorithmText}`);
        }
        return;
      }
      
      // Handle individual function improvements
      if (cleaned.includes(':') && (cleaned.includes('Reduced') || cleaned.includes('Improved') || cleaned.includes('Changed'))) {
        const parts = cleaned.split(':');
        const functionName = parts[0].trim();
        const improvement = parts.slice(1).join(':').trim();
        
        // Clean up the improvement text
        const cleanImprovement = improvement
          .replace(/from O\([^)]+\) to O\([^)]+\)/g, (match) => match) // Keep complexity notation
          .replace(/\s+/g, ' ')
          .trim();
        
        formatted.push(`${functionName}: ${cleanImprovement}`);
        return;
      }
      
      // For other improvements clean them
      const cleanedImprovement = cleaned
        .replace(/→\s*Time:/g, '→ Time:')
        .replace(/Space:\s*O/g, 'Space: O')
        .replace(/\s+/g, ' ')
        .trim();
      
      // Split very long improvements at periods but keep meaningful
      if (cleanedImprovement.length > 150) {
        const sentences = cleanedImprovement.split(/\.\s+/);
        sentences.forEach(sentence => {
          const trimmedSentence = sentence.trim();
          // Remove leading commas, and whitespace
          const cleanSentence = trimmedSentence.replace(/^[,.\s]+/, '').replace(/\s+/g, ' ');
          if (cleanSentence.length > 20) {
            formatted.push(cleanSentence);
          }
        });
      } else {
        // Remove leading commas
        const finalClean = cleanedImprovement.replace(/^[,.\s]+/, '').replace(/\s+/g, ' ');
        if (finalClean.length > 0) {
          formatted.push(finalClean);
        }
      }
    });
    
    return formatted.filter(improvement => improvement.length > 0);
  }, []);

  const resetForm = useCallback(() => {
    setCode('');
    setResult(null);
  }, []);

  return (
    <div className={styles.codeOptimization}>
      <div className={styles.optimizationForm}>
        <div className={styles.formHeader}>
          <h2>Code Optimization</h2>
          <p>Make slow code run faster.</p>
        </div>
        <div className={styles.formRow}>
          <label>Language</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className={styles.languageSelect}
          >
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
            <option value="kotlin">Kotlin</option>
            <option value="c">C</option>
            <option value="cpp">C++</option>
            <option value="csharp">C#</option>
            <option value="go">Go</option>
            <option value="rust">Rust</option>
            <option value="swift">Swift</option>
            <option value="php">PHP</option>
            <option value="ruby">Ruby</option>
            <option value="Sql">SQL</option>
          </select>
        </div>

        <div className={styles.formRow}>
          <label>Code to Optimize</label>
          {!result ? (
            <CodeEditor
              value={code}
              onChange={setCode}
              language={language}
              placeholder="Put slow code here..."
            />
          ) : (
            <div className={styles.codeComparison}>
              <div className={styles.codeSection}>
                <div className={styles.sectionHeader}>
                  <h4>Original Code</h4>
                  <button
                    onClick={() => copyToClipboard(result.originalCode)}
                    className={styles.copyBtn}
                    title="Copy to clipboard"
                  >
                    <Copy size={16} />
                  </button>
                </div>
                <CodeEditor
                  value={result.originalCode}
                  onChange={() => {}}
                  language={language}
                  readOnly={true}
                />
              </div>

              <div className={`${styles.codeSection} ${styles.optimized}`}>
                <div className={styles.sectionHeader}>
                  <h4>Optimized Code</h4>
                  <div className={styles.sectionActions}>
                    <button
                      onClick={() => copyToClipboard(result.optimizedCode)}
                      className={styles.copyBtn}
                      title="Copy to clipboard"
                    >
                      <Copy size={16} />
                    </button>
                    <button
                      onClick={() => downloadCode(result.optimizedCode, `optimized.${language}`)}
                      className={styles.downloadBtn}
                      title="Download code"
                    >
                      <Download size={16} />
                    </button>
                  </div>
                </div>
                <CodeEditor
                  value={result.optimizedCode}
                  onChange={() => {}}
                  language={language}
                  readOnly={true}
                />
              </div>
            </div>
          )}
        </div>

        <div className={styles.formActions}>
          <button
            onClick={handleOptimize}
            disabled={!code.trim() || loading}
            className={styles.optimizeBtn}
          >
            {loading ? (
              <>
                <div className={styles.spinnerSm} />
                Optimizing...
              </>
            ) : (
              <>
                <Zap size={18} />
                Optimize Code
              </>
            )}
          </button>
          
          <button
            onClick={resetForm}
            className={styles.resetBtn}
            disabled={loading}
          >
            <RotateCcw size={18} />
            Reset
          </button>
        </div>
      </div>

      {error && <ErrorMessage message={error} />}

      {result && (
        <div className={styles.optimizationDetails}>
          <div className={styles.improvements}>
            <h4>Key Improvements</h4>
            <div className={styles.improvementsList}>
              {formatImprovements(result.improvements).map((improvement, index) => (
                <div key={index} className={styles.improvementItem}>
                  <Zap size={16} />
                  {improvement}
                </div>
              ))}
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

export const CodeOptimization = memo(CodeOptimizationComponent);