import { ADDRESS, type Rule } from '#lib/detect/profiles/shared';

export const resume = {
  label: 'Résumé',
  /** Whether the first line is likely to be a person's name. */
  nameHeading: true,
  rules: [ADDRESS] as Rule[],
};
