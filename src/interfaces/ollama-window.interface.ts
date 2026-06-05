export interface ChatMessage {
  id: string;
  conversationId: string;
  sender: "user" | "ai";
  content: string;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ConversationWithMessages extends ConversationSummary {
  messages: ChatMessage[];
}

export interface OllamaWindow {
  ollamaAPI: {
    sendMessage: (
      model: string,
      message: string,
    ) => Promise<{ response: string }>;
    listConversations: () => Promise<ConversationSummary[]>;
    createConversation: () => Promise<ConversationSummary>;
    getConversation: (
      conversationId: string,
    ) => Promise<ConversationWithMessages | null>;
    addMessage: (
      conversationId: string,
      sender: ChatMessage["sender"],
      content: string,
    ) => Promise<ChatMessage>;
    deleteConversation: (conversationId: string) => Promise<void>;
  };
}
