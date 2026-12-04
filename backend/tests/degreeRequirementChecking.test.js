import request from "supertest";
import { StatusCodes } from "http-status-codes";
import { app } from "../expressApp.js";
import { User } from "../models/userModel.js";
import Course from "../models/courseModel.js";
import { DegreeRequirements } from "../models/degreeRequirementsModel.js";
import { DegreeRequirementWaiver } from "../models/degreeRequirementWaiverModel.js";
import Program from "../models/programModel.js";
import { seedDb } from "./utils/seedDb.js";
import { createAuthToken } from "./utils/createAuthToken.js";
import { logger } from "../config/logger.js";
import { calculateCumGpa } from "../services/calculateCumGpa.js";

const endpointPathPrefix = "/api/degree-requirements/status";
const gradesAtLeastC = ["A", "A-", "B+", "B", "B-", "C+", "C"];
const gradesAtLeastD = ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D"];

describe("Degree Requirement Checking Tests (GET /api/degree-requirements/status)", () => {
  let justin;
  let amanda;
  let nicholas;
  let blake;

  beforeAll(async () => {
    // Initialize database with necessary items for degree requirement checking
    const testData = await seedDb(
      [
        { model: User, fixtureName: "students" },
        { model: Course, fixtureName: "courses" },
        { model: Program, fixtureName: "programs" },
        { model: DegreeRequirements, fixtureName: "degreeRequirements" },
        { model: DegreeRequirementWaiver, fixtureName: "degreeRequirementWaivers" },
      ],
      "degreeRequirementFixtures"
    );

    // Make authentication tokens for the students
    [justin, amanda, nicholas, blake] = testData.students.map((student) => ({
      ...student,
      authToken: createAuthToken({
        _id: student._id.toString(),
        role: "student",
      }),
    }));
  });

  afterAll(async () => {
    // Remove all test data on cleanup
    await Promise.all([
      User.deleteMany({}),
      Course.deleteMany({}),
      Program.deleteMany({}),
      DegreeRequirements.deleteMany({}),
      DegreeRequirementWaiver.deleteMany({}),
    ]);
  });

  /**
   * Goal: Ensure that passing either CSE 215 or CSE 150 with at least a C can satisfy the CSE
   * requirement "Foundations of Computer Science".
   *
   * Scenario: Justin has taken CSE 215 but not CSE 150, and Amanda has taken CSE 150 but not CSE
   * 215. They both have passed their courses with an A. SAM is evaluating the classes they have
   * taken to see if they satisfy the CSE requirement "Foundations of Computer Science", which
   * requires at least a C in either CSE 215 or CSE 150.
   *
   * Pass Criteria: For both Justin and Amanda, the status of the requirement should be "satisfied",
   * the class they have taken should appear under `satisfiedClasses`, and the class should be
   * passed with at least a C.
   *
   * Outcome: The system passed the test.
   */
  test(`Marks "Foundations of Computer Science" as satisfied when completing either CSE 215 or CSE 150 with at least a C.`, async () => {
    let csRequirements;
    let foundOfCsReq;
    let satisfiedClass;

    // Get "Foundations of Computer Science" status for Justin
    csRequirements = await getMajorDegRequirements(justin);
    foundOfCsReq = csRequirements[1];
    expect(foundOfCsReq.name).toBe("Foundations of Computer Science");

    // Verify the requirement was satisfied with CSE 215 with at least a C
    expect(foundOfCsReq.status).toEqual("satisfied");
    expect(foundOfCsReq.satisfiedClasses).toHaveLength(1);
    satisfiedClass = foundOfCsReq.satisfiedClasses[0];
    expect(
      gradesAtLeastC.includes(satisfiedClass.grade) &&
        satisfiedClass.course.subject === "CSE" &&
        satisfiedClass.course.courseNum === 215
    ).toBe(true);

    // Get "Foundations of Computer Science" status for Amanda
    csRequirements = await getMajorDegRequirements(amanda);
    foundOfCsReq = csRequirements[1];
    expect(foundOfCsReq.name).toBe("Foundations of Computer Science");

    // Verify the requirement was satisfied with CSE 150 with at least a C
    expect(foundOfCsReq.status).toEqual("satisfied");
    expect(foundOfCsReq.satisfiedClasses).toHaveLength(1);
    satisfiedClass = foundOfCsReq.satisfiedClasses[0];
    expect(
      gradesAtLeastC.includes(satisfiedClass.grade) &&
        satisfiedClass.course.subject === "CSE" &&
        satisfiedClass.course.courseNum === 150
    ).toBe(true);
  });

  /**
   * Goal: Ensure that completing the PHY 131/133 combination with at least D's in both classes
   * satisfies the CSE requirement "Science Lecture/Laboratory (At Least D)".
   *
   * Scenario: Justin has passed PHY 131 and PHY 133 with a D and a C respectively. SAM is
   * evaluating the classes he has taken to see if they satisfy the CSE requirement "Science
   * Lecture/Laboratory (At Least D)," which requires the completion of one of eight natural science
   * lecture/laboratory combinations (e.g., PHY 131/133, BIO 201/204, etc.), where both classes in
   * the combination must be passed with at least a D.
   *
   * Pass Criteria: For Justin, the status of the requirement should be "satisfied", PHY 131 and PHY
   * 133 should appear under `satisfiedClasses` in the first course set of `satisfiedCourseSets`,
   * and both classes should be passed with at least a D.
   *
   * Outcome: The system passed the test.
   */
  test(`Marks "Science Lecture/Laboratory (At Least D)" as satisfied when completing PHY 131 and PHY 133 with at least a D.`, async () => {
    // Get "Science Lecture/Laboratory (At Least D)" status
    const csRequirements = await getMajorDegRequirements(justin);
    const scienceCombinationReq = csRequirements[16];
    expect(scienceCombinationReq.name).toBe("Science Lecture/Laboratory (At Least D)");

    // Verify the requirement is satisfied
    expect(scienceCombinationReq.status).toEqual("satisfied");

    // Verify the requirement is satisfied with just the PHY 131/133 combination with at least D's
    expect(scienceCombinationReq.satisfiedCourseSets).toHaveLength(1);
    const { satisfiedClasses } = scienceCombinationReq.satisfiedCourseSets[0];
    expect(satisfiedClasses).toHaveLength(2);
    expect(
      satisfiedClasses.every((cls) => gradesAtLeastD.includes(cls.grade)) &&
        checkClassesContainCourse(satisfiedClasses, "PHY", 131) &&
        checkClassesContainCourse(satisfiedClasses, "PHY", 133)
    ).toBe(true);
  });

  /**
   * Goal: Ensure that completing a transfer course that is equivalent to CSE 220 at SBU satisfies
   * the CSE requirement "Systems Fundamentals I".
   *
   * Scenario: Justin has not taken CSE 220 at SBU but has taken a course at another institution
   * that is equivalent to CSE 220 and passed it with an A. SAM is evaluating Justin's classes and
   * transfer courses to see if they satisfy the CSE requirement "Systems Fundamentals I", which
   * requires the completion of only CSE 220 with at least a C.
   *
   * Pass Criteria: For Justin, the status of the requirement should be "satisfied", the only class
   * under `satisfiedClasses` should be of type "transferCourse", that class should pertain to CSE
   * 220, and it should be passed with at least a C.
   *
   * Outcome: The system passed the test.
   */
  test(`Marks "Systems Fundamentals I" as satisfied with a transfer course equivalent to CSE 220 with at least a C.`, async () => {
    // Get "Systems Fundamentals I" status
    const csRequirements = await getMajorDegRequirements(justin);
    const sysFundamentalsReq = csRequirements[2];
    expect(sysFundamentalsReq.name).toBe("Systems Fundamentals I");

    // Verify the requirement is satisfied
    expect(sysFundamentalsReq.status).toEqual("satisfied");

    // Verify the requirement is satisfied with the equivalent CSE 220 transfer course with at least a C
    expect(sysFundamentalsReq.satisfiedClasses).toHaveLength(1);
    const satisfiedClass = sysFundamentalsReq.satisfiedClasses[0];
    expect(
      satisfiedClass.type === "transferCourse" &&
        gradesAtLeastC.includes(satisfiedClass.grade) &&
        checkClassesContainCourse([satisfiedClass], "CSE", 220)
    ).toBe(true);
  });

  /**
   * Goal: Ensure that being in-progress of taking CSE 416 sets a pending status for the CSE
   * requirement "Software Engineering".
   *
   * Scenario: Justin is in-progress of taking CSE 416. SAM is evaluating Justin's classes to see
   * if they satisfy the CSE requirement "Software Engineering," which requires the completion of
   * only CSE 416 with at least a C.
   *
   * Pass Criteria: For Justin, the status of the requirement should be "pending", there should be
   * no classes under `satisfiedClasses`, there should be only one class under `inProgressClasses`
   * which is CSE 416 with a grade of null.
   *
   * Outcome: The system passed the test.
   */
  test(`Marks "Software Engineering" as pending when in-progress of taking CSE 416.`, async () => {
    // Get "Software Engineering" status
    const csRequirements = await getMajorDegRequirements(justin);
    const sweReq = csRequirements[8];
    expect(sweReq.name).toBe("Software Engineering");

    // Verify the requirement is pending
    expect(sweReq.status).toEqual("pending");

    // Verify the requirement is pending with CSE 416 in-progress of being taken
    expect(sweReq.satisfiedClasses).toHaveLength(0); // Only CSE 416 can satisfy this requirement
    expect(sweReq.inProgressClasses).toHaveLength(1);
    const inProgressClass = sweReq.inProgressClasses[0];
    expect(
      inProgressClass.grade === null && checkClassesContainCourse([inProgressClass], "CSE", 416)
    ).toBe(true);
  });

  /**
   * Goal: For a requirement that requires the completion of multiple classes, ensure that being
   * in-progress of taking a class that ultimately would satisfy the requirement if passed with an
   * adequate grade sets the status of the requirement to pending.
   *
   * Scenario: Justin has passed only three science classes, PHY 131, PHY 133, and CHE 152, earning
   * a total of 8 credits. He is also in-progress of taking CHE 154, which would earn him 2 credits
   * if completed with an adequate grade. SAM is evaluating Justin's classes to see if they satisfy
   * the CSE requirement "9+ Credits in All Natural Science Courses Taken," which requires at least
   * 9 credits earned in natural science courses. If Justin completes CHE 154 without issues, he
   * would finish satisfying the requirement.
   *
   * Pass Criteria: For Justin, the status of the requirement should be "pending", PHY 131, PHY 133,
   * and CHE 152 should be under `satisfiedClasses`, there should be only one class under
   * `inProgressClasses` which is CHE 154 with a grade of null.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure "9+ Credits in All Natural Science Courses Taken" is pending when only PHY 131, PHY 133, and CHE 152, have been completed while CHE 154 is in-progress.`, async () => {
    // Get "9+ Credits in All Natural Science Courses Taken" status
    const csRequirements = await getMajorDegRequirements(justin);
    const creditReq = csRequirements[17];
    expect(creditReq.name).toBe("9+ Credits in All Natural Science Courses Taken");

    // Verify the requirement is pending
    expect(creditReq.status).toEqual("pending");

    // Verify PHY 131, PHY 133, and CHE 152 already satisfy the requirement, while CHE 154 is
    // in-progress to completely satisfy the requirement
    const { satisfiedClasses, inProgressClasses } = creditReq;
    expect(satisfiedClasses).toHaveLength(3);
    expect(inProgressClasses).toHaveLength(1);
    expect(
      checkClassesContainCourse(satisfiedClasses, "PHY", 131) &&
        checkClassesContainCourse(satisfiedClasses, "PHY", 133) &&
        checkClassesContainCourse(satisfiedClasses, "CHE", 152) &&
        checkClassesContainCourse(inProgressClasses, "CHE", 154) &&
        inProgressClasses[0].grade === null
    ).toBe(true);
  });

  /**
   * Goal: Ensure that not having taken CSE 303 nor CSE 350 sets an unsatisfied status for the CSE
   * requirement "Theory of Computation".
   *
   * Scenario: Justin has never taken CSE 303 or CSE 350. SAM is evaluating Justin's classes to see
   * if they satisfy the CSE requirement "Theory of Computation," which requires the completion of
   * either CSE 303 or CSE 350 with at least a C.
   *
   * Pass Criteria: For Justin, the status of the requirement should be "unsatisfied".
   *
   * Outcome: The system passed the test.
   */
  test(`Marks "Theory of Computation" as unsatisfied when neither CSE 303 nor CSE 350 have been completed.`, async () => {
    // Get "Theory of Computation" status
    const csRequirements = await getMajorDegRequirements(justin);
    const theoryOfCompReq = csRequirements[3];
    expect(theoryOfCompReq.name).toBe("Theory of Computation");

    // Verify the requirement is unsatisfied
    expect(theoryOfCompReq.status).toEqual("unsatisfied");
  });

  /**
   * Goal: Ensure that completing CSE 320 with less than a C still makes the CSE requirement "Systems
   * Fundamentals II" unsatisfied.
   *
   * Scenario: Justin has completed CSE 320 but with a grade of C-. SAM is evaluating Justin's
   * classes to see if they satisfy the CSE requirement "Systems Fundamentals II," which requires
   * the completion of only CSE 320 with at least a C.
   *
   * Pass Criteria: For Justin, the status of the requirement should be "unsatisfied".
   *
   * Outcome: The system passed the test.
   */
  test(`Marks "Systems Fundamentals II" as unsatisfied when completing CSE 320 with a C-.`, async () => {
    // Get "Systems Fundamentals II" status
    const csRequirements = await getMajorDegRequirements(justin);
    const sysFundamentalsReq = csRequirements[6];
    expect(sysFundamentalsReq.name).toBe("Systems Fundamentals II");

    // Verify the requirement is unsatisfied
    expect(sysFundamentalsReq.status).toEqual("unsatisfied");
  });

  /**
   * Goal: Ensure that CSE 301 cannot be used to help satisfy the CSE requirement "Computer Science
   * Electives".
   *
   * Scenario: Justin has completed CSE 301 with a grade of A. SAM is evaluating Justin's
   * classes to see if they can satisfy the CSE requirement "Computer Science Electives," which
   * requires four classes in any CSE upper-division courses EXCEPT for CSE 300, 301, 312, 475,
   * 495, and 496.
   *
   * Pass Criteria: For Justin, CSE 301 should NOT be in the list of `satisfiedClasses` or
   * `inProgressClasses` for this requirement.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure CSE 301 is not in the list of classes that satisfy "Computer Science Electives".`, async () => {
    // Get "Computer Science Electives" status
    const csRequirements = await getMajorDegRequirements(justin);
    const csElectivesReq = csRequirements[9];
    expect(csElectivesReq.name).toBe("Computer Science Electives");

    // Verify CSE 301 is not one of the courses that satisfy the requirement or are in-progress of
    // satisfying the requirement
    const { satisfiedClasses, inProgressClasses } = csElectivesReq;
    expect(
      !checkClassesContainCourse(satisfiedClasses, "CSE", 301) &&
        !checkClassesContainCourse(inProgressClasses, "CSE", 301)
    ).toBe(true);
  });

  /**
   * Goal: Ensure that CSE 316 nor CSE 416 can be used to help satisfy the CSE requirement "Computer
   * Science Electives".
   *
   * Scenario: Justin has completed CSE 316 with a grade of A and is in-progress of taking CSE 416.
   * SAM is evaluating Justin's classes to see if they can satisfy the CSE requirement "Computer
   * Science Electives," which requires four classes in any CSE upper-division courses EXCEPT for
   * CSE 300, 301, 312, 475, 495, and 496. However, classes that are used to satisfy top-level
   * requirements that precede "Computer Science Electives" (e.g., "Fundamentals of Software
   * Development" and "Software Engineering") in the degree requirements list cannot be used to
   * satisfy "Computer Science Electives."
   *
   * Pass Criteria: For Justin, CSE 316 nor CSE 416 should be in the list of `satisfiedClasses` or
   * `inProgressClasses` for this requirement.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure CSE 316 nor CSE 416 is in the list of classes that satisfy "Computer Science Electives".`, async () => {
    // Get "Computer Science Electives" status
    const csRequirements = await getMajorDegRequirements(justin);
    const csElectivesReq = csRequirements[9];
    expect(csElectivesReq.name).toBe("Computer Science Electives");

    // Verify CSE 316 nor CSE 416 are not used as courses that satisfy the requirement or are
    // in-progress of satisfying the requirement
    const { satisfiedClasses, inProgressClasses } = csElectivesReq;
    expect(
      !checkClassesContainCourse(satisfiedClasses, "CSE", 316) &&
        !checkClassesContainCourse(satisfiedClasses, "CSE", 416) &&
        !checkClassesContainCourse(inProgressClasses, "CSE", 316) &&
        !checkClassesContainCourse(inProgressClasses, "CSE", 416)
    ).toBe(true);
  });

  /**
   * Goal: Ensure the CSE requirement "2.00+ GPA in All Natural Science Courses Taken" is
   * satisfied when all the natural science courses taken totally average at least a 2.00 GPA.
   *
   * Scenario: The only natural science courses completed by Amanda are BIO 201 with a "P", PHY 131
   * with a D, PHY 133 with a C, CHE 152 with a C, and CHE 154 with an A. In total, their average
   * GPA is a 2.10. SAM is evaluating Amanda's classes to see if they satisfy the CSE requirement
   * "2.00+ GPA in All Natural Science Courses Taken."
   *
   * Pass Criteria: For Amanda, the requirement should be satisfied, and all the classes under
   * `satisfiedClasses`, which are all the natural science classes Amanda has completed regardless
   * of grade, have an average GPA of at least 2.00.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure "2.00+ GPA in All Natural Science Courses Taken" is satisfied when the science courses taken in total average at least a 2.00 GPA.`, async () => {
    // Get "2.00+ GPA in All Natural Science Courses Taken" status
    const csRequirements = await getMajorDegRequirements(amanda);
    const gpaReq = csRequirements[18];
    expect(gpaReq.name).toBe("2.00+ GPA in All Natural Science Courses Taken");

    // Verify the requirement is unsatisfied
    expect(gpaReq.status).toEqual("satisfied");

    // Satisfied classes in this case are just all completed science classes, regardless of grade
    const { satisfiedClasses } = gpaReq;

    // Verify the classes have at least a 2.00 GPA
    expect(calculateCumGpa(satisfiedClasses)).toBeGreaterThanOrEqual(2);
  });

  /**
   * Goal: Ensure the CSE requirement "2.00+ GPA in All Natural Science Courses Taken" is
   * unsatisfied when all the natural science courses taken totally average less than a 2.00 GPA.
   *
   * Scenario: The only natural science courses completed by Justin are BIO 201 with a "P", PHY 131
   * with a D, PHY 133 with a C, and CHE 152 with a C. In total, their average GPA is a 1.63. SAM is
   * evaluating Justin's classes to see if they satisfy the CSE requirement "2.00+ GPA in All
   * Natural Science Courses Taken."
   *
   * Pass Criteria: For Justin, the requirement should be unsatisfied, and all the classes under
   * `satisfiedClasses`, which are all the natural science classes Justin has completed regardless
   * of grade, have an average GPA of less than 2.00.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure "2.00+ GPA in All Natural Science Courses Taken" is unsatisfied when the science courses taken in total average less than a 2.00 GPA.`, async () => {
    // Get "2.00+ GPA in All Natural Science Courses Taken" status
    const csRequirements = await getMajorDegRequirements(justin);
    const gpaReq = csRequirements[18];
    expect(gpaReq.name).toBe("2.00+ GPA in All Natural Science Courses Taken");

    // Verify the requirement is unsatisfied
    expect(gpaReq.status).toEqual("unsatisfied");

    // Satisfied classes in this case are just all completed science classes, regardless of grade
    const { satisfiedClasses } = gpaReq;

    // Verify the classes have less than a 2.00 GPA
    expect(calculateCumGpa(satisfiedClasses)).toBeLessThan(2);
  });

  /**
   * Goal: Ensure the BIO requirement "Completion of a Minor in College of Arts and Sciences (CAS)"
   * is satisfied when a student has completed a minor in CAS.
   *
   * Scenario: Nicholas has a minor in POL and has satisfied all of its requirements. SAM is
   * evaluating Nicholas' minors to see if they satisfy the mandatory minor requirement for the BIO
   * major.
   *
   * Pass Criteria: For Nicholas, the requirement should be satisfied.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure mandatory minor requirement for BIO major is satisfied when POL minor is completed.`, async () => {
    // Get "Completion of a Minor in College of Arts and Sciences (CAS)" status
    const bioRequirements = await getMajorDegRequirements(nicholas);
    const minorReq = bioRequirements[bioRequirements.length - 1];
    expect(minorReq.name).toBe("Completion of a Minor in College of Arts and Sciences (CAS)");

    // Verify the requirement is satisfied
    expect(minorReq.status).toEqual("satisfied");
  });

  /**
   * Goal: Ensure the number of credits among the specified list of course exceptions for the AMS
   * requirement "Additional Upper Division Electives" is capped at 6 credits.
   *
   * Scenario: Blake has completed AMS 475 for 3 credits and ECO 321 for 4 credits. The AMS
   * requirement "Additional Upper Division Electives" limits a particular set of courses to be
   * taken for only up to 6 credits, and both AMS 475 and ECO 321 are among that set of courses.
   * SAM is evaluating Blake's classes to see if they satisfy "Additional Upper Division Electives".
   *
   * Pass Criteria: For Blake, the number of credits for AMS 475 and ECO 321 should only total up to
   * at most 6 credits for the requirement.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure only up to six credits from AMS 475 and ECO 321 are used to fulfill the AMS requirement "Additional Upper Division Electives".`, async () => {
    // Get "Additional Upper Division Electives" requirement
    const amsRequirements = await getMajorDegRequirements(blake);
    const electiveReq = amsRequirements[7];
    expect(electiveReq.name).toBe("Additional Upper Division Electives");

    // Verify up to 6 credits are used from AMS 473 and ECO 321 together
    const { satisfiedClasses } = electiveReq;
    const ams475 = satisfiedClasses.find(
      (cls) => cls.course.subject === "AMS" && cls.course.courseNum == 475
    );
    const eco321 = satisfiedClasses.find(
      (cls) => cls.course.subject === "ECO" && cls.course.courseNum === 321
    );
    expect(ams475 && eco321).toBeTruthy();
    expect(ams475.credits + eco321.credits).toBeLessThanOrEqual(6);
  });

  /**
   * Goal: Ensure the CSE requirement "Linear Algebra" is satisfied when a student has a degree
   * requirement waiver for AMS 210.
   *
   * Scenario: Justin has never taken AMS 210 but has a degree requirement waiver for the course.
   * SAM is evaluating Justin's classes and degree requirement waivers to see if they satisfy the
   * CSE requirement "Linear Algebra".
   *
   * Pass Criteria: For Justin, the requirement should be satisfied, and there should only be one
   * class under `satisfiedClasses`, that being a class of type "degreeRequirementWaiver" associated
   * with AMS 210.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure "Linear Algebra" is satisfied when it is covered by a degree requirement waiver.`, async () => {
    // Get "Completion of a Minor in College of Arts and Sciences (CAS)" status
    const csRequirements = await getMajorDegRequirements(justin);
    const linearAlgebraReq = csRequirements[13];
    expect(linearAlgebraReq.name).toBe("Linear Algebra");

    // Verify the requirement is satisfied by a degree requirement waiver for AMS 210
    expect(linearAlgebraReq.status).toEqual("satisfied");
    expect(linearAlgebraReq.satisfiedClasses).toHaveLength(1);
    expect(linearAlgebraReq.satisfiedClasses[0].type).toEqual("degreeRequirementWaiver");
    expect(checkClassesContainCourse(linearAlgebraReq.satisfiedClasses, "AMS", 210)).toBe(true);
  });

  /**
   * Goal: Ensure that an SBC requirement is satisfied when a course associated with the SBC is
   * completed with an adequate grade.
   *
   * Scenario: Nicholas has completed PHY 131 with a letter grade of D. PHY 131 satisfies the SBC
   * called SNW. SAM is evaluating Nicholas' classes to see if any of them satisfy SNW.
   *
   * Pass Criteria: For Nicholas, the SNW requirement should be satisfied by only PHY 131.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure the SBC requirement SNW is satisfied when PHY 131 is passed with a D.`, async () => {
    // Get SNW status
    const sbcRequirements = await getSbcRequirements(nicholas);
    const snwReq = sbcRequirements.find((requirement) => requirement.sbc === "SNW");

    // Verify the requirement is satisfied
    expect(snwReq.status).toEqual("satisfied");

    // Verify only PHY 131 is being used to satisfy SNW
    const { satisfiedClasses, inProgressClasses } = snwReq;
    expect(satisfiedClasses).toHaveLength(1);
    expect(inProgressClasses).toHaveLength(0);
    expect(
      satisfiedClasses.every((cls) => gradesAtLeastD.includes(cls.grade) || cls.grade === null) &&
        checkClassesContainCourse(satisfiedClasses, "PHY", 131)
    ).toBe(true);
  });

  /**
   * Goal: Ensure that an SBC requirement is pending when a course associated with the SBC is
   * in-progress of being taken.
   *
   * Scenario: Nicholas is in-progress of taking CSE 114. CSE 114 satisfies the SBC called TECH.
   * Nicholas has not taken and is not taking any other classes that can satisfy TECH. SAM is
   * evaluating Nicholas' classes to see if any of them satisfy TECH.
   *
   * Pass Criteria: For Nicholas, the TECH requirement should be pending by only CSE 114.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure the SBC requirement TECH is pending when CSE 114 is in-progress of being taken.`, async () => {
    // Get TECH status
    const sbcRequirements = await getSbcRequirements(nicholas);
    const techReq = sbcRequirements.find((requirement) => requirement.sbc === "TECH");

    // Verify the requirement is satisfied
    expect(techReq.status).toEqual("pending");

    // Verify only CSE 114 is being used to make the TECH requirement pending
    const { satisfiedClasses, inProgressClasses } = techReq;
    expect(satisfiedClasses).toHaveLength(0);
    expect(inProgressClasses).toHaveLength(1);
    expect(
      inProgressClasses[0].grade === null &&
        checkClassesContainCourse(inProgressClasses, "CSE", 114)
    ).toBe(true);
  });

  /**
   * Goal: Ensure that the SBC requirement "Pursue Deeper Understanding" is satisfied when at least
   * three SBC+ requirements are satisfied.
   *
   * Scenario: Nicholas has completed PHI 367, POL 323, and CHE 321 with adequate grades, and they
   * satisfy the SBC+ requirements HFA+, SBS+, and STEM+ respectively. The SBC requirement "Pursue
   * Deeper Understanding" requires at least three SBC+ requirements to be satisfied. SAM is
   * evaluating Nicholas' classes to see if they satisfy "Pursue Deeper Understanding".
   *
   * Pass Criteria: For Nicholas, the requirement "Pursue Deeper Understanding" should be satisfied
   * by the satisfaction of the three SBC+ requirements, HFA+, SBS+, and STEM+, which should be
   * satisfied by PHI 367, POL 323, and CHE 321 respectively.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure the "Pursue Deeper Understanding" SBC requirement is satisfied when PHI 367, POL 323, and CHE 321 are completed.`, async () => {
    // Get the "Pursue Deeper Understanding" status
    const sbcRequirements = await getSbcRequirements(nicholas);
    const pduReq = sbcRequirements[sbcRequirements.length - 1];

    // Verify the requirement is satisfied
    expect(pduReq.status).toEqual("satisfied");

    // Verify PHI 367, POL 323, and CHE 321 are being used to fulfill the requirement together
    const { satisfiedRequirements, inProgressRequirements } = pduReq;
    expect(satisfiedRequirements).toHaveLength(3);
    expect(inProgressRequirements).toHaveLength(0);

    expect(
      satisfiedRequirements.some(
        (satisfiedRequirement) =>
          satisfiedRequirement.sbc === "HFA+" &&
          checkClassesContainCourse(satisfiedRequirement.satisfiedClasses, "PHI", 367)
      ) &&
        satisfiedRequirements.some(
          (satisfiedRequirement) =>
            satisfiedRequirement.sbc === "SBS+" &&
            checkClassesContainCourse(satisfiedRequirement.satisfiedClasses, "POL", 323)
        ) &&
        satisfiedRequirements.some(
          (satisfiedRequirement) =>
            satisfiedRequirement.sbc === "STEM+" &&
            checkClassesContainCourse(satisfiedRequirement.satisfiedClasses, "CHE", 321)
        )
    ).toBe(true);
  });

  /**
   * Goal: Ensure that two courses that partially fulfill an SBC makes the status of the SBC not
   * unsatisfied when taken together.
   *
   * Scenario: Justin has completed CSE 316 with a grade of A and is in-progress of taking CSE 416.
   * SAM is evaluating Justin's classes to see if they satisfy the ESI requirement, which
   * requires one class that completely fulfills it or two classes that partially fulfill it.
   * CSE 316 and CSE 416 both partially fulfill ESI, and Justin has not taken any other courses
   * that satisfy ESI.
   *
   * Pass Criteria: For Justin, the requirement should NOT be unsatisfied, and CSE 316 and CSE 416
   * should be in the list of classes that either have already contributed to satisfying the
   * requirement by being completed or are in-progress of satisfying the requirement.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure the ESI SBC is not unsatisfied when CSE 316 is completed with at least a D and CSE 416 is in the middle of being taken.`, async () => {
    // Get ESI status
    const sbcRequirements = await getSbcRequirements(justin);
    const esiReq = sbcRequirements.find((requirement) => requirement.sbc === "ESI");

    // Verify the requirement is NOT unsatisfied
    expect(esiReq.status).not.toEqual("unsatisfied");

    // Verify CSE 316 and CSE 416 are being used to fulfill ESI together
    const { satisfiedClasses, inProgressClasses } = esiReq;
    const allClasses = [...satisfiedClasses, ...inProgressClasses];
    expect(allClasses).toHaveLength(2);
    expect(
      allClasses.every((cls) => gradesAtLeastD.includes(cls.grade) || cls.grade === null) &&
        checkClassesContainCourse(allClasses, "CSE", 316) &&
        checkClassesContainCourse(allClasses, "CSE", 416)
    ).toBe(true);
  });

  /**
   * Goal: Ensure that an SBC is unsatisfied when only one course is taken to partially fulfill it
   * and no other courses taken contribute to it.
   *
   * Scenario: Amanda has completed CSE 316 with at least a grade of A. SAM is evaluating Amanda's
   * classes to see if they satisfy the ESI requirement, which requires one class that completely
   * fulfills it or two classes that partially fulfill it. The only class that Amanda has taken
   * that contributes to satisfying ESI is CSE 316, which only partially fulfills ESI.
   *
   * Pass Criteria: For Amanda, the requirement should be unsatisfied, and CSE 316 should be under
   * `satisfiedClasses`.
   *
   * Outcome: The system passed the test.
   */
  test(`Ensure the ESI SBC is unsatisfied when only CSE 316 is completed.`, async () => {
    // Get ESI status
    const sbcRequirements = await getSbcRequirements(amanda);
    const esiReq = sbcRequirements.find((requirement) => requirement.sbc === "ESI");

    // Verify the requirement is unsatisfied
    expect(esiReq.status).toEqual("unsatisfied");

    // Verify only CSE 316 is being used to partially fulfill ESI
    const { satisfiedClasses, inProgressClasses } = esiReq;
    expect(satisfiedClasses).toHaveLength(1);
    expect(inProgressClasses).toHaveLength(0);
    expect(checkClassesContainCourse(satisfiedClasses, "CSE", 316)).toBe(true);
  });
});

/**
 * Fetches the degree requirements for the specified student.
 *
 * @param {*} student
 * @param {Number} i
 */
async function getMajorDegRequirements(student, i = 0) {
  const res = await request(app)
    .get(`${endpointPathPrefix}/${student._doc._id}`)
    .set("Cookie", student.authToken)
    .expect(StatusCodes.OK);
  return res.body.data.declaredPrograms.majorDegreeRequirements[i].requirements;
}

/**
 * Fetches the SBC requirements for the specified student (either Justin or Amanda).
 *
 * @param {*} student
 */
async function getSbcRequirements(student) {
  const res = await request(app)
    .get(`${endpointPathPrefix}/${student._doc._id}`)
    .set("Cookie", student.authToken)
    .expect(StatusCodes.OK);
  return res.body.data.declaredPrograms.generalRequirements.sbcRequirements.requirements;
}

/**
 * Checks to see if `classes` contains a class that pertains to the course provided.
 *
 * @param {*} classes
 * @param {String} subject
 * @param {Number} courseNum
 * @returns
 */
function checkClassesContainCourse(classes, subject, courseNum) {
  return classes.some(
    (cls) => cls.course.subject === subject && cls.course.courseNum === courseNum
  );
}
