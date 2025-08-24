import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Trash2, Filter } from 'lucide-react';

interface HistoryItem {
  id: string;
  type: 'generate' | 'explain' | 'refactor' | 'debug' | 'optimize' | 'search';
  title: string;
  content: string;
  result: string;
  timestamp: number;
  language?: string;
  context?: string;
}

interface HistorySidebarProps {
  isOpen: boolean;
  onToggle: () => void;
  onSelectHistory: (item: HistoryItem) => void;
  history: HistoryItem[];
  onDeleteHistory: (id: string) => void;
}

const HistorySidebar: React.FC<HistorySidebarProps> = ({ isOpen, onToggle, onSelectHistory, history, onDeleteHistory }) => {
  const [filterDays, setFilterDays] = useState<number>(30);

  // Show recent activity
  const getFilteredHistory = () => {
    const cutoffTime = Date.now() - (filterDays * 24 * 60 * 60 * 1000);
    return history.filter(item => item.timestamp >= cutoffTime);
  };

  // Remove item from history
  const deleteItem = (id: string) => {
    onDeleteHistory(id);
  };

  // Make timestamps readable
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  // Color-code different activity types
  const getTypeColor = (type: string) => {
    const colors = {
      generate: '#10b981',
      explain: '#3b82f6',
      refactor: '#f59e0b',
      debug: '#ef4444',
      optimize: '#0df109ff',
      search: '#0a69efff'
    };
    return colors[type as keyof typeof colors] || '#0a69efff';
  };

  const filteredHistory = getFilteredHistory();

  return (
    <>
      {/* Toggle Button */}
      <button 
        onClick={onToggle}
        className="sidebar-toggle"
        aria-label={isOpen ? 'Close history' : 'Open history'}
      >
        {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
      </button>

      {/* Sidebar */}
      <div className={`history-sidebar ${isOpen ? 'open' : 'closed'}`}>
        <div className="sidebar-header">
          <h3>History</h3>
          <div className="filter-section">
            <Filter size={16} />
            <select 
              value={filterDays} 
              onChange={(e) => setFilterDays(Number(e.target.value))}
              className="filter-select"
            >
              <option value={7}>Last 7 days</option>
              <option value={15}>Last 15 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </div>
        </div>

        <div className="history-list">
          {filteredHistory.length === 0 ? (
            <div className="empty-history">
              <Calendar size={24} />
              <p>No history found</p>
              <span>Start using the assistant to see your history here</span>
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div key={item.id} className="history-item">
                <div className="item-header" onClick={() => onSelectHistory(item)}>
                  <div 
                    className="item-type" 
                    style={{ backgroundColor: getTypeColor(item.type) }}
                  >
                    {item.type}
                  </div>
                  <div className="item-content">
                    <h4>{item.title}</h4>
                    <p>{item.content.substring(0, 60)}...</p>
                    <span className="item-time">{formatTime(item.timestamp)}</span>
                  </div>
                </div>

                <div className="item-actions">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteItem(item.id);
                    }}
                    className="delete-btn"
                    title="Delete item"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <style>{`
        .sidebar-toggle {
          position: fixed;
          left: ${isOpen ? '320px' : '10px'};
          top: 100px;
          z-index: 1001;
          background: #2563eb;
          color: white;
          border: none;
          border-radius: 6px;
          padding: 8px;
          cursor: pointer;
          transition: all 0.3s ease;
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
        }

        .sidebar-toggle:hover {
          background: #1d4ed8;
          transform: scale(1.05);
        }

        .history-sidebar {
          position: fixed;
          left: ${isOpen ? '0' : '-340px'};
          top: 0;
          width: 320px;
          height: 100vh;
          background: #ffffff;
          border-right: 1px solid #e5e7eb;
          z-index: 1000;
          transition: left 0.3s ease;
          display: flex;
          flex-direction: column;
          box-shadow: ${isOpen ? '2px 0 10px rgba(0, 0, 0, 0.1)' : 'none'};
        }

        .sidebar-header {
          padding: 20px 16px 16px;
          border-bottom: 1px solid #e5e7eb;
          background: #f9fafb;
        }

        .sidebar-header h3 {
          margin: 0 0 12px 0;
          font-size: 18px;
          font-weight: 600;
          color: #111827;
        }

        .filter-section {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #6b7280;
        }

        .filter-select {
          border: 1px solid #d1d5db;
          border-radius: 4px;
          padding: 4px 8px;
          font-size: 12px;
          background: white;
          cursor: pointer;
        }

        .filter-select:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.1);
        }

        .history-list {
          flex: 1;
          overflow-y: auto;
          padding: 8px;
        }

        .empty-history {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          height: 200px;
          text-align: center;
          color: #6b7280;
        }

        .empty-history p {
          margin: 8px 0 4px;
          font-weight: 500;
        }

        .empty-history span {
          font-size: 12px;
        }

        .history-item {
          margin-bottom: 8px;
          border: 1px solid #e5e7eb;
          border-radius: 8px;
          background: #ffffff;
          overflow: hidden;
          transition: all 0.2s ease;
        }

        .history-item:hover {
          border-color: #d1d5db;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .item-header {
          padding: 12px;
          cursor: pointer;
          display: flex;
          gap: 8px;
        }

        .item-type {
          padding: 2px 8px;
          border-radius: 12px;
          color: white;
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          height: fit-content;
          white-space: nowrap;
        }

        .item-content {
          flex: 1;
        }

        .item-content h4 {
          margin: 0 0 4px;
          font-size: 14px;
          font-weight: 500;
          color: #111827;
          line-height: 1.3;
        }

        .item-content p {
          margin: 0 0 4px;
          font-size: 12px;
          color: #6b7280;
          line-height: 1.4;
        }

        .item-time {
          font-size: 11px;
          color: #9ca3af;
        }

        .item-actions {
          display: flex;
          gap: 4px;
          padding: 0 12px 8px;
          justify-content: flex-end;
        }

        .delete-btn {
          padding: 4px;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.2s ease;
          background: #fef2f2;
          color: #dc2626;
        }

        .delete-btn:hover {
          background: #fee2e2;
          color: #b91c1c;
        }

        @media (max-width: 768px) {
          .history-sidebar {
            width: 280px;
          }
          
          .sidebar-toggle {
            left: ${isOpen ? '290px' : '10px'};
          }
        }
      `}</style>
    </>
  );
};

export default HistorySidebar;