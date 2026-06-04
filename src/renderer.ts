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
import { marked } from "marked";
import DOMPurify from "dompurify";

// Configuração básica do marked para quebras de linha amigáveis (comum em chats de IA)
marked.setOptions({
  breaks: true,
  gfm: true,
});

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
    // aiMessageElement.innerText = response;
    appendMessage(response, "ai");
  } catch (error) {
    aiMessageElement.innerText =
      "Erro ao conectar ao Ollama local. Verifique a conexão e tente novamente.";
  }
}

function appendMessage(message: string, sender: "user" | "ai"): HTMLElement {
  const messageElement = createMessage(message, sender === "user");
  chatContainer.appendChild(messageElement);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return messageElement;
}

export function createMessage(
  content: string,
  isUser: boolean,
): HTMLDivElement {
  // 1. Cria o wrapper necessário para o posicionamento do botão
  const wrapper = document.createElement("div");
  wrapper.className = "message-container";

  // Aplica o alinhamento correto no wrapper (flex-start ou flex-end)
  wrapper.style.alignSelf = isUser ? "flex-end" : "flex-start";

  // 2. Cria o elemento da mensagem com as SUAS classes
  const messageElement = document.createElement("div");

  if (isUser) {
    messageElement.className = "message-user";
    // Usuário envia texto puro (preserva quebras de linha com white-space)
    messageElement.style.whiteSpace = "pre-wrap";
    console.log("Conteúdo do usuário:", content);
    messageElement.textContent = content;
  } else {
    messageElement.className = "message-system";
    // IA renderiza Markdown convertido em HTML seguro
    const rawHtml = marked.parse(content) as string;
    console.log("Raw HTML gerado pelo marked:", rawHtml);
    messageElement.innerHTML = DOMPurify.sanitize(rawHtml);
  }

  // 3. Cria o botão de copiar genérico
  const copyBtn = document.createElement("button");
  copyBtn.className = "copy-btn";
  copyBtn.innerText = "Copiar";

  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(content);

      copyBtn.innerText = "Copiado!";
      copyBtn.classList.add("copied");

      setTimeout(() => {
        copyBtn.innerText = "Copiar";
        copyBtn.classList.remove("copied");
      }, 2000);
    } catch (err) {
      console.error("Erro ao copiar:", err);
    }
  });

  // 4. Monta a árvore de elementos
  wrapper.appendChild(messageElement);
  wrapper.appendChild(copyBtn);

  return wrapper;
}

sendBtn.addEventListener("click", handleSend);
userInput.addEventListener("keydown", (e: KeyboardEvent) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

// tratamento textarea
const textarea = document.getElementById(
  "user-input",
) as HTMLTextAreaElement | null;

function autoResize() {
  if (!textarea) return;
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight}px`;

  if (textarea.scrollHeight > 250) {
    textarea.style.overflowY = "auto";
  } else {
    textarea.style.overflowY = "hidden";
  }
}

if (textarea) {
  textarea.addEventListener("input", autoResize);
}
