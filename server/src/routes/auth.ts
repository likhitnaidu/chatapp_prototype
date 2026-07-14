import { Router } from "express";
import { AuthController } from "../controllers/AuthController.js";

export const authRouter = Router();

// POST /api/auth/login
// Body: { username: string }
// Creates the user if they don't exist (v1 has no separate /register —
// see AuthService.login for the reasoning).
authRouter.post("/login", AuthController.login);
