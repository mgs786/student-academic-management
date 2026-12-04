import { getCurrentTerm } from "../../services/termUtils.js";
import UserDao from "../../dao/userDao.js";
import MultiProgramRequirementsChecker from "./services/multiProgramRequirementsChecker.js";
import ShareMessages from "../../models/shareMessages.js";
import Result from "../../models/result.js";
import { logger } from "../../config/logger.js";
import { str2term } from "../../services/termUtils.js";

export default async function getStudentSchedulePlan(req, res) {
  if (!validArguments(req)) 
    return Result.failure(res, 400, ShareMessages.INVALID_ARGUMENTS);
  
  const { authUser } = req;

  // 1. Get current term
  const currentTerm = await getCurrentTerm();

  // 2. Get student info
  const studentResult = await UserDao.getStudentById(authUser._id);
  if (!studentResult.success) 
    return Result.failure(res, studentResult.code, studentResult.message);

	// 3. Get academic history of the student
	const academicHistory = await UserDao.getStudentAcademicHistory(authUser._id);
	const planWithHistory = extractAcademicHistoryCourses(academicHistory, studentResult.data.plannedSchedule);

	// 4. Annotate plan courses with requirement info
	// const annotatedPlan = await annotateCourses(
	// 	planWithHistory,
	// 	extractPrograms(studentResult.data)
	// );
  const annotatedPlan = await annotateCourses(
    planWithHistory,
    extractPrograms(studentResult.data),
    {
      majors: studentResult.data.majorSubjects,
      minors: studentResult.data.minorSubjects,
      classStanding: studentResult.data.classStanding,
    }
  );

	return Result.success(res, 
    200,
    ShareMessages.SUCCESS,
    {
      currentTerm,
      info: studentResult.data,
      plan: annotatedPlan,
  });
}

function validArguments(req) {
  const { authUser } = req;
  if (!authUser || !authUser._id || authUser.role !== "student") 
    return false;
  return true;
}

function extractPrograms(student) {
	const programs = [];
	if (student.majors && student.majors.length > 0) {
		student.majors.forEach((major) => {
			if (major.majorName) {
				programs.push({ majorName: major.majorName, isMajor: true });
			}
		});
	}
	if (student.minors && student.minors.length > 0) {
		student.minors.forEach((minor) => {
			if (minor.minorName) {
				programs.push({ majorName: minor.minorName, isMajor: false });
			}
		});
	}
	return programs;
}

function extractAcademicHistoryCourses(academicHistory, plan) {
	let pastTerms = [];
	pastTerms.push(...academicHistory.termGroups.map((termGroup) => {
		const term = str2term(termGroup.term.semester + ' ' + termGroup.term.year);
		const workloadLimit = 18;
		const plannedCourses = termGroup.classes.map((c) => {
			const course = c.course;
			return {
				subject: course.subject,
				courseNum: course.courseNum,
				credits: c.credits,
				workload: c.credits,
				units: c.credits,
			};
		});
		return {
			term,
			workloadLimit,
			plannedCourses,
			fromAcademicHistory: true,
		};
	}));
	pastTerms.push(...plan.plannedTerms);
	return {
		plannedGraduationTerm: plan.plannedGraduationTerm,
		plannedTerms: pastTerms
	};
}

// async function annotateCourses(plan, programs) {
// 	// 1. Create ProgramRequirementsChecker
// 	const checker = await MultiProgramRequirementsChecker.create(programs);

// 	// 2. Annotate each course in the plan
// 	const results = checker.annotatePlan(plan);
// 	return results;
// }
async function annotateCourses(plan, programs, studentInfo) {
  const checker = await MultiProgramRequirementsChecker.create(programs);

  const opts = {
    // these should be string arrays like ["CSE", "MAT"]
    majors: studentInfo.majors || [],
    minors: studentInfo.minors || [],
    // e.g. "U1", "U2", "U3", "U4"
    classStanding: studentInfo.classStanding,
  };

  return checker.annotatePlan(plan, opts);
}

