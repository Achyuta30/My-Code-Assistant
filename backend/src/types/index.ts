export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface CodeSearchRequest {
  query: string;
  language?: string;
  limit?: number;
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

export interface CodeOptimizationRequest {
  code: string;
  language: string;
}

export interface CodeSnippet {
  id: string;
  title: string;
  description: string;
  code: string;
  language: string;
  tags: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIServiceOptions {
  model?: string;
  maxTokens?: number;
  temperature?: number;
}

export interface FileUpload {
  filename: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface SearchResult {
  snippet: CodeSnippet;
  relevanceScore: number;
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