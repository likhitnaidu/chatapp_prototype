import type { Request, Response, NextFunction } from "express";
import { UserModel } from "../models/User.js";

/**
 * v1 session strategy: the client stores the userId returned at login
 * (in localStorage) and sends it back as the `x-user-id` header on
 * every request, plus as a query param when opening the socket.
 *
 * This is intentionally simple for a username-only MVP on a trusted
 * local network. The natural upgrade path (noted in Future Scalability)
 * is to replace this header with a signed JWT or an httpOnly session
 * cookie set by the server — every call site here already isolates
 * "how do we know who's asking" into one place, so swapping the
 * mechanism later won't touch controllers or services.
 */
export interface AuthedRequest extends Request {
  userId?: string;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const userId = req.header("x-user-id");
  if (!userId) {
    return res.status(401).json({ error: "Missing x-user-id header." });
  }
  const user = UserModel.findById(userId);
  if (!user) {
    return res.status(401).json({ error: "Unknown user. Please log in again." });
  }
  req.userId = userId;
  next();
}
