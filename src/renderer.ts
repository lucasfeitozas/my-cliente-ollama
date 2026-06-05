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
import {
  ChatMessage,
  ConversationSummary,
  OllamaSettings,
  OllamaWindow,
} from "./interfaces/ollama-window.interface";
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
const newChatBtn = document.getElementById("new-chat-btn") as HTMLButtonElement;
const sidebarToggleBtn = document.getElementById(
  "sidebar-toggle-btn",
) as HTMLButtonElement;
const conversationList = document.getElementById(
  "conversation-list",
) as HTMLElement;
const settingsBtn = document.getElementById("settings-btn") as HTMLButtonElement;
const settingsModal = document.getElementById(
  "settings-modal",
) as HTMLDivElement;
const settingsForm = document.getElementById(
  "settings-form",
) as HTMLFormElement;
const settingsCloseBtn = document.getElementById(
  "settings-close-btn",
) as HTMLButtonElement;
const settingsCancelBtn = document.getElementById(
  "settings-cancel-btn",
) as HTMLButtonElement;
const ollamaBaseUrlInput = document.getElementById(
  "ollama-base-url",
) as HTMLInputElement;
const ollamaModelInput = document.getElementById(
  "ollama-model",
) as HTMLInputElement;
const ollamaModelDefaults = document.getElementById(
  "ollama-model-defaults",
) as HTMLDataListElement;

let activeConversationId: string | null = null;
let conversations: ConversationSummary[] = [];
let ollamaSettings: OllamaSettings = {
  baseUrl: "http://localhost:11434",
  model: "gemma3:4b",
};
let isSending = false;
let isSidebarCollapsed = false;
const defaultModelOptions = ["gemma3:4b", "qwen2.5-coder:1.5b"];

async function handleSend() {
  const text = userInput.value.trim();
  if (!text || isSending) return;

  const conversation = await ensureActiveConversation();
  isSending = true;
  sendBtn.disabled = true;

  appendMessage(text, "user");
  userInput.value = "";
  autoResize();
  await window.ollamaAPI.addMessage(conversation.id, "user", text);
  await refreshConversationList(conversation.id);

  const aiMessageElement = appendMessage("Pensando...", "ai");
  try {
    const { response } = await window.ollamaAPI.sendMessage(
      ollamaSettings.model,
      text,
      ollamaSettings.baseUrl,
    );
    replaceMessageContent(aiMessageElement, response, false);
    await window.ollamaAPI.addMessage(conversation.id, "ai", response);
    await refreshConversationList(conversation.id);
  } catch (error) {
    const errorMessage =
      "Erro ao conectar ao Ollama local. Verifique a conexao e tente novamente.";
    replaceMessageContent(aiMessageElement, errorMessage, false);
    await window.ollamaAPI.addMessage(conversation.id, "ai", errorMessage);
  } finally {
    isSending = false;
    sendBtn.disabled = false;
    userInput.focus();
  }
}

function appendMessage(message: string, sender: "user" | "ai"): HTMLElement {
  const messageElement = createMessage(message, sender === "user");
  chatContainer.appendChild(messageElement);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return messageElement;
}

function replaceMessageContent(
  wrapper: HTMLElement,
  content: string,
  isUser: boolean,
): void {
  const messageElement = wrapper.firstElementChild as HTMLElement | null;
  const copyBtn = wrapper.querySelector(".copy-btn") as HTMLButtonElement | null;

  if (!messageElement) return;

  if (isUser) {
    messageElement.textContent = content;
  } else {
    const rawHtml = marked.parse(content) as string;
    messageElement.innerHTML = DOMPurify.sanitize(rawHtml);
  }

  if (copyBtn) {
    copyBtn.onclick = async () => {
      await copyMessage(content, copyBtn);
    };
  }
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
    messageElement.textContent = content;
  } else {
    messageElement.className = "message-system";
    // IA renderiza Markdown convertido em HTML seguro
    const rawHtml = marked.parse(content) as string;
    messageElement.innerHTML = DOMPurify.sanitize(rawHtml);
  }

  // 3. Cria o botão de copiar genérico
  const copyBtn = document.createElement("button");
  copyBtn.className = "copy-btn";
  copyBtn.innerText = "Copiar";

  copyBtn.onclick = () => copyMessage(content, copyBtn);

  // 4. Monta a árvore de elementos
  wrapper.appendChild(messageElement);
  wrapper.appendChild(copyBtn);

  return wrapper;
}

async function copyMessage(
  content: string,
  copyBtn: HTMLButtonElement,
): Promise<void> {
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
}

async function ensureActiveConversation(): Promise<ConversationSummary> {
  if (activeConversationId) {
    const existing = conversations.find(
      (conversation) => conversation.id === activeConversationId,
    );

    if (existing) {
      return existing;
    }
  }

  return createNewConversation();
}

async function createNewConversation(): Promise<ConversationSummary> {
  const conversation = await window.ollamaAPI.createConversation();
  activeConversationId = conversation.id;
  clearChat();
  await refreshConversationList(conversation.id);
  userInput.focus();
  return conversation;
}

async function refreshConversationList(activeId = activeConversationId) {
  conversations = await window.ollamaAPI.listConversations();
  conversationList.innerHTML = "";

  conversations.forEach((conversation) => {
    const item = document.createElement("div");
    item.className = "conversation-item";
    if (conversation.id === activeId) {
      item.classList.add("active");
    }

    const openButton = document.createElement("button");
    openButton.className = "conversation-open-btn";
    openButton.type = "button";
    openButton.textContent = conversation.title;
    openButton.title = conversation.title;
    openButton.addEventListener("click", () => loadConversation(conversation.id));

    const deleteButton = document.createElement("button");
    deleteButton.className = "conversation-delete-btn";
    deleteButton.type = "button";
    deleteButton.textContent = "Excluir";
    deleteButton.title = "Excluir conversa";
    deleteButton.addEventListener("click", async (event) => {
      event.stopPropagation();
      await deleteConversation(conversation.id);
    });

    item.appendChild(openButton);
    item.appendChild(deleteButton);
    conversationList.appendChild(item);
  });
}

async function loadConversation(conversationId: string): Promise<void> {
  const conversation = await window.ollamaAPI.getConversation(conversationId);
  if (!conversation) return;

  activeConversationId = conversation.id;
  clearChat();
  conversation.messages.forEach(renderStoredMessage);
  await refreshConversationList(conversation.id);
}

function renderStoredMessage(message: ChatMessage): void {
  appendMessage(message.content, message.sender);
}

async function deleteConversation(conversationId: string): Promise<void> {
  const shouldDelete = confirm("Excluir esta conversa?");
  if (!shouldDelete) return;

  await window.ollamaAPI.deleteConversation(conversationId);

  if (conversationId === activeConversationId) {
    activeConversationId = null;
    clearChat();
  }

  await refreshConversationList();

  if (!activeConversationId && conversations.length > 0) {
    await loadConversation(conversations[0].id);
  }
}

function clearChat(): void {
  chatContainer.innerHTML = "";
}

function toggleSidebar(): void {
  isSidebarCollapsed = !isSidebarCollapsed;
  document.body.classList.toggle("sidebar-collapsed", isSidebarCollapsed);
  sidebarToggleBtn.textContent = isSidebarCollapsed ? "›" : "‹";
  sidebarToggleBtn.title = isSidebarCollapsed
    ? "Expandir menu lateral"
    : "Recolher menu lateral";
  sidebarToggleBtn.setAttribute("aria-label", sidebarToggleBtn.title);
}

function openSettings(): void {
  syncModelOptions(ollamaSettings.model);
  ollamaBaseUrlInput.value = ollamaSettings.baseUrl;
  ollamaModelInput.value = ollamaSettings.model;
  settingsModal.classList.remove("hidden");
  ollamaBaseUrlInput.focus();
}

function closeSettings(): void {
  settingsModal.classList.add("hidden");
}

async function saveSettings(event: SubmitEvent): Promise<void> {
  event.preventDefault();

  ollamaSettings = await window.ollamaAPI.saveSettings({
    baseUrl: ollamaBaseUrlInput.value,
    model: ollamaModelInput.value,
  });
  closeSettings();
  userInput.focus();
}

async function bootstrapSettings(): Promise<void> {
  ollamaSettings = await window.ollamaAPI.getSettings();
  syncModelOptions(ollamaSettings.model);
}

function syncModelOptions(activeModel: string): void {
  const normalizedActiveModel = activeModel.trim();

  ollamaModelDefaults.innerHTML = "";

  const options = new Set([
    ...defaultModelOptions,
    ...(normalizedActiveModel ? [normalizedActiveModel] : []),
  ]);

  options.forEach((model) => {
    const option = document.createElement("option");
    option.value = model;
    ollamaModelDefaults.appendChild(option);
  });
}

async function bootstrapConversations(): Promise<void> {
  await refreshConversationList();

  if (conversations.length > 0) {
    await loadConversation(conversations[0].id);
  } else {
    await createNewConversation();
  }
}

sendBtn.addEventListener("click", handleSend);
newChatBtn.addEventListener("click", () => createNewConversation());
sidebarToggleBtn.addEventListener("click", toggleSidebar);
settingsBtn.addEventListener("click", openSettings);
settingsCloseBtn.addEventListener("click", closeSettings);
settingsCancelBtn.addEventListener("click", closeSettings);
settingsForm.addEventListener("submit", (event) => {
  saveSettings(event).catch((error) => {
    console.error("Erro ao salvar configurações:", error);
  });
});
settingsModal.addEventListener("click", (event) => {
  if (event.target === settingsModal) {
    closeSettings();
  }
});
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

Promise.all([bootstrapSettings(), bootstrapConversations()]).catch((error) => {
  console.error("Erro ao carregar conversas:", error);
  chatContainer.innerHTML =
    '<div class="status-badge">Nao foi possivel carregar as configuracoes locais.</div>';
});
