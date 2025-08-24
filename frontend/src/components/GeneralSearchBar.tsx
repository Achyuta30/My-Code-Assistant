import React, { useState, useEffect } from 'react';
import { useAsyncOperation } from '../hooks/useApi';
import LoadingSpinner from './LoadingSpinner';
import ErrorMessage from './ErrorMessage';
import { Search, MessageCircle, X } from 'lucide-react';

// Search bar for asking programming questions
const GeneralSearchBar = () => {
  const [userQuestion, setUserQuestion] = useState('');
  const [aiAnswer, setAiAnswer] = useState('');
  const [showResults, setShowResults] = useState(false);
  
  const { loading, error, execute } = useAsyncOperation();

  // Handle restoration of previous search results
  useEffect(() => {
    const restorePreviousSearch = (event: any) => {
      if (event.detail.question && event.detail.answer) {
        setUserQuestion(event.detail.question);
        setAiAnswer(event.detail.answer);
        setShowResults(true);
      }
    };

    window.addEventListener('restoreSearchHistory', restorePreviousSearch);
    return () => window.removeEventListener('restoreSearchHistory', restorePreviousSearch);
  }, []);

  // handle search
  const handleSearch = async () => {
    if (!userQuestion.trim() || loading) return;

    setShowResults(true);
    setAiAnswer('');
    
    
    // try getting a streaming response first for better experience
    try {
      const baseUrl = import.meta.env.PROD ? '' : 'http://localhost:3001';
      const response = await fetch(`${baseUrl}/api/ai/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: userQuestion.trim(), stream: true })
      });

      if (!response.ok) {
        throw new Error('Streaming request failed');
      }

      // read the streaming response piece by piece
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullAnswer = '';

      if (reader) {
        console.log('Getting streaming answer...');
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          fullAnswer += chunk;
          setAiAnswer(fullAnswer); // update the UI as we get more text
        }
        console.log('Streaming finished');
        
        // save the complete answer to history
        if ((window as any).addToHistory && fullAnswer) {
          (window as any).addToHistory({
            type: 'search',
            title: userQuestion.length > 50 ? userQuestion.substring(0, 50) + '...' : userQuestion,
            content: userQuestion,
            result: fullAnswer
          });
        }
      }
    } catch (streamError) {
      console.log('Streaming failed, trying regular request:', streamError);
      
      // if streaming doesn't work, fall back to regular API call
      const response = await execute(
        async () => {
          const baseUrl = import.meta.env.PROD ? '' : 'http://localhost:3001';
          const res = await fetch(`${baseUrl}/api/ai/search`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: userQuestion.trim(), stream: false })
          });
          return res.json();
        },
        undefined
      );

      // check if we got a good response
      if (response && typeof response === 'object' && 'success' in response && response.success && 'data' in response && response.data && typeof response.data === 'object' && 'answer' in response.data) {
        const answerText = response.data.answer as string || 'Could not get an answer.';
        setAiAnswer(answerText);
        
        // Store this search in history if it's a real answer
        if ((window as any).addToHistory && answerText !== 'Could not get an answer.') {
          (window as any).addToHistory({
            type: 'search',
            title: userQuestion.length > 50 ? userQuestion.substring(0, 50) + '...' : userQuestion,
            content: userQuestion,
            result: answerText
          });
        }
      }
    }
  };

  // handle enter key press in search box
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSearch();
    }
  };

  // clear everything and start over
  const clearSearch = () => {
    setUserQuestion('');
    setAiAnswer('');
    setShowResults(false);
  };

  return (
    <div className="general-search-bar">
      <div className="search-container">
        <div className="search-input-wrapper">
          <Search className="search-icon" size={20} />
          <input
            type="text"
            placeholder="Ask me anything"
            value={userQuestion}
            onChange={(e) => {
              setUserQuestion(e.target.value);
            }}
            onKeyDown={handleKeyPress}
            className="search-input"
            onFocus={() => setShowResults(true)}
          />
          <div className="search-actions">
            {userQuestion && (
              <button
                onClick={clearSearch}
                className="clear-button"
                title="Clear search"
              >
                <X size={16} />
              </button>
            )}
            <button
              onClick={handleSearch}
              disabled={loading || !userQuestion.trim()}
              className="search-button"
            >
              {loading ? 'Searching...' : 'Ask'}
            </button>
          </div>
        </div>
      </div>

      {showResults && (
        <div className="search-results">
          {error && <ErrorMessage message={error} onRetry={handleSearch} />}
          
          {loading && <LoadingSpinner message="Thinking about your question..." />}
          
          {aiAnswer && !loading && (
            <div className="answer-container">
              <div className="answer-header">
                <MessageCircle size={16} />
                <span>Answer</span>
                <button 
                  onClick={() => setShowResults(false)}
                  className="collapse-button"
                  title="Hide answer"
                >
                  <X size={16} />
                </button>
              </div>
              <div className="answer-content">
                <div className="answer-text">{aiAnswer}</div>
              </div>
            </div>
          )}
        </div>
      )}

      <style>{`
        .general-search-bar {
          background: white;
          border-bottom: 1px solid #e0e0e0;
          padding: 16px 24px;
        }

        .search-container {
          max-width: 1000px;
          margin: 0 auto;
        }

        .search-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
          background: #f8f9fa;
          border: 2px solid #e9ecef;
          border-radius: 12px;
          transition: all 0.2s ease;
        }

        .search-input-wrapper:focus-within {
          border-color: #007acc;
          box-shadow: 0 0 0 3px rgba(0, 122, 204, 0.1);
        }

        .search-icon {
          position: absolute;
          left: 16px;
          color: #666;
          pointer-events: none;
        }

        .search-input {
          flex: 1;
          padding: 14px 16px 14px 48px;
          border: none;
          background: transparent;
          font-size: 16px;
          outline: none;
          color: #333;
        }

        .search-input::placeholder {
          color: #999;
        }

        .search-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          padding-right: 8px;
        }

        .clear-button {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          background: none;
          border: none;
          border-radius: 6px;
          color: #666;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .clear-button:hover {
          background: #e9ecef;
          color: #333;
        }

        .search-button {
          background: #007acc;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          min-width: 80px;
        }

        .search-button:hover:not(:disabled) {
          background: #005a9e;
        }

        .search-button:disabled {
          background: #ccc;
          cursor: not-allowed;
        }

        .search-results {
          max-width: 1000px;
          margin: 16px auto 0;
          background: white;
          border: 1px solid #e0e0e0;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .answer-container {
          background: white;
        }

        .answer-header {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 16px 20px;
          background: #f8f9fa;
          border-bottom: 1px solid #e0e0e0;
          font-weight: 500;
          color: #333;
        }

        .collapse-button {
          margin-left: auto;
          background: none;
          border: none;
          color: #666;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 24px;
          height: 24px;
          border-radius: 4px;
          transition: all 0.2s ease;
        }

        .collapse-button:hover {
          background: #e9ecef;
          color: #333;
        }

        .answer-content {
          max-height: 400px;
          overflow-y: auto;
        }

        .answer-text {
          margin: 0;
          padding: 20px;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          font-size: 14px;
          line-height: 1.7;
          white-space: pre-wrap;
          word-wrap: break-word;
          color: #333;
          background: #f8f9fa;
          border: 1px solid #e9ecef;
          border-radius: 6px;
          overflow-x: auto;
        }
        
        .answer-text code {
          font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
          background: #e9ecef;
          padding: 2px 4px;
          border-radius: 3px;
          font-size: 13px;
        }

        @media (max-width: 768px) {
          .general-search-bar {
            padding: 12px 16px;
          }

          .search-input {
            font-size: 16px; /* prevent zoom on iOS */
          }

          .search-input::placeholder {
            font-size: 14px;
          }

          .search-actions {
            gap: 4px;
          }

          .search-button {
            padding: 8px 16px;
            min-width: 70px;
            font-size: 13px;
          }

          .answer-text {
            padding: 16px;
            font-size: 13px;
          }
        }
      `}</style>
    </div>
  );
};

export default GeneralSearchBar;