import type { ConversationListItem, Message, User } from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getUserId(): string | null {
  return localStorage.getItem("chat:userId");
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const userId = getUserId();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (userId) headers["x-user-id"] = userId;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new ApiError(res.status, data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  login(username: string): Promise<{ user: User }> {
    return request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ username }),
    });
  },

  listConversations(): Promise<{ conversations: ConversationListItem[] }> {
    return request("/api/chat/conversations");
  },

  startConversation(username: string): Promise<{ conversationId: string; peer: User }> {
    return request("/api/chat/conversations", {
      method: "POST",
      body: JSON.stringify({ username }),
    });
  },

  getMessages(conversationId: string): Promise<{ messages: Message[] }> {
    return request(`/api/chat/conversations/${conversationId}/messages`);
  },

  search(query: string): Promise<{ results: Message[] }> {
    return request(`/api/chat/search?q=${encodeURIComponent(query)}`);
  },

  listUsers(): Promise<{ users: User[] }> {
    return request("/api/chat/users");
  },
};

export { ApiError, getUserId };
