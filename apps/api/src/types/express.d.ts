import type { AuthenticatedUser } from '../middlewares/auth-guard';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
