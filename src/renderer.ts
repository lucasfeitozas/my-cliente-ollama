/**
 * This file will automatically be loaded by vite and run in the "renderer" context.
 * To learn more about the differences between the "main" and the "renderer" context in
 * Electron, visit:
 *
 * https://electronjs.org/docs/tutorial/process-model
 *
 * By default, Node.js integration in this file is disabled. When enabling Node.js integration
 * in a renderer process, please be aware of potential security implications. You can read
 * more about security risks here:
 *
 * https://electronjs.org/docs/tutorial/security
 *
 * To enable Node.js integration in this file, open up `main.ts` and enable the `nodeIntegration`
 * flag:
 *
 * ```
 *  // Create the browser window.
 *  mainWindow = new BrowserWindow({
 *    width: 800,
 *    height: 600,
 *    webPreferences: {
 *      nodeIntegration: true
 *    }
 *  });
 * ```
 */

import "./index.css";
import { OllamaWindow } from "./interfaces/ollama-window.interface";

declare const window: OllamaWindow;

const chatContainer = document.getElementById("chat-container") as HTMLElement;
const userInput = document.getElementById("user-input") as HTMLTextAreaElement;
const sendBtn = document.getElementById("send-btn") as HTMLButtonElement;

async function handleSend() {
  const text = userInput.value.trim();
  if (!text) return;
  appendMessage(text, "user");
  userInput.value = "";

  const aiMessageElement = appendMessage("Pensando...", "ai");
  try {
    const { response } = await window.ollamaAPI.sendMessage("gemma3:4b", text);
    aiMessageElement.innerText = response;
    appendMessage(response, "ai");
  } catch (error) {
    aiMessageElement.innerText =
      "Erro ao conectar ao Ollama local. Verifique a conexão e tente novamente.";
  }
}

function appendMessage(message: string, sender: "user" | "ai"): HTMLElement {
  const messageElement = document.createElement("div");
  if (sender === "user") {
    messageElement.className =
      "self-end bg-[#282a2d] px-5 py-3 rounded-[20px] max-w-[80%] text-white";
  } else {
    messageElement.className =
      "self-start text-[#e3e3e3] max-w-[80%] leading-relaxed whitespace-pre-wrap";
  }
  messageElement.innerText = message;
  chatContainer.appendChild(messageElement);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return messageElement;
}

sendBtn.addEventListener("click", handleSend);
userInput.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});
