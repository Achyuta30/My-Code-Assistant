import { useState, useEffect, useCallback } from 'react';
import './App.css';
import Header from './components/Header';
import FeatureTabs from './components/FeatureTabs';
import GeneralSearchBar from './components/GeneralSearchBar';
import HistorySidebar from './components/HistorySidebar';
import CodeGeneration from './components/features/CodeGeneration';
import CodeExplanation from './components/features/CodeExplanation';
import CodeRefactoring from './components/features/CodeRefactoring';
import DebuggingAssistance from './components/features/DebuggingAssistance';
import { CodeOptimization } from './components/features/CodeOptimization';

// Root application component
const App = () => {
  const [currentTab, setCurrentTab] = useState('generate');
  const [showSidebar, setShowSidebar] = useState(false);
  const [userHistory, setUserHistory] = useState<any[]>([]);

  // Load history from localStorage on startup
  useEffect(() => {
    const savedStuff = localStorage.getItem('codeAssistantHistory');
    if (savedStuff) {
      try {
        const parsed = JSON.parse(savedStuff);
        setUserHistory(parsed);
      } catch (error) {
        console.log('Could not load saved history:', error);
      }
    }
  }, []);

  // save history changes to localStorage
  const saveHistoryToBrowser = useCallback((newHistory: any[]) => {
    localStorage.setItem('codeAssistantHistory', JSON.stringify(newHistory));
    setUserHistory(newHistory);
  }, []);

  // Add new entries to user's activity history
  const addNewHistoryItem = useCallback((item: any) => {
    const newItem = {
      ...item,
      id: Date.now().toString(),
      timestamp: Date.now()
    };
    const updatedHistory = [newItem, ...userHistory];
    saveHistoryToBrowser(updatedHistory);
  }, [userHistory, saveHistoryToBrowser]);

  // Make history function available to all components
  useEffect(() => {
    console.log('Setting up global history function');
    (window as any).addToHistory = addNewHistoryItem;
    console.log('History function is ready:', !!((window as any).addToHistory));
    
    // clean
    return () => {
      delete (window as any).addToHistory;
    };
  }, [addNewHistoryItem]);

  // Handle clicks on history items to restore previous sessions
  const restoreFromHistory = (historyItem: any) => {
    console.log('User selected history item:', historyItem);
    
    // switch tab
    setCurrentTab(historyItem.type);
    
    // wait for component load
    setTimeout(() => {
      if (historyItem.type === 'search') {
        // search
        const event = new CustomEvent('restoreSearchHistory', {
          detail: { 
            question: historyItem.content, 
            answer: historyItem.result 
          }
        });
        window.dispatchEvent(event);
      } else if (historyItem.type === 'generate') {
        // generate
        const event = new CustomEvent('restoreCodeHistory', {
          detail: { 
            prompt: historyItem.content,
            code: historyItem.result,
            language: historyItem.language || 'javascript',
            context: historyItem.context || ''
          }
        });
        window.dispatchEvent(event);
      } else if (historyItem.type === 'explain') {
        // explain
        console.log('Restoring explanation from history');
        const event = new CustomEvent('restoreExplainHistory', {
          detail: {
            code: historyItem.content,
            explanation: historyItem.result,
            language: historyItem.language || 'javascript'
          }
        });
        window.dispatchEvent(event);
      } else if (historyItem.type === 'refactor') {
        // refactor
        console.log('Restoring refactor from history');
        const event = new CustomEvent('restoreRefactorHistory', {
          detail: {
            originalCode: historyItem.content,
            refactoredCode: historyItem.result,
            language: historyItem.language || 'javascript',
            instructions: historyItem.context || ''
          }
        });
        window.dispatchEvent(event);
      } else if (historyItem.type === 'debug') {
        // debug
        console.log('Restoring debug session from history');
        const event = new CustomEvent('restoreDebugHistory', {
          detail: {
            code: historyItem.content,
            result: historyItem.result,
            language: historyItem.language || 'javascript',
            errorMessage: historyItem.context || '',
            context: historyItem.context || ''
          }
        });
        window.dispatchEvent(event);
      } else if (historyItem.type === 'optimize') {
        // optimize
        console.log('Restoring optimization from history');
        const event = new CustomEvent('restoreOptimizeHistory', {
          detail: {
            originalCode: historyItem.content,
            optimizedCode: historyItem.result,
            language: historyItem.language || 'javascript'
          }
        });
        window.dispatchEvent(event);
      }
    }, 300);
  };

  // Switch between different features based on selected tab
  const getCurrentComponent = () => {
    switch (currentTab) {
      case 'generate':
        return <CodeGeneration />;
      case 'explain':
        return <CodeExplanation />;
      case 'refactor':
        return <CodeRefactoring />;
      case 'debug':
        return <DebuggingAssistance />;
      case 'optimize':
        return <CodeOptimization />;
      default:
        return <CodeGeneration />;
    }
  };

  return (
    <div className="app">
      {/* History sidebar */}
      <HistorySidebar 
        isOpen={showSidebar}
        onToggle={() => setShowSidebar(!showSidebar)}
        onSelectHistory={restoreFromHistory}
        history={userHistory}
        onDeleteHistory={(id) => {
          // Remove item from history
          const filtered = userHistory.filter(item => item.id !== id);
          saveHistoryToBrowser(filtered);
        }}
      />
      
      {/* Main content */}
      <div className={`main-app ${showSidebar ? 'sidebar-open' : ''}`}>
        <Header />
        <GeneralSearchBar />
        <main className="main-content" role="main">
          <FeatureTabs 
            activeFeature={currentTab} 
            onFeatureChange={setCurrentTab} 
          />
          <div className="feature-content">
            {getCurrentComponent()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;