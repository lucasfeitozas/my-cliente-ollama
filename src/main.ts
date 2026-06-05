import { app, BrowserWindow, ipcMain } from "electron";
import { createRequire } from "node:module";
import path from "node:path";
import started from "electron-squirrel-startup";

if (started) {
  app.quit();
}

type ChatMessage = {
  id: string;
  conversationId: string;
  sender: "user" | "ai";
  content: string;
  createdAt: string;
};

type ConversationSummary = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

type ConversationWithMessages = ConversationSummary & {
  messages: ChatMessage[];
};

type OllamaSettings = {
  baseUrl: string;
  model: string;
  theme: "dark" | "light";
};

type SQLiteDatabase = {
  exec: (sql: string) => void;
  prepare: (sql: string) => {
    run: (...params: unknown[]) => unknown;
    get: (...params: unknown[]) => unknown;
    all: (...params: unknown[]) => unknown[];
  };
  close: () => void;
};

const nodeRequire = createRequire(__filename);
const defaultSettings: OllamaSettings = {
  baseUrl: "http://localhost:11434",
  model: "gemma3:4b",
  theme: "dark",
};
let database: SQLiteDatabase | null = null;

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getDatabase(): SQLiteDatabase {
  if (database) {
    return database;
  }

  const { DatabaseSync } = nodeRequire("node:sqlite") as {
    DatabaseSync: new (path: string) => SQLiteDatabase;
  };
  const dbPath = path.join(app.getPath("userData"), "conversations.sqlite");
  database = new DatabaseSync(dbPath);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      sender TEXT NOT NULL CHECK (sender IN ('user', 'ai')),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conversation_created
      ON messages(conversation_id, created_at);
    CREATE INDEX IF NOT EXISTS idx_conversations_updated
      ON conversations(updated_at DESC);

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  return database;
}

function mapConversation(row: unknown): ConversationSummary {
  const conversation = row as {
    id: string;
    title: string;
    created_at: string;
    updated_at: string;
  };

  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.created_at,
    updatedAt: conversation.updated_at,
  };
}

function mapMessage(row: unknown): ChatMessage {
  const message = row as {
    id: string;
    conversation_id: string;
    sender: "user" | "ai";
    content: string;
    created_at: string;
  };

  return {
    id: message.id,
    conversationId: message.conversation_id,
    sender: message.sender,
    content: message.content,
    createdAt: message.created_at,
  };
}

function createConversation(title = "Nova conversa"): ConversationSummary {
  const db = getDatabase();
  const now = new Date().toISOString();
  const id = createId();

  db.prepare(
    "INSERT INTO conversations (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
  ).run(id, title, now, now);

  return { id, title, createdAt: now, updatedAt: now };
}

function getSettings(): OllamaSettings {
  const rows = getDatabase()
    .prepare(
      "SELECT key, value FROM settings WHERE key IN ('baseUrl', 'model', 'theme')",
    )
    .all() as { key: keyof OllamaSettings; value: string }[];
  const savedSettings = rows.reduce<Partial<OllamaSettings>>((acc, row) => {
    acc[row.key] = row.value;
    return acc;
  }, {});

  return {
    baseUrl: savedSettings.baseUrl || defaultSettings.baseUrl,
    model: savedSettings.model || defaultSettings.model,
    theme:
      savedSettings.theme === "light" || savedSettings.theme === "dark"
        ? savedSettings.theme
        : defaultSettings.theme,
  };
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.trim().replace(/\/+$/, "");
}

function saveSettings(settings: OllamaSettings): OllamaSettings {
  const nextSettings = {
    baseUrl: normalizeBaseUrl(settings.baseUrl || defaultSettings.baseUrl),
    model: settings.model.trim() || defaultSettings.model,
    theme: settings.theme === "light" ? "light" : "dark",
  };
  const db = getDatabase();
  const statement = db.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
  );

  statement.run("baseUrl", nextSettings.baseUrl);
  statement.run("model", nextSettings.model);
  statement.run("theme", nextSettings.theme);

  return nextSettings;
}

function setupConversationHandlers(): void {
  ipcMain.handle("conversations:list", () => {
    const rows = getDatabase()
      .prepare(
        "SELECT id, title, created_at, updated_at FROM conversations ORDER BY updated_at DESC",
      )
      .all();

    return rows.map(mapConversation);
  });

  ipcMain.handle("conversations:create", () => createConversation());

  ipcMain.handle("conversations:get", (_event, conversationId: string) => {
    const db = getDatabase();
    const row = db
      .prepare(
        "SELECT id, title, created_at, updated_at FROM conversations WHERE id = ?",
      )
      .get(conversationId);

    if (!row) {
      return null;
    }

    const messages = db
      .prepare(
        "SELECT id, conversation_id, sender, content, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC",
      )
      .all(conversationId)
      .map(mapMessage);

    const conversation: ConversationWithMessages = {
      ...mapConversation(row),
      messages,
    };

    return conversation;
  });

  ipcMain.handle(
    "conversations:add-message",
    (
      _event,
      conversationId: string,
      sender: ChatMessage["sender"],
      content: string,
    ) => {
      const db = getDatabase();
      const now = new Date().toISOString();
      const id = createId();
      const existing = db
        .prepare("SELECT id, title FROM conversations WHERE id = ?")
        .get(conversationId) as { id: string; title: string } | undefined;

      if (!existing) {
        throw new Error("Conversa nao encontrada.");
      }

      db.prepare(
        "INSERT INTO messages (id, conversation_id, sender, content, created_at) VALUES (?, ?, ?, ?, ?)",
      ).run(id, conversationId, sender, content, now);

      if (sender === "user" && existing.title === "Nova conversa") {
        const title = content.replace(/\s+/g, " ").trim().slice(0, 48);
        db.prepare(
          "UPDATE conversations SET title = ?, updated_at = ? WHERE id = ?",
        ).run(title || "Nova conversa", now, conversationId);
      } else {
        db.prepare("UPDATE conversations SET updated_at = ? WHERE id = ?").run(
          now,
          conversationId,
        );
      }

      const message: ChatMessage = {
        id,
        conversationId,
        sender,
        content,
        createdAt: now,
      };

      return message;
    },
  );

  ipcMain.handle("conversations:delete", (_event, conversationId: string) => {
    getDatabase()
      .prepare("DELETE FROM conversations WHERE id = ?")
      .run(conversationId);
  });

  ipcMain.handle("settings:get", () => getSettings());
  ipcMain.handle("settings:save", (_event, settings: OllamaSettings) =>
    saveSettings(settings),
  );
}

const createWindow = () => {
  const mainWindow = new BrowserWindow({
    width: 1000,
    height: 750,
    // --- ESTILO GEMINI/MAC ---
    titleBarStyle: "hiddenInset", // Esconde a barra, mas mantém os botões nativos do Mac
    backgroundColor: "#131314", // Evita o flash branco ao abrir o app
    show: false, // Só mostra quando estiver pronto (opcional para elegância)
    // -------------------------
    webPreferences: {
      // O Vite define automaticamente constantes como MAIN_WINDOW_VITE_PRELOAD
      preload: path.join(__dirname, "preload.js"),
    },
  });

  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Abre suavizado
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // mainWindow.webContents.openDevTools(); // Comente se não quiser o console abrindo sempre
};

app.on("ready", () => {
  getDatabase();
  setupConversationHandlers();
  createWindow();
});

app.on("before-quit", () => {
  database?.close();
  database = null;
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
