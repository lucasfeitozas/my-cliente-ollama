// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts
import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("ollamaAPI", {
  sendMessage: async (
    model: string,
    message: string,
    baseUrl: string,
  ): Promise<{ response: string }> => {
    const normalizedBaseUrl = baseUrl.trim().replace(/\/+$/, "");
    const res = await fetch(`${normalizedBaseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, prompt: message, stream: false }),
    });
    return res.json();
  },
  listConversations: () => ipcRenderer.invoke("conversations:list"),
  createConversation: () => ipcRenderer.invoke("conversations:create"),
  getConversation: (conversationId: string) =>
    ipcRenderer.invoke("conversations:get", conversationId),
  addMessage: (
    conversationId: string,
    sender: "user" | "ai",
    content: string,
  ) =>
    ipcRenderer.invoke(
      "conversations:add-message",
      conversationId,
      sender,
      content,
    ),
  deleteConversation: (conversationId: string) =>
    ipcRenderer.invoke("conversations:delete", conversationId),
  getSettings: () => ipcRenderer.invoke("settings:get"),
  saveSettings: (settings: { baseUrl: string; model: string }) =>
    ipcRenderer.invoke("settings:save", settings),
});
