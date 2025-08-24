import React from 'react';

interface LoadingSpinnerProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  message?: string;
}

const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({ 
  size = 'medium', 
  color = '#007acc',
  message
}) => {
  const getSizeStyles = () => {
    switch (size) {
      case 'small':
        return { width: '20px', height: '20px', borderWidth: '2px' };
      case 'large':
        return { width: '48px', height: '48px', borderWidth: '4px' };
      default:
        return { width: '32px', height: '32px', borderWidth: '3px' };
    }
  };

  const sizeStyles = getSizeStyles();

  return (
    <div className="loading-container">
      <div 
        className="spinner"
        style={{
          ...sizeStyles,
          borderColor: `#e3e3e3`,
          borderTopColor: color,
        }}
      />
      {message && <span className="loading-message">{message}</span>}
      
      <style>{`
        .loading-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 12px;
          padding: 20px;
        }
        
        .spinner {
          border-style: solid;
          border-radius: 50%;
          animation: spin 1s linear infinite;
        }
        
        .loading-message {
          font-size: 14px;
          color: #666;
          text-align: center;
        }
        
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default LoadingSpinner;