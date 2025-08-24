export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface GeneratedCode {
  code: string;
  explanation: string;
  language: string;
  suggestions?: string[];
}

export interface ExplanationResult {
  explanation: string;
  breakdown: {
    concept: string;
    description: string;
  }[];
  complexity: 'low' | 'medium' | 'high';
}

export interface RefactoringResult {
  originalCode: string;
  refactoredCode: string;
  improvements: string[];
  explanation: string;
}

export interface DebuggingResult {
  issues: {
    type: 'error' | 'warning' | 'suggestion';
    line?: number;
    description: string;
    solution: string;
  }[];
  fixedCode?: string;
  explanation: string;
}

export interface OptimizationResult {
  originalCode: string;
  optimizedCode: string;
  improvements: string[];
  performanceGain: string;
  explanation: string;
}

export interface LoadingState {
  isLoading: boolean;
  error: string | null;
}

export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface CodeGenerationRequest {
  prompt: string;
  language: string;
  context?: string;
}

export interface CodeExplanationRequest {
  code: string;
  language?: string;
}

export interface CodeRefactoringRequest {
  code: string;
  language: string;
  instructions?: string;
}

export interface DebuggingRequest {
  code: string;
  language: string;
  error?: string;
  context?: string;
}