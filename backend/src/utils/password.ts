import bcrypt from 'bcryptjs';

const ROUNDS = 10;
// Колдонуучу табылбаса да bcrypt иштейт — убакыт боюнча логинди табуу мүмкүн болбосун.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', ROUNDS);

export const hashPassword = (plain: string) => bcrypt.hash(plain, ROUNDS);

export const verifyPassword = (plain: string, hash: string | null | undefined) => bcrypt.compare(plain, hash ?? DUMMY_HASH);
