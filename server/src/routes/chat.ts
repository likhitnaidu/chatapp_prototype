import { Router } from "express";
import { ChatController } from "../controllers/ChatController.js";
import { requireAuth } from "../middleware/requireAuth.js";

export const chatRouter = Router();

chatRouter.use(requireAuth);

// GET /api/chat/conversations
// Sidebar data: every conversation this user belongs to, with peer info,
// last message preview, and unread count.
chatRouter.get("/conversations", ChatController.listConversations);

// POST /api/chat/conversations
// Body: { username: string }
// Starts (or resumes) a 1:1 conversation with the given username.
chatRouter.post("/conversations", ChatController.startConversation);

// GET /api/chat/conversations/:conversationId/messages
chatRouter.get("/conversations/:conversationId/messages", ChatController.getMessages);

// POST /api/chat/conversations/:conversationId/messages
// Body: { body: string }
chatRouter.post("/conversations/:conversationId/messages", ChatController.postMessage);

// GET /api/chat/search?q=...
chatRouter.get("/search", ChatController.search);

// GET /api/chat/users
// Lists all other users, used by the "start new conversation" UI.
chatRouter.get("/users", ChatController.listUsers);
