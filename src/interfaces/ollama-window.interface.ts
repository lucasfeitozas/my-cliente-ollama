export interface OllamaWindow {
  ollamaAPI: {
    sendMessage: (
      model: string,
      message: string,
    ) => Promise<{ response: string }>;
  };
}
