// See the Electron documentation for details on how to use preload scripts:
// https://www.electronjs.org/docs/latest/tutorial/process-model#preload-scripts
import { contextBridge } from "electron";

contextBridge.exposeInMainWorld("ollamaAPI", {
  sendMessage: async (
    model: string,
    message: string,
  ): Promise<{ response: string }> => {
    const res = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, prompt: message, stream: false }),
    });
    return res.json();
  },
});
