import { memo, useMemo, useCallback } from "react";
import TermCard from "./termCard";
import {
  academicYearKey,
  sectionStartYear,
  comparePlannedTerm,
  isEarlier,
} from "../utils/terms";

const AcademicYearSection = memo(function AcademicYearSection({
  academicYearKey: ayKey,
  terms,
  currentTerm,
  isEarlierFn,
  onAddCourse,
  onRemoveCourse,
  onUpdateCourseWorkload,
  onUpdateWorkloadLimit,
}) {
  const mkAdd = useCallback(
    (t) => (course) => onAddCourse && onAddCourse(t, course),
    [onAddCourse]
  );
  const mkRemove = useCallback(
    (t) => (idx) => onRemoveCourse && onRemoveCourse(t, idx),
    [onRemoveCourse]
  );
  const mkChangeCourseWl = useCallback(
    (t) => (idx, wl) =>
      onUpdateCourseWorkload && onUpdateCourseWorkload(t, idx, wl),
    [onUpdateCourseWorkload]
  );
  const mkChangeLimit = useCallback(
    (t) => (wl) => onUpdateWorkloadLimit && onUpdateWorkloadLimit(t, wl),
    [onUpdateWorkloadLimit]
  );

  return (
    <section>
      <h2 className="mt-5 mb-3 flex justify-between border-b text-[14px]">
        {ayKey} Year
      </h2>
      <div className="grid grid-cols-3 gap-4">
        {terms.map((pt) => (
          <TermCard
            key={`${pt.term.semester}-${pt.term.year}`}
            plannedTerm={pt}
            readOnly={isEarlierFn(pt.term, currentTerm)}
            onAddCourse={mkAdd(pt.term)}
            onRemoveCourse={mkRemove(pt.term)}
            onChangeCourseWorkload={mkChangeCourseWl(pt.term)}
            onChangeWorkloadLimit={mkChangeLimit(pt.term)}
          />
        ))}
      </div>
    </section>
  );
});

export default function AcademicYearList({
  plan,
  currentTerm,
  showPreviousSemesters = true,
  isEarlierFn = isEarlier,
  onAddCourse,
  onRemoveCourse,
  onUpdateCourseWorkload,
  onUpdateWorkloadLimit,
}) {
  const { plannedTerms = [] } = plan || {};

  const sections = useMemo(() => {
    const visibleTerms = plannedTerms.filter((pt) =>
      showPreviousSemesters ? true : !isEarlierFn(pt.term, currentTerm)
    );

    const byYear = new Map();
    for (const t of visibleTerms) {
      const key = academicYearKey(t.term);
      if (!byYear.has(key)) byYear.set(key, []);
      byYear.get(key).push(t);
    }

    return Array.from(byYear.entries())
      .map(([key, terms]) => ({
        key,
        terms: [...terms].sort(comparePlannedTerm),
      }))
      .sort((a, b) => sectionStartYear(a.key) - sectionStartYear(b.key));
  }, [plannedTerms, showPreviousSemesters, isEarlierFn, currentTerm]);

  if (!sections.length) return null;

  return (
    <div className="flex flex-col gap-6">
      {sections.map(({ key, terms }) => (
        <AcademicYearSection
          key={key}
          academicYearKey={key}
          terms={terms}
          currentTerm={currentTerm}
          isEarlierFn={isEarlierFn}
          onAddCourse={onAddCourse}
          onRemoveCourse={onRemoveCourse}
          onUpdateCourseWorkload={onUpdateCourseWorkload}
          onUpdateWorkloadLimit={onUpdateWorkloadLimit}
        />
      ))}
    </div>
  );
}
