import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { authService } from '../services/auth.service';
import { changePasswordSchema, googleLoginSchema, loginSchema } from '../validators/auth.validator';

export const authController = {
  async login(req: Request, res: Response) {
    const { login, password } = loginSchema.parse(req.body);
    res.json(await authService.login(login, password));
  },

  async changePassword(req: Request, res: Response) {
    const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
    await authService.changePassword(currentUser(req).id, currentPassword, newPassword);
    res.status(204).end();
  },

  async google(req: Request, res: Response) {
    const { credential } = googleLoginSchema.parse(req.body);
    res.json(await authService.loginWithGoogle(credential));
  },

  async me(req: Request, res: Response) {
    res.json(await authService.me(currentUser(req).id));
  },
};
