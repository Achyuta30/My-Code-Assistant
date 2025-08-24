import OpenAI from 'openai';
import { config } from '../config/index';
import {
  GeneratedCode,
  ExplanationResult,
  RefactoringResult,
  DebuggingResult,
  OptimizationResult,
} from '../types';

// Main service for OpenAI integration and code processing
class AIService {
  private openai: OpenAI;
  private cache = new Map<string, any>();
  private cacheTime = 60 * 60 * 1000;

  constructor() {
    // Initialize OpenAI with API key from config
    this.openai = new OpenAI({
      apiKey: config.openaiApiKey,
      timeout: 30000,
      maxRetries: 1,
    });
  }

  // Send request to OpenAI API with proper error handling
  private async callOpenAI(prompt: string, type: string): Promise<string> {
    console.log(`Starting ${type} request`);
    
    try {
      // Set up system prompts based on request type
      let systemPrompt = '';
      
      if (type === 'code') {
        systemPrompt = 'Generate working code ONLY. Do not include any introductory text like "Sure thing!" or "Here\'s a simple code..." or "Let\'s dive right in". Start directly with the code. Write all code comments and print/console statements in natural human language - casual, conversational style like a real developer would write. Use phrases like "let me check", "got it", "this part handles", "all set" instead of formal descriptions. Make comments sound human, not AI-generated.';
      } else if (type === 'explain') {
        systemPrompt = 'Analyze this code and provide a clear explanation using simple bullet points. Write explanations like a computer science student would - technically sound but accessible. Break down what the code does, how it works, and key concepts. Use simple bullet points with dashes (- ). Focus on logic flow, important details, and practical understanding. Do not use any markdown formatting, backticks, or code blocks.';
      } else if (type === 'fix') {
        systemPrompt = 'You are a code formatter. Your ONLY job is to return code in the exact format requested. Do not add explanations, markdown, or backticks. Follow the format exactly as specified in the prompt. Return only the requested sections: REFACTORED_CODE, IMPROVEMENTS, EXPLANATION. Nothing else.';
      } else if (type === 'debug') {
        systemPrompt = 'You are a debugging assistant. Follow the user\'s format instructions exactly. When writing code, use natural human comments like "let me check this", "grab the result", "this handles when", etc. Do not add extra explanations beyond what is requested.';
      } else if (type === 'optimize') {
        systemPrompt = 'You are an expert algorithmic optimization specialist with deep knowledge of computer science fundamentals. Focus on identifying algorithmic patterns and mathematical solutions. Recognize when loops can be replaced with formulas (arithmetic series, geometric series, etc.), when O(n²) algorithms can become O(n log n) or O(n), and when mathematical properties can eliminate computation entirely. Always analyze Big O complexity and provide specific algorithmic improvements.';
      } else {
        systemPrompt = 'You are an expert programmer. Write accurate, complete code with natural human-style comments. Use correct syntax for each language (Python: # comments, ** for power; JavaScript: // comments). Provide direct, helpful answers with working code examples. Write comments like a human developer would - natural and explanatory, not robotic.';
      }

      // Build and send API request
      const requestParams: any = {
        model: config.openaiModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: config.temperature,
        stream: false,
      };
      
      // Optional token limit from configuration
      if (config.maxTokens > 0) {
        requestParams.max_tokens = config.maxTokens;
      }
      
      // Performance optimizations
      requestParams.stream = false;
      requestParams.logprobs = null;
      
      const response = await this.openai.chat.completions.create(requestParams);

      const answer = response.choices[0]?.message?.content;
      if (!answer) {
        throw new Error('OpenAI returned empty response');
      }

      console.log(`Got response for ${type} request`);
      return answer;
      
    } catch (error) {
      console.error(`${type} request failed:`, error);
      throw new Error(`AI request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Stream responses for real-time user feedback
  private async streamOpenAI(prompt: string, type: string): Promise<AsyncIterable<string>> {
    console.log(`Starting streaming ${type} request`);
    
    try {
      // Configuration prompts for streaming requests
      let systemPrompt = '';
      if (type === 'code') {
        systemPrompt = 'Write production-quality code with comprehensive documentation and error handling. Use professional coding standards.';
      } else if (type === 'explain') {
        systemPrompt = 'Provide detailed technical analysis with clear explanations of code functionality and implementation.';
      } else if (type === 'fix') {
        systemPrompt = 'Refactor code to improve quality, performance, and maintainability. Show the improved version first.';
      } else if (type === 'debug') {
        systemPrompt = 'Identify and solve code issues systematically. Provide clear problem-solution pairs.';
      } else if (type === 'optimize') {
        systemPrompt = 'Make code faster and more efficient. Show practical optimizations that work in real projects.';
      } else {
        systemPrompt = 'You are an expert programming consultant providing comprehensive, ChatGPT-quality responses. Give structured, detailed answers with practical examples, complete code snippets, and thorough explanations. Include clear sections, step-by-step guides when relevant, and actionable advice. Write like a senior developer mentoring someone.';
      }

      const streamParams: any = {
        model: config.openaiModel,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: prompt }
        ],
        temperature: config.temperature,
        stream: true,
      };
      
      // Apply token limits if configured
      if (config.maxTokens > 0) {
        streamParams.max_tokens = config.maxTokens;
      }
      
      const stream = await this.openai.chat.completions.create(streamParams) as any;

      // Return generator for step by step streaming
      return (async function* () {
        for await (const chunk of stream) {
          const text = chunk.choices[0]?.delta?.content || '';
          if (text) {
            yield text;
          }
        }
      })();
      
    } catch (error) {
      console.error(`Streaming ${type} failed:`, error);
      throw new Error('Streaming failed');
    }
  }

  // Remove markdown formatting from responses
  private cleanResponse(text: string): string {
    return text
      .replace(/```[\w]*\n?/g, '')
      .replace(/```/g, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .trim();
  }

  // Structure debug output with proper sections
  private formatDebugResponse(response: string): string {
    let formatted = response
      .replace(/```[\w]*\n?/g, '')
      .replace(/```/g, '')
      .trim();

    // Format debug sections consistently
    formatted = formatted
      .replace(/\*\*BUGS FOUND:\*\*/g, '\n**BUGS FOUND:**\n')
      .replace(/\*\*FIXED CODE:\*\*/g, '\n**FIXED CODE:**\n')
      .replace(/BUGS FOUND:/g, '\n**BUGS FOUND:**\n')
      .replace(/FIXED CODE:/g, '\n**FIXED CODE:**\n');

    // Remove excess line breaks
    formatted = formatted
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    return formatted;
  }

  // Convert explanations to readable bullet format
  private formatExplanation(text: string): string {
    // Remove markdown formatting
    text = text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .trim();
    
    // Skip formatting if bullets already present
    if (text.includes('- ') || text.includes('• ')) {
      return text;
    }
    
    // Convert sentences to bullet list
    const sentences = text
      .split(/[.!]\s+/)
      .filter(sentence => sentence.trim().length > 10)
      .map(sentence => sentence.trim())
      .filter(sentence => sentence.length > 0);
    
    if (sentences.length > 1) {
      return sentences.map(sentence => {
        // keep proper punctuation
        if (!sentence.endsWith('.') && !sentence.endsWith('!') && !sentence.endsWith('?')) {
          sentence += '.';
        }
        return `- ${sentence}`;
      }).join('\n');
    }
    
    return text;
  }

  // Parse AI response to extract clean code and explanation
  private parseCodeGenResponse(response: string, language: string): { code: string, explanation: string } {
    let cleanResponse = response.trim();
    
    // Strip markdown formatting
    cleanResponse = cleanResponse.replace(/```[\w]*\n?/g, '').replace(/```/g, '');
    
    // Remove conversational AI patterns
    cleanResponse = cleanResponse.replace(/^(Sure thing!|Here's|Let's dive right in|I'll help you|Let me|Certainly!|Of course!)[^:]*:\s*/i, '');
    cleanResponse = cleanResponse.replace(/^(Here's a[^.]*\.)?\s*/i, '');
    cleanResponse = cleanResponse.replace(/^(This|Below is|The following)[^:]*:\s*/i, '');
    
    // Look for explanation section marker
    const explainMatch = cleanResponse.split(/### EXPLANATION/i);
    
    let codeSection = '';
    let explanationSection = '';
    
    if (explainMatch.length > 1) {
      // Split found - separate code from explanation
      codeSection = explainMatch[0].trim();
      explanationSection = explainMatch[1].trim();
      
      // Format as bullet points
      explanationSection = this.formatExplanation(explanationSection);
    } else {
      // No split found so treat as pure code
      codeSection = cleanResponse.trim();
      explanationSection = `This ${language} code solves your request. Each part is commented to explain what it does.`;
    }
    
    // final cleanup of code section
    codeSection = codeSection.replace(/^(Sure thing!|Here's|Let's dive right in|I'll help you|Let me|Certainly!|Of course!)[^:]*:\s*/i, '');
    codeSection = codeSection.replace(/^(Here's a[^.]*\.)?\s*/i, '');
    codeSection = codeSection.replace(/^(This|Below is|The following)[^:]*:\s*/i, '');
    
    return {
      code: codeSection,
      explanation: explanationSection
    };
  }

  // validate optimization quality
  private validateOptimization(original: string, optimized: string, improvements: string[]): boolean {
    // Check if optimized code exists and is different from original
    if (!optimized || optimized.trim().length === 0) {
      return false;
    }
    
    // Check if optimization is meaningful 
    if (optimized.trim() === original.trim()) {
      return false;
    }
    
    // Check if improvements contain complexity-related information
    const hasComplexityImprovement = improvements.some(improvement => 
      improvement.match(/O\(.*?\)|complexity|algorithm|performance|time|space/i)
    );
    
    // Check for common optimization patterns
    const hasOptimizationPattern = improvements.some(improvement =>
      improvement.match(/formula|mathematical|loop.*replaced|memoiz|cache|hash.*map|sort|binary.*search/i)
    );
    
    // Check it's more than formatting changes
    const originalNormalized = original.replace(/\s+/g, ' ').trim();
    const optimizedNormalized = optimized.replace(/\s+/g, ' ').trim();
    const similarity = this.calculateStringSimilarity(originalNormalized, optimizedNormalized);
    
    if (similarity > 0.9 && !hasComplexityImprovement && !hasOptimizationPattern) {
      return false;
    }
    
    return true;
  }
  
  // calculate string similarity using basic algorithm
  private calculateStringSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }
  
  // calculate levenshtein distance
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
    
    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,     // insertion
          matrix[j - 1][i] + 1,     // deletion
          matrix[j - 1][i - 1] + indicator // substitution
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  // cache management utilities
  private getCacheKey(text: string): string {
    return text.toLowerCase().trim();
  }

  private getFromCache(key: string): any {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTime) {
      console.log('Found cached response');
      return cached.data;
    }
    return null;
  }

  private saveToCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  // Generate code from user description with explanations
  async generateCode(prompt: string, language: string, context?: string): Promise<GeneratedCode> {
    const cacheKey = this.getCacheKey(`generate-${language}-${prompt}-${context || ''}`);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    // Build prompt with context
    let fullPrompt = `Write only ${language} code for: ${prompt}`;
    if (context) {
      fullPrompt += `. Additional context: ${context}`;
    }
    fullPrompt += '. After the code, add a brief explanation starting with "### EXPLANATION" using bullet points (- ) to explain what the code does and how it works.';

    const response = await this.callOpenAI(fullPrompt, 'code');
    
    // Extract code and explanation sections
    const { code, explanation } = this.parseCodeGenResponse(response, language);
    console.log('Final explanation being sent:', explanation);
    
    const result = {
      code: code,
      explanation: explanation,
      language,
      suggestions: [
        'Test the code with sample inputs',
        'Add error handling for edge cases',
        'Consider performance for large inputs',
        'Add input validation',
        'Document any assumptions'
      ],
    };

    this.saveToCache(cacheKey, result);
    return result;
  }

  // Stream code generation for real-time display
  async generateCodeStream(prompt: string, language: string): Promise<AsyncIterable<string>> {
    const fullPrompt = `Generate high-quality ${language} code that ${prompt}. Include comprehensive comments, error handling, and follow best practices.`;
    return this.streamOpenAI(fullPrompt, 'code');
  }

  // Analyze code and provide detailed explanation
  async explainCode(code: string, language?: string): Promise<ExplanationResult> {
    const lang = language || 'code';
    const cacheKey = this.getCacheKey(`explain-${lang}-${code}`);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    const prompt = `Please provide a comprehensive analysis of this ${lang} code:

// ${lang}
${code}

Analyze and explain:
1. Overall purpose and functionality
2. Step-by-step logic breakdown
3. Algorithm complexity (time/space)
4. Key implementation details
5. Potential improvements or optimizations
6. Edge cases and error handling
7. Code quality and best practices`;

    const response = await this.callOpenAI(prompt, 'explain');
    
    const result = {
      explanation: this.cleanResponse(response),
      breakdown: [],
      complexity: 'medium' as const,
    };

    this.saveToCache(cacheKey, result);
    return result;
  }

  // streaming code explanation method
  async explainCodeStream(code: string, language?: string): Promise<AsyncIterable<string>> {
    const lang = language || 'code';
    const prompt = `Provide comprehensive technical analysis of this ${lang} code including functionality breakdown, complexity analysis, and implementation details: ${code}`;
    return this.streamOpenAI(prompt, 'explain');
  }

  // Refactor code for better quality and maintainability
  async refactorCode(code: string, language: string, instructions?: string): Promise<RefactoringResult> {
    const cacheKey = this.getCacheKey(`refactor-${language}-${code}-${instructions || ''}`);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    let prompt = `Refactor and improve this ${language} code for better quality, maintainability, and performance:

${code}`;

    if (instructions) {
      prompt += `\n\nSpecific requirements: ${instructions}`;
    }

    prompt += `

CRITICAL: You MUST use this EXACT format. Any other format will be rejected.

DO NOT write: "Here is the improved version" or code blocks or any explanations before code.
DO NOT use markdown, backticks, or code blocks.
DO NOT mix explanations with code.

START your response with exactly this:

REFACTORED_CODE:
[only the clean refactored code goes here - no introductory text, no explanations, no backticks]

IMPROVEMENTS:
- [improvement point 1]
- [improvement point 2]
- [improvement point 3]
- [improvement point 4]
- [improvement point 5]

EXPLANATION:
[brief summary]

FOLLOW THIS FORMAT EXACTLY.`;

    const response = await this.callOpenAI(prompt, 'fix');
    
    // Parse response into sections similar to optimization
    let refactoredCode = '';
    let improvements: string[] = [];
    let explanation = '';
    
    const sections = response.split(/(?=REFACTORED_CODE|IMPROVEMENTS|EXPLANATION)/i);
    
    for (const section of sections) {
      const trimmedSection = section.trim();
      
      if (trimmedSection.match(/^REFACTORED_CODE/i)) {
        refactoredCode = trimmedSection
          .replace(/^REFACTORED_CODE[:\s]*/i, '')
          .replace(/```[\w]*\n?/g, '')
          .replace(/```\s*/g, '')
          .trim();
      }
      else if (trimmedSection.match(/^IMPROVEMENTS/i)) {
        const improvementsText = trimmedSection
          .replace(/^IMPROVEMENTS[:\s]*/i, '')
          .trim();
        
        improvements = improvementsText
          .split(/\n/)
          .filter(line => line.trim())
          .map(line => line
            .replace(/^(\d+\.\s*|-\s*|\*\s*|•\s*)/, '')
            .replace(/\*\*(.*?)\*\*/g, '$1')
            .replace(/\*(.*?)\*/g, '$1')
            .trim()
          )
          .filter(line => line.length > 0 && !line.match(/^(EXPLANATION|REFACTORED_CODE)/i));
      }
      else if (trimmedSection.match(/^EXPLANATION/i)) {
        explanation = trimmedSection
          .replace(/^EXPLANATION[:\s]*/i, '')
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/\*(.*?)\*/g, '$1')
          .trim();
      }
    }
    
    // FORCE extraction of clean code
    if (!refactoredCode) {
      let fullResponse = response;
      
      // Remove everything before the actual code
      fullResponse = fullResponse.replace(/^Here's.*?:\s*/i, '');
      fullResponse = fullResponse.replace(/^.*?refactored.*?:\s*/i, '');
      
      // Extract code between ``` language```
      let codeMatch = fullResponse.match(/```c?\s*\n([\s\S]*?)\n```/);
      if (codeMatch) {
        refactoredCode = codeMatch[1].trim();
      } else {
        // If no code blocks, extract everything before "### Improvements"
        const beforeImprovements = fullResponse.split(/### Improvements/)[0];
        // Remove any remaining backticks and clean
        refactoredCode = beforeImprovements
          .replace(/```[\w]*\s*/g, '')
          .replace(/```\s*/g, '')
          .trim();
      }
    }
    // FORCE extraction of improvements 
    if (improvements.length === 0) {
      // Look for ### Improvements Happend or not: section
      const improvementsMatch = response.match(/### Improvements Made:\s*([\s\S]*?)(?=\n\n|\n### |$)/i);
      if (improvementsMatch) {
        const improvementsSection = improvementsMatch[1];
        const extractedImprovements = improvementsSection
          .split(/\n/)
          .filter(line => line.trim().match(/^\d+\.\s*\*\*|\d+\.\s|\*\s|-\s/))
          .map(line => {
            // Remove numbering, bullets, and markdown formatting
            return line
              .replace(/^\d+\.\s*\*\*(.*?)\*\*:\s*/g, '$1: ')
              .replace(/^\d+\.\s*\*\*(.*?)\*\*/g, '$1')
              .replace(/^\d+\.\s*/g, '')
              .replace(/^\*\s*/g, '')
              .replace(/^-\s*/g, '')
              .replace(/\*\*(.*?)\*\*/g, '$1')
              .trim();
          })
          .filter(line => line.length > 5); // Filter out very short lines
        
        if (extractedImprovements.length > 0) {
          improvements = extractedImprovements;
        }
      }
      
      // fallback if no improvements found
      if (improvements.length === 0) {
        improvements = [
          'Modular code structure with separate functions',
          'Dynamic memory allocation for flexibility', 
          'Improved error handling and validation',
          'Better code organization and readability',
          'Enhanced maintainability and reusability'
        ];
      }
    }
    if (!explanation) {
      explanation = 'Code refactored to improve quality, maintainability, and performance.';
    }
    
    const result = {
      originalCode: code,
      refactoredCode: refactoredCode,
      improvements: improvements,
      explanation: explanation,
    };

    this.saveToCache(cacheKey, result);
    return result;
  }

  // streaming code refactoring method with aggressive parsing
  async refactorCodeStream(code: string, language: string, instructions?: string): Promise<AsyncIterable<string>> {
    let prompt = `Refactor this ${language} code to improve quality, performance, and maintainability: ${code}`;
    if (instructions) {
      prompt += ` Specific requirements: ${instructions}`;
    }
    prompt += `

CRITICAL: Return ONLY clean refactored code without explanations, introductory text, backticks, or markdown formatting.`;

    const originalStream = await this.streamOpenAI(prompt, 'fix');
    
    // Return a new async generator that cleans the output
    return (async function* () {
      let fullResponse = '';
      
      // Collect all step first
      for await (const chunk of originalStream) {
        fullResponse += chunk;
      }
      
      // Aggressively clean the response
      let cleanedCode = fullResponse
        .replace(/^Here's.*?:\s*/i, '') // Remove introduction from the editor
        .replace(/^.*?refactored.*?:\s*/i, '') // Remove refactored intro
        .replace(/```[\w]*\s*/g, '') // Remove code blocks
        .replace(/```\s*/g, '') // Remove backticks
        .split(/### Improvements/)[0] // Only take code
        .trim();
      
      // Return cleaned code
      yield cleanedCode;
    })();
  }

  // Debug code and identify issues with solutions
  async debugCode(code: string, language: string, error?: string, context?: string): Promise<DebuggingResult> {
    const cacheKey = this.getCacheKey(`debug-${language}-${code}-${error || ''}-${context || ''}`);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    let prompt = `Please help me debug and analyze this ${language} code. Provide a comprehensive debugging analysis that covers the issue, solution, and explanation.

CODE TO ANALYZE:
${code}`;

    if (error) {
      prompt += `\n\nERROR MESSAGE:
${error}`;
    }
    if (context) {
      prompt += `\n\nADDITIONAL CONTEXT:
${context}`;
    }

    prompt += `\n\nAnalyze this code and follow this exact format:

BUGS FOUND:
- [List each bug you find with specific line numbers, e.g., "Line 5: Loop condition error causing IndexOutOfBounds"]
- [For each bug, specify the exact line number where it occurs]
- [If no bugs exist, write "No bugs found"]

IMPORTANT RULES:
1. ALWAYS include line numbers in bug descriptions (e.g., "Line 7: Variable not initialized")
2. Count lines starting from 1 for the first line of code provided
3. If NO bugs found - DO NOT provide any code, just stop after "BUGS FOUND" section
4. If bugs ARE found - provide FIXED CODE section with properly formatted code (vertical formatting with proper indentation and line breaks)
5. In fixed code, use natural human comments like "let me check this", "grab the value", "this handles the case when"
6. Format code properly with correct indentation and spacing, NOT horizontally squashed together

Follow this format exactly.`;

    const response = await this.callOpenAI(prompt, 'debug');
    const formattedResponse = this.formatDebugResponse(response);
    
    const result = {
      issues: [
        {
          type: 'error' as const,
          description: 'Code analysis completed',
          solution: formattedResponse,
        },
      ],
      explanation: formattedResponse,
    };

    this.saveToCache(cacheKey, result);
    return result;
  }

  // streaming debug analysis method
  async debugCodeStream(code: string, language: string, error?: string, context?: string): Promise<AsyncIterable<string>> {
    let prompt = `Perform systematic debugging analysis of this ${language} code. Identify issues and provide concrete solutions: ${code}`;
    if (error) {
      prompt += ` Error encountered: ${error}`;
    }
    if (context) {
      prompt += ` Additional context: ${context}`;
    }
    return this.streamOpenAI(prompt, 'debug');
  }

  // Optimize code for better performance and efficiency
  async optimizeCode(code: string, language: string): Promise<OptimizationResult> {
    const cacheKey = this.getCacheKey(`optimize-${language}-${code}`);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    const prompt = `Analyze and optimize this ${language} code with deep algorithmic analysis:

${code}

ANALYSIS REQUIREMENTS:
1. Identify the current algorithm pattern and time/space complexity
2. Recognize if this is a known problem with mathematical solutions (e.g., arithmetic series, fibonacci, factorials)
3. Check for common optimization patterns:
   - Loops that can be replaced with mathematical formulas
   - Nested loops that can use hash maps or sorting
   - Recursive functions that can be memoized or converted to iterative
   - Redundant calculations that can be cached
4. Consider both time and space complexity improvements
5. Ensure the optimization maintains correctness

OPTIMIZATION PRIORITIES:
- Algorithmic complexity reduction (O(n²) → O(n log n), O(n) → O(1), etc.)
- Mathematical formula substitution where applicable
- Data structure optimization
- Memory usage reduction
- Code readability and maintainability

Return your response in this exact format:
CURRENT_COMPLEXITY:
Time: [current time complexity]
Space: [current space complexity]
Algorithm: [describe current approach]

OPTIMIZED_CODE:
[optimized code here]

NEW_COMPLEXITY:
Time: [new time complexity]
Space: [new space complexity]
Algorithm: [describe optimized approach]

IMPROVEMENTS:
- [specific improvement 1 with complexity details]
- [specific improvement 2 with complexity details]
- [specific improvement 3 with complexity details]

PERFORMANCE_GAIN:
[detailed explanation of performance improvements with Big O analysis]

EXPLANATION:
[comprehensive explanation of why these optimizations work and when to apply them]`;

    const response = await this.callOpenAI(prompt, 'optimize');
    
    // Parse response into sections with enhanced format
    let optimizedCode = '';
    let improvements: string[] = [];
    let explanation = '';
    let performanceGain = '';
    let currentComplexity = '';
    let newComplexity = '';
    
    const sections = response.split(/(?=CURRENT_COMPLEXITY|OPTIMIZED_CODE|NEW_COMPLEXITY|IMPROVEMENTS|PERFORMANCE_GAIN|EXPLANATION)/i);
    
    for (const section of sections) {
      const trimmedSection = section.trim();
      
      if (trimmedSection.match(/^CURRENT_COMPLEXITY/i)) {
        currentComplexity = trimmedSection
          .replace(/^CURRENT_COMPLEXITY[:\s]*/i, '')
          .trim();
      }
      else if (trimmedSection.match(/^OPTIMIZED_CODE/i)) {
        optimizedCode = trimmedSection
          .replace(/^OPTIMIZED_CODE[:\s]*/i, '')
          .replace(/```[\w]*\n?/g, '')
          .replace(/```\s*/g, '')
          .trim();
      }
      else if (trimmedSection.match(/^NEW_COMPLEXITY/i)) {
        newComplexity = trimmedSection
          .replace(/^NEW_COMPLEXITY[:\s]*/i, '')
          .trim();
      }
      else if (trimmedSection.match(/^IMPROVEMENTS/i)) {
        const improvementsText = trimmedSection
          .replace(/^IMPROVEMENTS[:\s]*/i, '')
          .trim();
        
        improvements = improvementsText
          .split(/\n/)
          .filter(line => line.trim())
          .map(line => line
            .replace(/^(\d+\.\s*|-\s*|\*\s*|•\s*)/, '')
            .replace(/\*\*(.*?)\*\*/g, '$1')
            .replace(/\*(.*?)\*/g, '$1')
            .trim()
          )
          .filter(line => line.length > 0 && !line.match(/^(PERFORMANCE_GAIN|EXPLANATION|NEW_COMPLEXITY|OPTIMIZED_CODE)/i));
      }
      else if (trimmedSection.match(/^PERFORMANCE_GAIN/i)) {
        performanceGain = trimmedSection
          .replace(/^PERFORMANCE_GAIN[:\s]*/i, '')
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/\*(.*?)\*/g, '$1')
          .trim();
      }
      else if (trimmedSection.match(/^EXPLANATION/i)) {
        explanation = trimmedSection
          .replace(/^EXPLANATION[:\s]*/i, '')
          .replace(/\*\*(.*?)\*\*/g, '$1')
          .replace(/\*(.*?)\*/g, '$1')
          .trim();
      }
    }
    
    // Validate optimization quality
    const isValidOptimization = this.validateOptimization(code, optimizedCode, improvements);
    
    // Fallback if parsing fails or optimization is invalid
    if (!optimizedCode || !isValidOptimization) {
      console.log('Optimization parsing failed or invalid optimization detected, using fallback');
      optimizedCode = this.cleanResponse(response);
      improvements = ['Code structure improved', 'Performance considerations applied'];
      performanceGain = 'Code has been analyzed and optimized based on algorithmic patterns.';
      explanation = 'Code has been optimized with focus on algorithmic efficiency and best practices.';
    }
    
    // Enhance improvements with complexity information
    if (currentComplexity && newComplexity) {
      improvements.unshift(`Complexity improved: ${currentComplexity.replace(/\n/g, ' ')} → ${newComplexity.replace(/\n/g, ' ')}`);
    }
    
    const result = {
      originalCode: code,
      optimizedCode: optimizedCode,
      improvements: improvements,
      performanceGain: performanceGain || 'Code has been optimized for better performance and efficiency',
      explanation: explanation || 'Code has been optimized to improve performance, reduce complexity, and enhance readability.',
    };

    this.saveToCache(cacheKey, result);
    return result;
  }

  // streaming code optimization method
  async optimizeCodeStream(code: string, language: string): Promise<AsyncIterable<string>> {
    const prompt = `Make this ${language} code faster and more efficient. Show practical optimizations: ${code}`;
    return this.streamOpenAI(prompt, 'optimize');
  }

  // Answer programming questions with comprehensive responses
  async answerQuestion(question: string): Promise<string> {
    const cacheKey = this.getCacheKey(question);
    const cached = this.getFromCache(cacheKey);
    if (cached) return cached;

    console.log(`Processing question: "${question.substring(0, 50)}..."`);
    
    // Handle simple greetings quickly
    const questionWords = question.toLowerCase().trim().split(/\s+/);
    if (questionWords.length <= 3 && questionWords.some(word => 
      ['hello', 'hi', 'help', 'test', 'thanks', 'ok'].includes(word))) {
      const simpleResponse = `I'm here to help with programming questions. What would you like to know?`;
      this.saveToCache(cacheKey, simpleResponse);
      return simpleResponse;
    }
    
    // Build efficient prompt for better responses
    const enhancedPrompt = this.buildEnhancedSearchPrompt(question);
    
    const response = await this.callOpenAI(enhancedPrompt, 'general');
    const cleanResponse = this.cleanResponse(response);
    
    this.saveToCache(cacheKey, cleanResponse);
    return cleanResponse;
  }

  // Create detailed prompt based on question type
  private buildEnhancedSearchPrompt(question: string): string {
    const questionLower = question.toLowerCase();
    
    // Check for code related keywords
    const isCodeQuery = questionLower.includes('code') || 
                       questionLower.includes('function') || 
                       questionLower.includes('implement') || 
                       questionLower.includes('write') ||
                       questionLower.includes('create') ||
                       questionLower.includes('build') ||
                       questionLower.includes('algorithm') ||
                       questionLower.includes('program') ||
                       /\b(javascript|python|java|react|node|html|css|sql|php|c\+\+|c#|swift|kotlin|go|rust)\b/i.test(question);
    
    // Check for tutorial requests
    const isHowToQuery = questionLower.includes('how to') || 
                        questionLower.includes('how do') || 
                        questionLower.includes('how can') ||
                        questionLower.startsWith('how ');
    
    // Check for explanatory questions
    const isConceptQuery = questionLower.includes('what is') || 
                          questionLower.includes('explain') || 
                          questionLower.includes('difference between') ||
                          questionLower.includes('compare');
    
    // Customize prompt based on question type
    let enhancedPrompt = `Programming Question: ${question}\n\n`;
    
    if (isCodeQuery && isHowToQuery) {
      enhancedPrompt += `This is a code implementation question. Please provide:

1. OVERVIEW: Brief explanation of what we're building and why
2. STEP-BY-STEP IMPLEMENTATION: Complete, working code with detailed comments
   - CRITICAL: Use correct syntax for the target language
   - Include proper comment syntax (# for Python, // for JavaScript, etc.)
   - Verify all operators and syntax are correct
   - Test the logic mentally before providing
3. EXPLANATION: How the code works, line by line for complex parts
4. BEST PRACTICES: Important coding principles applied
5. VARIATIONS: Alternative approaches or improvements
6. USAGE EXAMPLES: How to use the code in real scenarios
7. COMMON PITFALLS: What to watch out for and how to avoid issues

ACCURACY REQUIREMENTS:
- All code must be syntactically correct and runnable
- Use proper language-specific syntax throughout:
  * Python: Use ** for exponentiation (n**2), # for comments, proper indentation
  * JavaScript: Use ** or Math.pow() for exponentiation, // for comments
- Double-check mathematical operations and operators
- NEVER use incorrect syntax like n^2 or n2 for exponentiation in Python
- Include comprehensive error handling where appropriate`;

    } else if (isCodeQuery) {
      enhancedPrompt += `This is a code-related question. Please provide:

1. DIRECT ANSWER: Clear, immediate response to the question
2. CODE EXAMPLES: Working code snippets with natural comments
   - CRITICAL: Ensure all syntax is correct for the target language
   - Use proper comment syntax and formatting
   - Verify mathematical operations and language-specific operators
3. PRACTICAL CONTEXT: When and why to use this approach
4. ALTERNATIVES: Other ways to solve the same problem
5. BEST PRACTICES: Important considerations and standards
6. REAL-WORLD APPLICATION: How this applies in actual projects

ACCURACY REQUIREMENTS:
- All code must be syntactically correct and runnable
- Use correct syntax: Python ** for exponentiation (NOT ^ or missing **)
- Test logic and syntax before providing examples
- Include proper error handling where needed`;

    } else if (isHowToQuery) {
      enhancedPrompt += `This is a how-to question. Please provide:

1. OVERVIEW: What we're trying to accomplish
2. REQUIREMENTS: What you need to get started
3. STEP-BY-STEP GUIDE: Detailed implementation instructions
4. CODE/EXAMPLES: Practical examples and snippets
5. EXPLANATION: Why each step is important
6. TROUBLESHOOTING: Common issues and solutions
7. NEXT STEPS: What to do after completing this

Break down the process clearly and include practical examples.`;

    } else if (isConceptQuery) {
      enhancedPrompt += `This is a conceptual question. Please provide:

1. CLEAR DEFINITION: Simple, understandable explanation
2. HOW IT WORKS: The underlying mechanics or principles
3. PRACTICAL EXAMPLES: Real-world usage and applications
4. ADVANTAGES/DISADVANTAGES: Pros and cons of this approach
5. COMPARISONS: How it relates to similar concepts
6. USE CASES: When to use this vs alternatives
7. COMMON MISCONCEPTIONS: What people often get wrong

Make complex concepts accessible while being technically accurate.`;

    } else {
      enhancedPrompt += `Please provide a comprehensive answer that includes:

1. DIRECT RESPONSE: Clear answer to the specific question
2. CONTEXT: Background information that helps understanding
3. PRACTICAL EXAMPLES: Concrete examples and use cases
4. RELATED CONCEPTS: Connected ideas and alternatives
5. BEST PRACTICES: Important considerations and recommendations
6. ACTIONABLE ADVICE: What the user should do next

Structure your response to be thorough yet easy to follow.`;
    }

    enhancedPrompt += `\n\nRemember: Write like you're having a detailed conversation with a colleague. Be comprehensive, practical, and include specific examples. If code is involved, make it complete and well-commented with natural explanations.`;

    return enhancedPrompt;
  }

  // Stream question and answer responses with enhanced prompting
  async answerQuestionStream(question: string): Promise<AsyncIterable<string>> {
    const enhancedPrompt = this.buildEnhancedSearchPrompt(question);
    return this.streamOpenAI(enhancedPrompt, 'general');
  }
}

// Export singleton instance
export const aiService = new AIService();