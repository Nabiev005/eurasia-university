/**
 * Башкы беттин (лендингдин) байланыш маалыматтары.
 * Университеттин чыныгы маалыматтары менен толтуруңуз.
 * Бош калган талаа баракта көрсөтүлбөйт.
 */
interface SiteConfig {
  address: string;
  phone: string;
  email: string;
  workingHours: string;
  social: Record<'instagram' | 'facebook' | 'telegram' | 'youtube', string>;
}

export const SITE: SiteConfig = {
  /** Мисалы: 'Бишкек ш., ... көчөсү, 00' */
  address: '',
  /** Мисалы: '+996 312 00-00-00' */
  phone: '',
  /** Мисалы: 'info@eiu.kg' */
  email: '',
  /** Иш убактысы, мисалы: 'Дш–Жм, 09:00–18:00' */
  workingHours: '',
  /** Социалдык тармактар: толук шилтемелер. */
  social: {
    instagram: '',
    facebook: '',
    telegram: '',
    youtube: '',
  },
};
