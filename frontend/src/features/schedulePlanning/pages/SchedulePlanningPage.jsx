import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { useState, useRef } from "react";

import Header from "../components/header";
import StudentInfo from "../components/studentInfo";
import AcademicYearList from "../components/academicYearList";
import { getStudentInfo } from "../api/getStudentInfo";
import { savePlan } from "../api/savePlan";
import { 
  isEarlier, 
  nextTerm, 
  isSameTerm, 
  isEarlierOrSame, 
  isLater 
} from "../utils/terms";

/**
 * Validate each part of the plan:
 * - workload limits must be finite numbers
 * - course workloads must be finite numbers  
 * @param {*} plan 
 * @returns {valid: boolean, errors: string[]}
 */
function validatePlan(plan) {
  const errors = [];
  const terms = plan?.plannedTerms ?? [];

  terms.forEach((pt) => {
    const { term, workloadLimit, plannedCourses = [] } = pt;

    // WorkloadLimit must be a finite number
    if (!Number.isFinite(Number(workloadLimit))) {
      errors.push(
        `Invalid workload limit in ${term.semester} ${term.year} (must be a number).`
      );
    }

    // Course workload must be a finite number
    plannedCourses.forEach((c) => {
      const wl = Number(c.workload);
      if (!Number.isFinite(wl)) {
        errors.push(
          `Invalid workload for ${c.subject} ${c.courseNum} in ${term.semester} ${term.year} (must be a number).`
        );
      }
    });
  });

  return { valid: errors.length === 0, errors };
}

export default function SchedulePlanningPage() {
  const { data: studentData, isLoading, error } = useQuery({
    queryKey: ["student-schedule-planning"],
    queryFn: getStudentInfo,
  });

  const [showPreviousSemesters, setShowPreviousSemesters] = useState(true);
  const [saveStatus, setSaveStatus] = useState(null);
  const scrollRef = useRef(null);
  const queryClient = useQueryClient();

  const handleSetGraduationTerm = (term) => {
    queryClient.setQueryData(["student-schedule-planning"], (prev) => {
      if (!prev) return prev;

      const currentTerm = prev.currentTerm;
      const plan = prev.plan ?? { plannedTerms: [] };
      const existing = plan.plannedTerms ?? [];

      const archived = new Map(Object.entries(plan._archivedTerms ?? {}));
      const termKey = (t) => `${t.year}-${t.semester}`;

      const base = [];
      for (const pt of existing) {
        if (isEarlierOrSame(pt.term, term)) {
          base.push(pt);
        } else {
          archived.set(termKey(pt.term), pt);
        }
      }

      const hasTerm = (t) =>
        base.some(
          (pt) => pt.term.year === t.year && pt.term.semester === t.semester
        );

      const toInsert = [];
      if (isLater(term, currentTerm)) {
        let walker = nextTerm(currentTerm);
        while (isEarlierOrSame(walker, term)) {
          if (!hasTerm(walker)) {
            const k = termKey(walker);
            const restored = archived.get(k);
            if (restored) {
              toInsert.push(restored);
              archived.delete(k);
            } else {
              toInsert.push({
                term: { ...walker, semesterOrder: 0 },
                workloadLimit: 18,
                plannedCourses: [],
              });
            }
          }
          if (isSameTerm(walker, term)) break;
          walker = nextTerm(walker);
        }
      }

      const plannedTerms = [...base, ...toInsert];

      return {
        ...prev,
        plan: {
          ...plan,
          plannedGraduationTerm: term,
          plannedTerms,
          _archivedTerms: Object.fromEntries(archived),
        },
      };
    });
  };

  const updatePlan = (updater) => {
    queryClient.setQueryData(["student-schedule-planning"], (prev) => {
      if (!prev) return prev;
      const nextPlan = updater(prev.plan);
      return { ...prev, plan: nextPlan };
    });
  };

  const updateWorkloadLimit = (term, newLimit) =>
    updatePlan((plan) => {
      const plannedTerms = plan.plannedTerms.map((pt) =>
        pt.term.year === term.year && pt.term.semester === term.semester
          ? { ...pt, workloadLimit: newLimit }
          : pt
      );
      return { ...plan, plannedTerms };
    });

  const updateCourseWorkload = (term, index, newWorkload) =>
    updatePlan((plan) => {
      const plannedTerms = plan.plannedTerms.map((pt) => {
        if (pt.term.year === term.year && pt.term.semester === term.semester) {
          const plannedCourses = pt.plannedCourses.map((c, i) =>
            i === index ? { ...c, workload: newWorkload } : c 
          );
          return { ...pt, plannedCourses };
        }
        return pt;
      });
      return { ...plan, plannedTerms };
    });

  const removeCourse = (term, index) =>
    updatePlan((plan) => {
      const plannedTerms = plan.plannedTerms.map((pt) => {
        if (pt.term.year === term.year && pt.term.semester === term.semester) {
          const plannedCourses = pt.plannedCourses.filter((_, i) => i !== index);
          return { ...pt, plannedCourses };
        }
        return pt;
      });
      return { ...plan, plannedTerms };
    });

  const addCourse = (term, course) =>
    updatePlan((plan) => {
      const plannedTerms = plan.plannedTerms.map((pt) => {
        if (pt.term.year === term.year && pt.term.semester === term.semester) {
          const plannedCourses = [...(pt.plannedCourses || []), course];
          return { ...pt, plannedCourses };
        }
        return pt;
      });
      return { ...plan, plannedTerms };
    });

  const saveMutation = useMutation({
    mutationFn: async (plan) => {
      const result = await savePlan(plan);
      return result;
    },
    onSuccess: (res) => {
      if (res.status === 200) {
        setSaveStatus({
          type: "success",
          text: `Success (${res.status}) — ${res.message || "Saved."}`,
        });
      } else {
        setSaveStatus({
          type: "error",
          text: `Failed (${res?.status ?? "??"}) — ${res?.message ?? "Unknown error."}`,
        });
      }
      scrollToTop();
    },
    onError: (err) => {
      setSaveStatus({
        type: "error",
        text: `Failed — ${err?.message || "Unknown error."}`,
      });
      scrollToTop();
    },
  });

  const handleSave = () => {
    const current = queryClient.getQueryData(["student-schedule-planning"]);
    const plan = current?.plan;

    const { valid, errors } = validatePlan(plan);
    if (!valid) {
      setSaveStatus({ type: "error", text: errors.join(" ") });
      scrollToTop();
      return;
    }

    setSaveStatus({ type: "info", text: "Saving..." });
    scrollToTop();
    saveMutation.mutate(plan);
  };

  // TODO
  const handleAutoPlanner = () => {};

  // TODO
  const handleValidatePlan = () => {};

  // TODO
  const handleViewDegreeRequirement = () => {};

  const scrollToTop = () => {
    const el = scrollRef.current;
    if (el && typeof el.scrollTo === "function") {
      el.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (isLoading)
    return <div className="flex w-full items-center justify-center">Loading...</div>;
  if (error)
    return <div className="flex w-full items-center justify-center">Failed to load</div>;
  if (!studentData) return null;

  const currentTerm = studentData.currentTerm;

  return (
    <div 
      className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden"
      ref={scrollRef}
    >
      <div className="flex justify-between mt-10 mb-3 border-b">
        <Header
          showPreviousSemesters={showPreviousSemesters}
          setShowPreviousSemesters={setShowPreviousSemesters}
        />
      </div>

      {saveStatus?.text && (
        <div
          className={`mb-3 rounded border px-3 py-2 text-sm ${
            saveStatus.type === "success"
              ? "border-emerald-300 bg-emerald-50 text-emerald-800"
              : saveStatus.type === "error"
              ? "border-red-300 bg-red-50 text-red-800"
              : "border-gray-300 bg-gray-50 text-gray-800"
          }`}
        >
          {saveStatus.text}
        </div>
      )}

      <div className="flex justify-between mt-5 mb-3">
        <StudentInfo
          studentInfo={studentData.info}
          currentTerm={currentTerm}
          graduationTerm={studentData.plan.plannedGraduationTerm}
          setGraduationTerm={handleSetGraduationTerm}
          handleAutoPlanner={handleAutoPlanner}
          handleValidatePlan={handleValidatePlan}
        />
      </div>

      <AcademicYearList
        plan={studentData.plan}
        currentTerm={currentTerm}
        showPreviousSemesters={showPreviousSemesters}
        isEarlierFn={isEarlier}
        onUpdateWorkloadLimit={updateWorkloadLimit}
        onUpdateCourseWorkload={updateCourseWorkload}
        onRemoveCourse={removeCourse}
        onAddCourse={addCourse}
      />

      <div className="bottom-0 left-0 right-0 mt-6 flex items-center justify-between backdrop-blur p-3 border-t border-gray-500">
        <button
          type="button"
          className={"justify-end rounded bg-gray-200 px-4 py-2 mr-10 text-[14px] text-gray-800 hover:bg-gray-300 focus:outline-none hover:cursor-pointer"}
          onClick={handleViewDegreeRequirement}
        >
          VIEW DEGREE REQUIREMENT
        </button>

        <button
          type="button"
          onClick={handleSave}
          disabled={saveMutation.isPending}
          className={`justify-end rounded bg-[#6B000d] px-4 py-2 mr-10 text-[14px] text-white hover:bg-[#a00625] focus:outline-none hover:cursor-pointer ${
            saveMutation.isPending ? "opacity-60 cursor-not-allowed" : ""
          }`}
        >
          {saveMutation.isPending ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}
