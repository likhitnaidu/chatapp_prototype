import type { Response, NextFunction } from "express";
import type { AuthedRequest } from "../middleware/requireAuth.js";
import { ChatService } from "../services/ChatService.js";
import { UserModel } from "../models/User.js";

export const ChatController = {
  listConversations(req: AuthedRequest, res: Response, next: NextFunction) {
    try {
      const conversations = ChatService.listConversations(req.userId!);
      res.json({ conversations });
    } catch (err) {
      next(err);
    }
  },

  startConversation(req: AuthedRequest, res: Response, next: NextFunction) {
    try {
      const { username } = req.body as { username?: string };
      if (!username) {
        return res.status(400).json({ error: "username is required." });
      }
      const result = ChatService.startDirectConversation(req.userId!, username);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },

  getMessages(req: AuthedRequest, res: Response, next: NextFunction) {
    try {
      const { conversationId } = req.params;
      const messages = ChatService.getMessages(req.userId!, conversationId);
      res.json({ messages });
    } catch (err) {
      next(err);
    }
  },

  // Sending over REST is supported for completeness/non-socket clients,
  // but the primary send path in the app is the socket "sendMessage" event
  // (see sockets/chatSocket.ts) since it broadcasts in real time for free.
  postMessage(req: AuthedRequest, res: Response, next: NextFunction) {
    try {
      const { conversationId } = req.params;
      const { body } = req.body as { body?: string };
      if (!body) {
        return res.status(400).json({ error: "body is required." });
      }
      const message = ChatService.sendMessage(req.userId!, conversationId, body);
      res.status(201).json({ message });
    } catch (err) {
      next(err);
    }
  },

  search(req: AuthedRequest, res: Response, next: NextFunction) {
    try {
      const q = (req.query.q as string) || "";
      const results = ChatService.search(req.userId!, q);
      res.json({ results });
    } catch (err) {
      next(err);
    }
  },

  listUsers(req: AuthedRequest, res: Response, next: NextFunction) {
    try {
      const users = UserModel.listAll().filter((u) => u.id !== req.userId);
      res.json({ users });
    } catch (err) {
      next(err);
    }
  },
};
