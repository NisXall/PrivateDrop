import { ADDRESS, NUMBER, type Rule } from '#lib/detect/profiles/shared';

const NAME = String.raw`(?<v>\p{Lu}[\p{L}'.-]*(?: \p{Lu}[\p{L}'.-]*){0,2})`;

export const medical = {
  label: 'Medical document',
  /** Whether the first line is likely to be a person's name. */
  nameHeading: false,
  rules: [
    ADDRESS,
    ['id', String.raw`(?:Patient|Hospital|MRN|UHID|IPD|OPD)${NUMBER}`],
    ['person', String.raw`(?:Patient|Doctor|Consultant)\s*:\s*${NAME}`],
    ['person', String.raw`Dr\. ${NAME}`],
  ] as Rule[],
};
