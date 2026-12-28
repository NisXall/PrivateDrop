import { ADDRESS, NUMBER, type Rule } from '#lib/detect/profiles/shared';

export const bill = {
  label: 'Bill or bank statement',
  /** Whether the first line is likely to be a person's name. */
  nameHeading: false,
  rules: [
    ADDRESS,
    ['id', String.raw`(?:Customer|Consumer|Invoice|Bill|Meter|Reference|Transaction|Policy|PAN)${NUMBER}`],
  ] as Rule[],
};
