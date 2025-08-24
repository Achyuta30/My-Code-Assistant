import OpenAI from 'openai';
import { config } from '../config';
import https from 'https';

// Concurrent API request processor for performance
class ParallelApiService {
  private openai: OpenAI;
  
  // Request queue for batch processing
  private requestQueue: Array<{ 
    prompt: string; 
    resolve: Function; 
    reject: Function; 
    startTime: number 
  }> = [];
  
  private isProcessing = false;
  private batchSize = 5;
  private maxWaitTime = 50;

  constructor() {
    console.log('Setting up parallel API service for faster requests');
    
    // Configure HTTP for connection reuse and performance
    const httpAgent = new https.Agent({
      keepAlive: true,
      keepAliveMsecs: 30000,
      maxSockets: 50,
      maxFreeSockets: 10,
      timeout: 15000,
    });

    // Initialize OpenAI client with performance optimizations
    this.openai = new OpenAI({
      apiKey: config.openaiApiKey,
      timeout: 20000,
      maxRetries: 0,
      baseURL: 'https://api.openai.com/v1',
      httpAgent, 
    });
    
    console.log('Parallel API service ready');
  }

  // Queue request for batch processing
  async getResponse(prompt: string): Promise<string> {
    console.log('Add new request to processing queue');
    
    return new Promise((resolve, reject) => {
      // Build request metadata
      const request = {
        prompt,
        resolve,
        reject,
        startTime: Date.now()
      };

      // Enqueue request
      this.requestQueue.push(request);
      console.log(`Queue now has ${this.requestQueue.length} requests`);
      
      // Start batch processing if needed
      if (!this.isProcessing) {
        console.log('Starting batch processing');
        this.processBatch();
      }
    });
  }

  // Execute concurrent batch processing
  private async processBatch() {
    // Prevent duplicate processing
    if (this.isProcessing || this.requestQueue.length === 0) return;
    
    console.log('Starting to process batch of requests');
    this.isProcessing = true;
    
    // Brief delay to accumulate requests
    console.log(`Waiting ${this.maxWaitTime}ms to collect more requests`);
    await new Promise(resolve => setTimeout(resolve, this.maxWaitTime));
    
    // Extract batch from queue
    const currentBatch = this.requestQueue.splice(0, this.batchSize);
    
    // Handle empty batch
    if (currentBatch.length === 0) {
      console.log('No requests to process');
      this.isProcessing = false;
      return;
    }

    console.log(`Processing batch of ${currentBatch.length} requests in parallel`);
    
    // Execute parallel API calls
    const parallelRequests = currentBatch.map(async (request, index) => {
      try {
        console.log(`Processing request ${index + 1}: "${request.prompt.substring(0, 50)}..."`);
        
        // Set up API parameters
        const optimizedConfig = {
          model: 'gpt-4o-mini' as const,
          messages: [{ role: 'user' as const, content: request.prompt }],
          temperature: 0.7, 
          stream: false as const,
        };

        const startTime = Date.now();
        const response = await this.openai.chat.completions.create(optimizedConfig);
        const responseTime = Date.now() - startTime;
        
        // Process response content
        const content = response.choices[0]?.message?.content || 'Sorry, I could not generate a response';
        console.log(`Request ${index + 1} completed successfully in ${responseTime}ms`);
        
        // Return successful result
        request.resolve(content);
      } catch (error) {
        console.error(`Request ${index + 1} failed:`, error);
        
        // Attempt fallback strategy
        try {
          console.log(`Trying fallback approach for request ${index + 1}`);
          
          const fallbackConfig = {
            model: 'gpt-4o-mini' as const,
            messages: [{ role: 'user' as const, content: request.prompt }],
            temperature: 0.7,
            stream: false as const,
          };
          
          // Retry with fallback configuration
          const fallbackResponse = await this.openai.chat.completions.create(fallbackConfig);
          const fallbackContent = fallbackResponse.choices[0]?.message?.content || 'Generated response via fallback';
          console.log(`Request ${index + 1} succeeded via fallback approach`);
          request.resolve(fallbackContent);
        } catch (fallbackError) {
          console.error(`Both main request and fallback failed for request ${index + 1}:`, fallbackError);
          request.reject(new Error('Sorry, the API request failed. Please try again later.'));
        }
      }
    });

    try {
      // Await all parallel requests
      console.log('Waiting for all requests in batch to complete');
      await Promise.all(parallelRequests);
      console.log('All requests in batch completed successfully');
    } catch (error) {
      console.error('Something went wrong during batch processing:', error);
    }

    this.isProcessing = false;
    
    // Process remaining queued requests
    if (this.requestQueue.length > 0) {
      console.log(`Still have ${this.requestQueue.length} requests waiting - starting next batch`);
      setTimeout(() => this.processBatch(), 10);
    } else {
      console.log('All requests processed, queue is empty');
    }
  }

  // Generate streaming response with incremental content delivery
  async getStreamingResponse(prompt: string): Promise<AsyncIterable<string>> {
    console.log(`Starting streaming response for: "${prompt.substring(0, 50)}..."`);
    const startTime = Date.now();
    
    try {
      // Initialize streaming API call
      const stream = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini' as const,
        messages: [{ role: 'user' as const, content: prompt }],
        temperature: 0.7, 
        stream: true as const,
      });

      // Create async generator for response steps
      return (async function* () {
        let firstChunk = true;
        let hasContent = false;
        
        try {
          // Handle streaming response steps
          for await (const chunk of stream) {
            // Track first step timing
            if (firstChunk) {
              console.log(`First chunk received in ${Date.now() - startTime}ms`);
              firstChunk = false;
            }
            
            // Extract piece content
            const content = chunk.choices[0]?.delta?.content || '';
            if (content) {
              hasContent = true;
              yield content;
            }
          }
          
          // Handle empty response
          if (!hasContent) {
            console.log('No content was generated in stream');
            yield 'Sorry, no content was generated. Please try again with a different question.';
          }
        } catch (streamError) {
          console.error('Error while processing stream:', streamError);
          yield 'Sorry, the stream was interrupted. Please try again.';
        }
      })();
    } catch (error) {
      console.error('Streaming request failed:', error);
      
      // Fallback to non-streaming response
      try {
        console.log('Streaming failed, trying non-streaming fallback');
        const fallbackResponse = await this.openai.chat.completions.create({
          model: 'gpt-4o-mini' as const,
          messages: [{ role: 'user' as const, content: prompt }],
          temperature: 0.7,
          stream: false as const,
        });
        
        const content = fallbackResponse.choices[0]?.message?.content || 'Generated response via fallback';
        console.log('Fallback response generated successfully');
        
        // Yield fallback response
        return (async function* () {
          yield content;
        })();
      } catch (fallbackError) {
        console.error('Both streaming and fallback failed:', fallbackError);
        
        // Return error response
        return (async function* () {
          yield 'Sorry, the service is temporarily unavailable. Please try again in a moment.';
        })();
      }
    }
  }
}

// Singleton service instance
export const parallelApiService = new ParallelApiService();