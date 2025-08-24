import React from 'react';

interface ErrorMessageProps {
  message: string;
  onRetry?: () => void;
  className?: string;
}

const ErrorMessage: React.FC<ErrorMessageProps> = ({ 
  message, 
  onRetry, 
  className = '' 
}) => {
  return (
    <div className={`error-container ${className}`}>
      <div className="error-content">
        <div className="error-icon">⚠️</div>
        <div className="error-text">
          <h3 className="error-title">Something went wrong</h3>
          <p className="error-message">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button className="retry-button" onClick={onRetry}>
          Try Again
        </button>
      )}
      
      <style>{`
        .error-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 24px;
          border: 1px solid #ffcdd2;
          border-radius: 8px;
          background-color: #ffebee;
          margin: 16px 0;
        }
        
        .error-content {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          text-align: left;
          width: 100%;
        }
        
        .error-icon {
          font-size: 24px;
          flex-shrink: 0;
        }
        
        .error-text {
          flex: 1;
        }
        
        .error-title {
          margin: 0 0 8px 0;
          font-size: 16px;
          font-weight: 600;
          color: #c62828;
        }
        
        .error-message {
          margin: 0;
          font-size: 14px;
          color: #d32f2f;
          line-height: 1.4;
        }
        
        .retry-button {
          padding: 8px 16px;
          border: 1px solid #d32f2f;
          border-radius: 4px;
          background: white;
          color: #d32f2f;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        
        .retry-button:hover {
          background: #d32f2f;
          color: white;
        }
        
        .retry-button:active {
          transform: translateY(1px);
        }
        
        @media (max-width: 480px) {
          .error-container {
            padding: 16px;
          }
          
          .error-content {
            flex-direction: column;
            text-align: center;
            gap: 8px;
          }
          
          .error-icon {
            align-self: center;
          }
        }
      `}</style>
    </div>
  );
};

export default ErrorMessage;