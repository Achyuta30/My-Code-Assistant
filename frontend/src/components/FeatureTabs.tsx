import React from 'react';
import { FEATURES } from '../utils/constants';

interface FeatureTabsProps {
  activeFeature: string;
  onFeatureChange: (featureId: string) => void;
}

const FeatureTabs: React.FC<FeatureTabsProps> = ({ activeFeature, onFeatureChange }) => {
  return (
    <div className="feature-tabs">
      <div className="tabs-container">
        {FEATURES.map((feature) => (
          <button
            key={feature.id}
            className={`tab ${activeFeature === feature.id ? 'active' : ''}`}
            onClick={() => onFeatureChange(feature.id)}
            aria-selected={activeFeature === feature.id}
            role="tab"
          >
            <span className="tab-icon" aria-hidden="true">
              {feature.icon}
            </span>
            <span className="tab-title">{feature.title}</span>
          </button>
        ))}
      </div>
      
      <style>{`
        .feature-tabs {
          background: white;
          border-bottom: 1px solid #e0e0e0;
          padding: 0 24px;
          overflow-x: auto;
          scrollbar-width: thin;
          scrollbar-color: #ccc transparent;
        }
        
        .feature-tabs::-webkit-scrollbar {
          height: 4px;
        }
        
        .feature-tabs::-webkit-scrollbar-track {
          background: transparent;
        }
        
        .feature-tabs::-webkit-scrollbar-thumb {
          background: #ccc;
          border-radius: 2px;
        }
        
        .tabs-container {
          display: flex;
          gap: 8px;
          min-width: max-content;
        }
        
        .tab {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 16px 20px;
          border: none;
          background: transparent;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          color: #666;
          border-bottom: 3px solid transparent;
          transition: all 0.2s ease;
          white-space: nowrap;
          min-height: 60px;
        }
        
        .tab:hover {
          color: #007acc;
          background: #f8f9fa;
        }
        
        .tab.active {
          color: #007acc;
          border-bottom-color: #007acc;
          background: #f8f9fa;
        }
        
        .tab-icon {
          font-size: 16px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
        }
        
        .tab-title {
          font-weight: inherit;
        }
        
        @media (max-width: 768px) {
          .feature-tabs {
            padding: 0 16px;
          }
          
          .tab {
            padding: 12px 16px;
            font-size: 13px;
            min-height: 48px;
          }
          
          .tab-icon {
            font-size: 14px;
            width: 16px;
            height: 16px;
          }
        }
        
        @media (max-width: 480px) {
          .tab {
            flex-direction: column;
            gap: 4px;
            padding: 8px 12px;
            text-align: center;
          }
          
          .tab-title {
            font-size: 11px;
            line-height: 1.2;
          }
        }
      `}</style>
    </div>
  );
};

export default FeatureTabs;