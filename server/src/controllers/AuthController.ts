import type { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/AuthService.js";

export const AuthController = {
  login(req: Request, res: Response, next: NextFunction) {
    try {
      const { username } = req.body as { username?: string };
      if (!username) {
        return res.status(400).json({ error: "username is required." });
      }
      const user = AuthService.login(username);
      res.json({ user });
    } catch (err) {
      next(err);
    }
  },
};
