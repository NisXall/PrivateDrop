/** Regular expression pieces shared by several detectors. */
export const CAP = String.raw`\p{Lu}[\p{L}'.-]*`;
const MONTH = String.raw`(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)`;
/** "National Institute of Technology, Sometown" or "Example College". */
export const INSTITUTION = String.raw`(?:${CAP} ){1,4}(?:University|College|School|Institute|Campus)(?: of(?: (?:and )?${CAP}){1,3})?(?:, (?!${MONTH})${CAP})?|(?:University|Institute) of(?: ${CAP}){1,3}`;
/** "City, State, Country". The city is the group named "city". */
export const LOCATION = String.raw`(?<city>${CAP}), ${CAP}(?: ${CAP})?, (?:India|Nepal|Bangladesh|Bhutan|Sri Lanka)`;

const TITLE = String.raw`(?:Intern|Engineer|Developer|Analyst|Manager|Designer|Consultant)\b`;
/** A company written beside a job title. The group named "v" is the company. */
export const EMPLOYERS = [
  // "Acme | Technology Intern" at the start of a line.
  String.raw`^(?<v>(?:(?!${TITLE})${CAP})(?: (?!${TITLE})${CAP}){0,2}) *[|–—-] *(?:${CAP} ){0,2}${TITLE}`,
  // "Software Engineer at Acme Labs"
  String.raw`${TITLE} at (?<v>(?:(?!${TITLE})${CAP})(?: (?!${TITLE})${CAP}){0,2})`,
];
