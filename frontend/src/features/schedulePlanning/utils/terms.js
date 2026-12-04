export const SEMESTERS = ["Spring", "SummerI", "SummerII", "Fall"];
export const sIdx = (s) => SEMESTERS.indexOf(s);

export const isSameTerm = (a, b) => a.year === b.year && a.semester === b.semester;
export const isEarlier = (a, b) =>
  a.year !== b.year ? a.year < b.year : sIdx(a.semester) < sIdx(b.semester);
export const isEarlierOrSame = (a, b) => isEarlier(a, b) || isSameTerm(a, b);
export const isLater = (a, b) => !isEarlierOrSame(a, b);

export const compareTermsChrono = (a, b) => 
  a.year !== b.year ? a.year - b.year : sIdx(a.semester) - sIdx(b.semester);
export const comparePlannedTerm = (a, b) => compareTermsChrono(a.term, b.term);

export const nextTerm = (t) => {
  const i = sIdx(t.semester);
  const nextI = (i + 1) % SEMESTERS.length;
  const nextYear = nextI === 0 ? t.year + 1 : t.year;
  return { semester: SEMESTERS[nextI], year: nextYear };
};

export const academicYearKey = (term) => {
  if (term.semester === "Fall") return `${term.year}-${term.year + 1}`;
  return `${term.year - 1}-${term.year}`;
};
export const sectionStartYear = (ayKey) => {
  const m = /^(\d{4})-/.exec(ayKey);
  return m ? Number(m[1]) : 0;
};
