export const handleStreamingRequest = async (
  endpoint: string,
  body: any,
  onChunk: (chunk: string) => void,
  fallbackFunction?: () => Promise<any>
): Promise<boolean> => {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...body, stream: true })
    });

    if (response.ok) {
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          const chunk = decoder.decode(value, { stream: true });
          onChunk(chunk);
        }
        return true;
      }
    }
  } catch (streamError) {
    console.log('Streaming failed, falling back:', streamError);
  }

  // Use backup function if streaming fails
  if (fallbackFunction) {
    try {
      await fallbackFunction();
      return true;
    } catch (fallbackError) {
      console.error('Fallback also failed:', fallbackError);
    }
  }

  return false;
};