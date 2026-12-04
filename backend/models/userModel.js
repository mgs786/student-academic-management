import mongoose, { Schema } from "mongoose";
import { termSchema } from "./shared/termSchema.js";
import { classStandingEnum } from "./shared/classStandingEnum.js";
import { userNameSchema } from "./shared/userNameSchema.js";
import { gradeEnum } from "./shared/gradeEnum.js";
import { plannedScheduleSchema } from "./plannedScheduleSchema.js";
import { courseSubschema } from "./shared/courseSubschema.js";
import auditLogEntrySchema from "./auditLogModel.js";

const userSchema = new Schema(
  {
    sbuId: {
      type: Number,
      required: true,
      unique: true,
    },
    name: {
      type: userNameSchema,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
  },
  { discriminatorKey: "role", collection: "users" }
);

const studentSchema = new Schema({
  universityEntry: {
    type: termSchema,
    required: true,
  },
  // Name of the major the student was directly admitted into (e.g., CSE, AMS)
  directAdmit: {
    type: String,
    default: null,
  },
  collegeAcronym: {
    type: String,
    default: null,
  },
  classStanding: {
    type: String,
    enum: classStandingEnum,
    required: true,
  },
  cumGpa: {
    type: Number,
    required: true,
  },
  cumCredits: {
    type: Number,
    required: true,
  },
  actualGraduationTerm: {
    type: termSchema,
    default: null,
  },
  /* Consider whether to add AreaOfInterest reference */
  aoi: {
    type: String,
    default: null,
  },
  majors: {
    type: [
      new Schema(
        {
          /* Consider whether to add Program reference */
          majorName: {
            type: String,
            required: true,
          },
          degree: {
            type: String,
            required: true,
          },
          /* Consider whether to add DegreeRequirements reference */
          degreeRequirementsVersion: {
            type: termSchema,
            required: true,
          },
        },
        { _id: false }
      ),
    ],
    required: true,
    default: [],
  },
  minors: {
    type: [
      new Schema(
        {
          /* Consider whether to add Program reference */
          minorName: {
            type: String,
            required: true,
          },
          /* Consider whether to add DegreeRequirements reference */
          degreeRequirementsVersion: {
            type: termSchema,
            required: true,
          },
        },
        { _id: false }
      ),
    ],
    required: true,
    default: [],
  },
  /* Consider whether to add Program references for each plannedMajor */
  plannedMajors: {
    type: [
      new Schema(
        {
          majorName: {
            type: String,
            required: true,
          },
          degree: {
            type: String,
            required: true,
          },
          /* Consider whether to add DegreeRequirements reference */
          degreeRequirementsVersion: {
            type: termSchema,
            required: true,
          },
        },
        { _id: false }
      ),
    ],
    required: true,
    default: [],
  },
  /* Consider whether to add Program references for each plannedMinor */
  plannedMinors: {
    type: [
      new Schema(
        {
          /* Consider whether to add Program reference */
          minorName: {
            type: String,
            required: true,
          },
          /* Consider whether to add DegreeRequirements reference */
          degreeRequirementsVersion: {
            type: termSchema,
            required: true,
          },
        },
        { _id: false }
      ),
    ],
    required: true,
    default: [],
  },
  // Classes taken/being taken by the student that couldn't be found in previously imported class schedules
  unknownClasses: {
    type: [
      new Schema({
        classNum: {
          type: Number,
          required: true,
        },
        course: {
          type: courseSubschema,
          required: true,
        },
        section: {
          type: String,
          required: true,
        },
        term: {
          type: termSchema,
          required: true,
        },
        credits: {
          type: Number,
          required: true,
        },
        gpnc: {
          type: String,
          enum: ["A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+"],
          default: null,
        },
        grade: {
          type: String,
          enum: gradeEnum,
          default: null,
        },
      }),
    ],
    required: true,
    default: [],
  },
  transferCourses: {
    type: [
      new Schema({
        class: {
          type: String,
          required: true,
        },
        university: {
          type: String,
          required: true,
        },
        credits: {
          type: Number,
          required: true,
        },
        equivalentCourse: {
          type: courseSubschema,
          default: null, // Transfer course may not have an equivalent SBU course
        },
        grade: {
          type: String,
          enum: [...gradeEnum, "T"],
          default: null,
        },
      }),
    ],
    required: true,
    default: [],
  },
  shoppingCart: {
    type: [
      new Schema(
        {
          classId: {
            type: Schema.Types.ObjectId,
            ref: "Class",
            required: true,
          },
        },
        { _id: false }
      ),
    ],
    required: true,
    default: [],
  },
  auditLogEntries: {
    type: [auditLogEntrySchema],
    required: true,
    default: [],
  },
  plannedSchedule: {
    type: plannedScheduleSchema,
    required: true,
  },
});

// Pre-validation middleware for students' number of majors/minors
// studentSchema.pre("validate", function (next) {
//   if (this.majors.length + this.plannedMajors.length > 2) {
//     this.invalidate(
//       "majors",
//       "Students cannot have more than two total majors (including planned majors)."
//     );
//   }

//   if (this.minors.length + this.plannedMinors.length > 3) {
//     this.invalidate(
//       "minors",
//       "Students cannot have more than three total minors (including planned minors)."
//     );
//   }

//   next();
// });

const academicAdvisorSchema = new Schema({
  level: {
    type: String,
    enum: ["department", "college", "university"],
    required: true,
  },
  collegeAcronyms: {
    type: [String],
  },
  subjects: {
    type: [String],
  },
});

// Indices for querying general users
userSchema.index({ "name.first": 1 });
userSchema.index({ "name.last": 1 });
userSchema.index({ role: 1 });

// Indices for querying students
userSchema.index({ classStanding: 1 });
userSchema.index({ "actualGraduationTerm.year": 1, "actualGraduationTerm.semester": 1 });
userSchema.index({ "majors.majorName": 1 });
userSchema.index({ "minors.minorName": 1 });
userSchema.index({ collegeAcronym: 1, role: 1 });

// Indices for querying specific levels of academic advisors
userSchema.index({ role: 1, level: 1, collegeAcronyms: 1 });
userSchema.index({ role: 1, level: 1, subjects: 1 });

// Enforce partial unique index on instructor name
userSchema.index(
  { "name.first": 1, "name.last": 1 },
  { unique: true, partialFilterExpression: { role: "instructor" } }
);

// Base User model
export const User = mongoose.model("User", userSchema);

// Role-based models derived from User
export const Student = User.discriminator("student", studentSchema);
export const AcademicAdvisor = User.discriminator("academic_advisor", academicAdvisorSchema);
export const Instructor = User.discriminator("instructor", new Schema({}));
export const Registrar = User.discriminator("registrar", new Schema({}));
