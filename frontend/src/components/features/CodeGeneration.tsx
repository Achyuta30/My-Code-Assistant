import React, { useState, useEffect } from 'react';
import { useAsyncOperation } from '../../hooks/useApi';
import { apiService } from '../../services/api';
import { GeneratedCode } from '../../types';
import { PROGRAMMING_LANGUAGES } from '../../utils/constants';
import LoadingSpinner from '../LoadingSpinner';
import ErrorMessage from '../ErrorMessage';
import CodeEditor from '../CodeEditor';
import { Sparkles, Copy, RefreshCw } from 'lucide-react';

// AI-powered code generation interface
const CodeGeneration = () => {
  const [userPrompt, setUserPrompt] = useState('');
  const [chosenLanguage, setChosenLanguage] = useState('javascript');
  const [extraContext, setExtraContext] = useState('');
  const [generatedResult, setGeneratedResult] = useState<GeneratedCode | null>(null);
  const [showingResult, setShowingResult] = useState(false);
  const [codeHeight, setCodeHeight] = useState(60);
  const [isDragging, setIsDragging] = useState(false);
  
  // API call management
  const { loading, error, execute } = useAsyncOperation();

  // Restore previous generation session when user clicks on history
  useEffect(() => {
    const restorePreviousGeneration = (event: any) => {
      if (event.detail.prompt && event.detail.code) {
        setUserPrompt(event.detail.prompt);
        setChosenLanguage(event.detail.language || 'javascript');
        setExtraContext(event.detail.context || '');
        setGeneratedResult({
          code: event.detail.code,
          explanation: 'Code restored from your previous session',
          language: event.detail.language || 'javascript',
          suggestions: []
        });
        setShowingResult(true);
      }
    };

    window.addEventListener('restoreCodeHistory', restorePreviousGeneration);
    return () => window.removeEventListener('restoreCodeHistory', restorePreviousGeneration);
  }, []);

  // generate code
  const generateCode = async () => {
    if (!userPrompt.trim() || loading) return;

    setGeneratedResult(null);
    setShowingResult(false);
    
    // direct API call for speed
    const response = await execute(
      apiService.generateCode.bind(apiService),
      {
        prompt: userPrompt.trim(),
        language: chosenLanguage,
        context: extraContext.trim() || undefined,
      }
    );

    // Process the API response if successful
    if (response && typeof response === 'object' && 'success' in response && response.success && 'data' in response && response.data) {
      const codeData = response.data as any;
      setGeneratedResult(codeData);
      setShowingResult(true);
      
      // Add generation to history for later reference
      if ((window as any).addToHistory) {
        (window as any).addToHistory({
          type: 'generate',
          title: userPrompt.length > 50 ? userPrompt.substring(0, 50) + '...' : userPrompt,
          content: userPrompt,
          result: codeData.code || 'Code generated successfully',
          language: chosenLanguage,
          context: extraContext
        });
      }
    }
  };

  // Copy generated code to user's clipboard
  const copyCodeToClipboard = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      // show success message
    } catch (err) {
      console.error('Could not copy code:', err);
    }
  };




  // Allow users to resize the split panes
  const handleSplitterMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  // Track mouse movement for resizing
  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isDragging) return;
    
    const container = document.querySelector('.resizable-container') as HTMLElement;
    if (!container) return;
    
    const rect = container.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const percentage = (y / rect.height) * 100;
    
    // 5%-95% range
    const newHeight = Math.max(5, Math.min(95, percentage));
    setCodeHeight(newHeight);
  }, [isDragging]);

  // stop dragging
  const handleMouseUp = React.useCallback(() => {
    setIsDragging(false);
  }, []);

  // mouse event listeners
  React.useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ns-resize';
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

  // Reset everything to start a new generation
  const startOver = () => {
    setGeneratedResult(null);
    setUserPrompt('');
    setExtraContext('');
    setShowingResult(false);
    setCodeHeight(60);
  };

  return (
    <div className="code-generation">
      {!showingResult && (
        <div className="generation-form">
          <div className="form-group">
            <label htmlFor="prompt" className="form-label">
              <Sparkles size={16} />
              What do you want me to code?
            </label>
            <textarea
              id="prompt"
              placeholder="For example: Write Java code for two string multiplication..."
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              className="prompt-input"
              rows={4}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="language" className="form-label">
                Programming Language
              </label>
              <select
                id="language"
                value={chosenLanguage}
                onChange={(e) => setChosenLanguage(e.target.value)}
                className="language-select"
              >
                {PROGRAMMING_LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="context" className="form-label">
              Any extra details? (optional)
            </label>
            <textarea
              id="context"
              placeholder="Like: handle edge cases, use specific libraries, etc..."
              value={extraContext}
              onChange={(e) => setExtraContext(e.target.value)}
              className="context-input"
              rows={3}
            />
          </div>

          <div className="form-actions">
            <button
              onClick={generateCode}
              disabled={loading || !userPrompt.trim()}
              className="generate-button"
            >
              {loading ? (
                <>
                  <RefreshCw size={16} className="spinning" />
                  Working on it...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  Generate Code
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={generateCode} />}

      {loading && <LoadingSpinner message="Working on your code..." />}

      {showingResult && generatedResult && (
        <div className="generation-result">
          <div className="result-header">
            <h3>Here's Your Code</h3>
            <div className="result-actions">
              <button
                onClick={() => copyCodeToClipboard(generatedResult.code)}
                className="action-button"
                title="Copy to clipboard"
              >
                <Copy size={16} />
                Copy
              </button>
              <button onClick={startOver} className="clear-button">
                <RefreshCw size={16} />
                Clear
              </button>
            </div>
          </div>

          <div className="resizable-container">
            <div 
              className="code-section" 
              style={{ height: `${codeHeight}%` }}
            >
              <div className="section-header">
                <h4>Your Code</h4>
              </div>
              <div className="code-container">
                <CodeEditor
                  value={generatedResult.code}
                  onChange={() => {}} // read only
                  language={generatedResult.language}
                  readOnly
                  height="100%"
                />
              </div>
            </div>

            <div 
              className="splitter"
              onMouseDown={handleSplitterMouseDown}
            >
              <div className="splitter-line"></div>
              <div className="splitter-handle">⋮⋮⋮</div>
            </div>

            <div 
              className="explanation-section"
              style={{ height: `${100 - codeHeight}%` }}
            >
              <div className="section-header">
                <h4>What this does</h4>
              </div>
              <div className="explanation-content">
                <p className="explanation-text">{generatedResult.explanation}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .code-generation {
          padding: 24px;
          max-width: 1200px;
          margin: 0 auto;
        }
        
        .generation-form {
          background: white;
          border-radius: 8px;
          padding: 24px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          margin-bottom: 24px;
        }
        
        .form-group {
          margin-bottom: 20px;
        }
        
        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }
        
        .form-label {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
          font-weight: 500;
          color: #333;
          font-size: 14px;
        }
        
        .prompt-input,
        .context-input {
          width: 100%;
          padding: 12px;
          border: 1px solid #ddd;
          border-radius: 6px;
          font-size: 14px;
          font-family: inherit;
          resize: vertical;
          min-height: 100px;
          transition: border-color 0.2s ease;
        }
        
        .prompt-input:focus,
        .context-input:focus,
        .language-select:focus {
          outline: none;
          border-color: #007acc;
          box-shadow: 0 0 0 3px rgba(0, 122, 204, 0.1);
        }
        
        .language-select {
          width: 100%;
          padding: 12px;
          border: 1px solid #ddd;
          border-radius: 6px;
          font-size: 14px;
          background: white;
        }
        
        .form-actions {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
        }
        
        .generate-button {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 24px;
          background: #007acc;
          color: white;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: background-color 0.2s ease;
        }
        
        .generate-button:hover:not(:disabled) {
          background: #005a9e;
        }
        
        .generate-button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }
        
        .clear-button {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 16px;
          background: white;
          color: #555;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.2s ease;
          min-width: 80px;
          justify-content: center;
        }
        
        .clear-button:hover {
          border-color: #007acc;
          color: #007acc;
          background: #f8f9fa;
        }
        
        .spinning {
          animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        
        .generation-result {
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          overflow: hidden;
        }
        
        .result-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 24px;
          border-bottom: 1px solid #e0e0e0;
          background: #f8f9fa;
        }
        
        .result-header h3 {
          margin: 0;
          font-size: 18px;
          color: #333;
        }
        
        .result-actions {
          display: flex;
          gap: 8px;
        }
        
        .action-button {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 12px;
          border: 1px solid #ddd;
          border-radius: 4px;
          background: white;
          color: #555;
          font-size: 13px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        
        .action-button:hover {
          border-color: #007acc;
          color: #007acc;
          background: #f8f9fa;
        }
        
        .resizable-container {
          display: flex;
          flex-direction: column;
          height: 600px;
          border: 1px solid #e0e0e0;
          border-radius: 8px;
          overflow: hidden;
        }
        
        .code-section {
          display: flex;
          flex-direction: column;
          min-height: 100px;
          background: #f8f9fa;
        }
        
        .explanation-section {
          display: flex;
          flex-direction: column;
          min-height: 100px;
          background: white;
        }
        
        .section-header {
          padding: 12px 16px;
          border-bottom: 1px solid #e0e0e0;
          background: #f8f9fa;
          flex-shrink: 0;
        }
        
        .section-header h4 {
          margin: 0;
          font-size: 14px;
          font-weight: 500;
          color: #333;
        }
        
        .code-container {
          flex: 1;
          overflow: hidden;
        }
        
        .explanation-content {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
        }
        
        .explanation-text {
          margin: 0;
          color: #555;
          line-height: 1.6;
          white-space: pre-line;
          font-size: 14px;
        }
        
        .splitter {
          height: 8px;
          background: #f0f0f0;
          border-top: 1px solid #e0e0e0;
          border-bottom: 1px solid #e0e0e0;
          cursor: ns-resize;
          display: flex;
          align-items: center;
          justify-content: center;
          position: relative;
          transition: background-color 0.2s ease;
          flex-shrink: 0;
        }
        
        .splitter:hover {
          background: #e6e6e6;
        }
        
        .splitter-line {
          position: absolute;
          top: 50%;
          left: 0;
          right: 0;
          height: 1px;
          background: #ccc;
          transform: translateY(-50%);
        }
        
        .splitter-handle {
          font-size: 8px;
          color: #999;
          letter-spacing: 1px;
          user-select: none;
          background: white;
          padding: 0 8px;
          border-radius: 2px;
          border: 1px solid #ddd;
          line-height: 1;
        }
        
        @media (max-width: 768px) {
          .code-generation {
            padding: 16px;
          }
          
          .generation-form {
            padding: 20px;
          }
          
          .form-row {
            grid-template-columns: 1fr;
          }
          
          .result-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 12px;
            padding: 16px 20px;
          }
          
          .result-actions {
            width: 100%;
            justify-content: flex-start;
          }
          
          .resizable-container {
            height: 500px;
          }
          
          .section-header {
            padding: 10px 12px;
          }
          
          .explanation-content {
            padding: 12px;
          }
        }
      `}</style>
    </div>
  );
};

export default CodeGeneration;