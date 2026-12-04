import { Schema } from "mongoose";
import { courseSubschema } from "../courseSubschema.js";

/**
 * Only letters grades, "S", or "T".
 */
export const applicableMinGrades = [
  "A",
  "A-",
  "B+",
  "B",
  "B-",
  "C+",
  "C",
  "C-",
  "D+",
  "D",
  "F",
  "S",
  "T", // For transfer courses
];

/**
 * Unlike courseSubschema, courseWithGradeSubschema specifies the minimum grade that must be met for
 * the course.
 */
const courseWithGradeSubschema = new Schema(
  {
    subject: {
      type: String,
      required: true,
    },
    courseNum: {
      type: Number,
      required: true,
    },
    minGradeRequired: {
      type: String,
      enum: applicableMinGrades,
      required: true,
      default: "C",
    },
  },
  { _id: false }
);

// While not explicitly included, minimum grade required is a C for any course in a course range
// for requirements of type courseSet and courseSetCreditFulfillment.
const courseRangeSubschema = new Schema(
  {
    subject: {
      type: String,
      required: true,
    },
    courseNumRange: {
      type: [Number, Number],
      required: true,
    },
  },
  { _id: false }
);

/**
 * A regular courseSet; specifies the number of courses required to be completed among a given set
 * of courses.
 *
 * NOTE: `courses` and `courseRanges` are expected to be disjoint, meaning they have no course
 * in common.
 */
export const courseSetSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  /**
   * Minimum number of courses required in `courses` or `courseRanges`; -1 if all courses are
   * required in "courses".
   *
   * If `numCoursesRequired` === -1, `courseRanges` and `excludedCourses` should be empty.
   */
  numCoursesRequired: {
    type: Number,
    required: true,
  },
  courses: {
    type: [courseWithGradeSubschema],
    required: true,
    default: [],
  },
  courseRanges: {
    type: [courseRangeSubschema],
    required: true,
    default: [],
  },
  // Courses that cannot be used to satisfy this courseSet
  excludedCourses: {
    type: [courseSubschema],
    required: true,
    default: [],
  },
  note: {
    type: String,
    default: null,
  },
});

/**
 * Specifies the number of credits required to be fulfilled among a given set of courses.
 *
 * NOTE: `courses` and `courseRanges` are expected to be disjoint, meaning they have no course
 * in common.
 */
export const courseSetCreditFulfillmentSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  // Minimum number of credits required among the courses in `courses` and `courseRanges`.
  numCreditsRequired: {
    type: Number,
    required: true,
  },
  courses: {
    type: [courseWithGradeSubschema],
    required: true,
    default: [],
  },
  courseRanges: {
    type: [courseRangeSubschema],
    required: true,
    default: [],
  },
  /**
   * Specifies particular courses that can be used to satisfy this courseSetCreditFulfillment but
   * with a credit limit.
   *
   * The courses in `courseExceptionSets` are expected to be a subset of the courses in `courses`
   * and/or `courseRanges`. The `minGradeRequired` for the courses in `courseExceptionSets` is
   * evaluated over the `minGradeRequired` for the courses in `courses` and `courseRanges`.
   */
  courseExceptionSets: {
    type: [
      new Schema(
        {
          /**
           * Maximum number of credits that can be used among the specified courses to satisfy this
           * courseSetCreditFulfillment.
           */
          maxCredits: {
            type: Number,
            required: true,
          },
          courses: {
            type: [courseWithGradeSubschema],
            required: true,
            default: [],
          },
          courseRanges: {
            type: [courseRangeSubschema],
            required: true,
            default: [],
          },
        },
        { _id: false }
      ),
    ],
    required: true,
    default: [],
  },
  // Courses that cannot be used to satisfy this courseSetCreditFulfillment
  excludedCourses: {
    type: [courseSubschema],
    required: true,
    default: [],
  },
  note: {
    type: String,
    default: null,
  },
});

/**
 * Specifies the minimum GPA required to be fulfilled among all attempts of a given set of courses.
 *
 * NOTE: `courses` and `courseRanges` are expected to be disjoint, meaning they have no course
 * in common.
 */
export const courseSetGpaFulfillmentSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  // Minimum GPA required among the courses in `courses` and `courseRanges`.
  minGpaRequired: {
    type: Number,
    required: true,
  },
  courses: {
    type: [courseSubschema],
    required: true,
    default: [],
  },
  courseRanges: {
    type: [courseRangeSubschema],
    required: true,
    default: [],
  },
  // Courses that cannot be used to satisfy this courseSetGpaFulfillment
  excludedCourses: {
    type: [courseSubschema],
    required: true,
    default: [],
  },
  note: {
    type: String,
    default: null,
  },
});

/**
 * A collection of course sets of any type (e.g., `courseSet`, `courseSetCreditFulfillment`,
 * `courseSetGpaFulfillment`).
 */
export const courseSetCollectionSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  // Number of courseSets required to fulfill; -1 if all courseSets are required.
  numCourseSetsRequired: {
    type: Number,
    required: true,
  },
  courseSets: {
    type: [
      new Schema(
        {
          type: {
            type: String,
            required: true,
            enum: ["courseSet", "courseSetCreditFulfillment", "courseSetGpaFulfillment"],
          },
        },
        { discriminatorKey: "type", _id: false }
      ),
    ],
    required: true,
  },
  note: {
    type: String,
    default: null,
  },
});

// Embedded discriminators for courseSetCollectionSchema
courseSetCollectionSchema.path("courseSets").discriminator("courseSet", courseSetSchema);
courseSetCollectionSchema
  .path("courseSets")
  .discriminator("courseSetCreditFulfillment", courseSetCreditFulfillmentSchema);
courseSetCollectionSchema
  .path("courseSets")
  .discriminator("courseSetGpaFulfillment", courseSetGpaFulfillmentSchema);

/**
 * A collection of courseSetCollections (only used for PSY major degree requirements, so far).
 */
export const courseSetCollectionGroupSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  // Number of courseSetCollections required to fulfill; -1 if all courseSetCollections are required.
  numCourseSetCollectionsRequired: {
    type: Number,
    required: true,
  },
  courseSetCollections: {
    type: [courseSetCollectionSchema],
    required: true,
  },
  note: {
    type: String,
    default: null,
  },
});
