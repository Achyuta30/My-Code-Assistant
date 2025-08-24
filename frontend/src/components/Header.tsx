import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="header">
      <div className="header-content">
        <div className="logo">
          <img src="/logo.svg" alt="My Code Assistant" className="logo-image" />
          <h1>My Code Assistant</h1>
        </div>
        <div className="header-info">
          <span className="powered-by">Smart Code Helper</span>
        </div>
      </div>
      
      <style>{`
        .header {
          background: linear-gradient(135deg, #2563eb 0%, #1e40af 100%);
          color: white;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }
        
        .header-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px 24px;
          max-width: 1400px;
          margin: 0 auto;
        }
        
        .logo {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        
        .logo-image {
          width: 32px;
          height: 32px;
          border-radius: 6px;
        }
        
        .logo h1 {
          margin: 0;
          font-size: 20px;
          font-weight: 600;
          background: linear-gradient(90deg, #fff 0%, #e3f2fd 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .header-info {
          display: flex;
          align-items: center;
          gap: 16px;
        }
        
        .powered-by {
          font-size: 12px;
          color: rgba(255, 255, 255, 0.8);
          background: rgba(255, 255, 255, 0.1);
          padding: 4px 8px;
          border-radius: 12px;
          border: 1px solid rgba(255, 255, 255, 0.2);
        }
        
        @media (max-width: 768px) {
          .header-content {
            padding: 12px 16px;
          }
          
          .logo h1 {
            font-size: 18px;
          }
          
          .header-info {
            display: none;
          }
        }
        
        @media (max-width: 480px) {
          .logo {
            gap: 8px;
          }
          
          .logo h1 {
            font-size: 16px;
          }
        }
      `}</style>
    </header>
  );
};

export default Header;