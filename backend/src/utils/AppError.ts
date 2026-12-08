import type { MessageKey } from '../i18n';

/** Колдонуучуга котормо менен көрсөтүлө турган ката. */
export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: MessageKey,
  ) {
    super(code);
    this.name = 'AppError';
  }
}

export const notFound = () => new AppError(404, 'NOT_FOUND');
export const forbidden = () => new AppError(403, 'FORBIDDEN');
