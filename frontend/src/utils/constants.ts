export const PROGRAMMING_LANGUAGES = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'csharp', label: 'C#' },
  { value: 'cpp', label: 'C++' },
  { value: 'c', label: 'C' },
  { value: 'go', label: 'Go' },
  { value: 'rust', label: 'Rust' },
  { value: 'php', label: 'PHP' },
  { value: 'ruby', label: 'Ruby' },
  { value: 'swift', label: 'Swift' },
  { value: 'kotlin', label: 'Kotlin' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
  { value: 'sql', label: 'SQL' },
];

export const FEATURES = [
  {
    id: 'generate',
    title: 'Code Generation',
    description: 'Write code from descriptions',
    icon: '💻',
  },
  {
    id: 'explain',
    title: 'Code Explanation',
    description: 'Understand what code does',
    icon: '💬',
  },
  {
    id: 'refactor',
    title: 'Code Refactoring',
    description: 'Clean up messy code',
    icon: '🔄',
  },
  {
    id: 'debug',
    title: 'Debugging Assistance',
    description: 'Find and fix bugs',
    icon: '🔍',
  },
  {
    id: 'optimize',
    title: 'Code Optimization',
    description: 'Speed up slow code',
    icon: '📈',
  },
];

export const COMPLEXITY_COLORS = {
  low: '#4caf50',
  medium: '#ff9800',
  high: '#f44336',
};

export const ISSUE_TYPE_COLORS = {
  error: '#f44336',
  warning: '#ff9800',
  suggestion: '#2196f3',
};

export const THEME_OPTIONS = [
  { value: 'vs-dark', label: 'Dark' },
  { value: 'vs', label: 'Light' },
  { value: 'hc-black', label: 'High Contrast Dark' },
];


export const API_ENDPOINTS = {
  SEARCH: '/search',
  AI_GENERATE: '/ai/generate',
  AI_EXPLAIN: '/ai/explain',
  AI_REFACTOR: '/ai/refactor',
  AI_DEBUG: '/ai/debug',
  HEALTH: '/health',
};

export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error, check your connection',
  SERVER_ERROR: 'Server error, try again later',
  VALIDATION_ERROR: 'Check your input and try again',
  RATE_LIMIT_ERROR: 'Too many requests, wait a bit',
  UNKNOWN_ERROR: 'Something went wrong, try again',
};

export const SUCCESS_MESSAGES = {
  CODE_GENERATED: 'Code generated!',
  CODE_EXPLAINED: 'Code explained!',
  CODE_REFACTORED: 'Code refactored!',
  CODE_DEBUGGED: 'Code debugged!',
  SEARCH_COMPLETED: 'Search done!',
};