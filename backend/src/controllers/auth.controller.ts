import type { Request, Response } from 'express';
import { currentUser } from '../middleware/auth';
import { authService } from '../services/auth.service';
import { changePasswordSchema, googleLoginSchema, loginSchema, mfaVerifySchema, totpCodeSchema } from '../validators/auth.validator';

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

  async verifyMfa(req: Request, res: Response) {
    const { mfaToken, code } = mfaVerifySchema.parse(req.body);
    res.json(await authService.verifyMfa(mfaToken, code));
  },

  async setupTotp(req: Request, res: Response) {
    res.json(await authService.setupTotp(currentUser(req).id));
  },

  async enableTotp(req: Request, res: Response) {
    await authService.enableTotp(currentUser(req).id, totpCodeSchema.parse(req.body).code);
    res.status(204).end();
  },

  async disableTotp(req: Request, res: Response) {
    await authService.disableTotp(currentUser(req).id, totpCodeSchema.parse(req.body).code);
    res.status(204).end();
  },

  async me(req: Request, res: Response) {
    res.json(await authService.me(currentUser(req).id));
  },
};
