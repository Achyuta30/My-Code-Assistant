import {
  ApiResponse,
  CodeGenerationRequest,
  GeneratedCode,
  CodeExplanationRequest,
  ExplanationResult,
  CodeRefactoringRequest,
  RefactoringResult,
  DebuggingRequest,
  DebuggingResult,
  OptimizationResult,
} from '../types';

class ApiService {
  private baseUrl: string;

  constructor() {
    // Set API base URL depending on environment
    this.baseUrl = import.meta.env.PROD 
      ? '/api' 
      : 'http://localhost:3001/api';
  }

  private cache = new Map<string, { data: any; timestamp: number }>();
  private readonly CACHE_DURATION = 30000; // 30 seconds

  private getCacheKey(endpoint: string, options: RequestInit = {}): string {
    return `${endpoint}-${JSON.stringify(options.body || '')}-${options.method || 'GET'}`;
  }

  private getFromCache<T>(key: string): ApiResponse<T> | null {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }
    return null;
  }

  private setCache<T>(key: string, data: ApiResponse<T>): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    // Look for cached response before making request
    const cacheKey = this.getCacheKey(endpoint, options);
    if (!options.method || options.method === 'GET') {
      const cached = this.getFromCache<T>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      const url = `${this.baseUrl}${endpoint}`;
      const response = await fetch(url, {
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
        ...options,
      });

      const data: ApiResponse<T> = await response.json();

      if (!response.ok) {
        throw new Error(data.message || data.error || 'Request failed');
      }

      // Store successful GET responses in cache
      if (!options.method || options.method === 'GET') {
        this.setCache(cacheKey, data);
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error instanceof Error ? error : new Error('Unknown error occurred');
    }
  }

  // Methods for interacting with AI-powered features
  async generateCode(request: CodeGenerationRequest): Promise<ApiResponse<GeneratedCode>> {
    return this.request('/ai/generate', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async explainCode(request: CodeExplanationRequest): Promise<ApiResponse<ExplanationResult>> {
    return this.request('/ai/explain', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async refactorCode(request: CodeRefactoringRequest): Promise<ApiResponse<RefactoringResult>> {
    return this.request('/ai/refactor', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async debugCode(request: DebuggingRequest): Promise<ApiResponse<DebuggingResult>> {
    return this.request('/ai/debug', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async optimizeCode(request: { code: string; language: string }): Promise<ApiResponse<OptimizationResult>> {
    return this.request('/ai/optimize', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async searchQuestion(request: { question: string; stream?: boolean }): Promise<ApiResponse<{ answer: string }>> {
    return this.request('/ai/search', {
      method: 'POST',
      body: JSON.stringify(request),
    });
  }

  async checkHealth(): Promise<ApiResponse> {
    return this.request('/health');
  }
}

export const apiService = new ApiService();