import { UserModel, type User } from "../models/User.js";

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

export class ValidationError extends Error {}

export const AuthService = {
  /**
   * v1 login: username-only, no password (product decision for this MVP).
   * We still validate the username shape to prevent garbage data and
   * basic injection-style strings from ending up as a "user".
   */
  login(rawUsername: string): User {
    const username = rawUsername.trim();
    if (!USERNAME_PATTERN.test(username)) {
      throw new ValidationError(
        "Username must be 3-20 characters: letters, numbers, underscore only."
      );
    }
    const user = UserModel.findOrCreate(username);
    UserModel.touchLastSeen(user.id);
    return user;
  },
};
