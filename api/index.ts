/**
 * Vercel Function: бардык /api/* сурамдары (vercel.json rewrites аркылуу)
 * ушул жерге келет жана Express тиркемесине өткөрүлөт.
 * Express /api префикси менен туташтырылган — Vercel баштапкы URL'ди сактайт.
 */
import app from '../backend/src/app';

export default app;
