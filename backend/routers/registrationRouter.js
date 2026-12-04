import express from "express";
import { authorize } from "../middleware/authorize.js";
import { registerClasses } from "../routeHandlers/registration/registerClasses.js";
import { getStudentShoppingCart } from "../routeHandlers/registration/getStudentShoppingCart.js";
import { addToShoppingCart } from "../routeHandlers/registration/addToShoppingCart.js";
import { removeFromShoppingCart } from "../routeHandlers/registration/removeFromShoppingCart.js";
import { dropEnrolledClass } from "../routeHandlers/registration/dropEnrolledClass.js";
import { addCoursesByPrefix } from "../routeHandlers/registration/addCoursesByPrefix.js";
import { placeRegistrationHold } from "../routeHandlers/registration/placeRegistrationHold.js";
import { getRegistrationHolds } from "../routeHandlers/registration/getRegistrationHolds.js";
import { removeRegistrationHold } from "../routeHandlers/registration/removeRegistrationHold.js";
import { getStudentClassGpnc } from "../routeHandlers/registration/getStudentClassGpnc.js";
import { updateStudentGpnc } from "../routeHandlers/registration/updateStudentGpnc.js";

const registrationRouter = express.Router();

// Attempt to register for all classes in student's shopping cart
registrationRouter.post("/register-classes", authorize(["student"]), registerClasses);

// Fetch courses in shopping cart
registrationRouter.get("/shopping-cart", authorize(["student"]), getStudentShoppingCart);

// Add courses to shopping cart
registrationRouter.post("/shopping-cart/add", authorize(["student"]), addToShoppingCart);

// Remove courses from shopping cart
registrationRouter.post("/shopping-cart/remove", authorize(["student"]), removeFromShoppingCart);

// Drop enrolled class for student
registrationRouter.post("/classes/drop", authorize(["student"]), dropEnrolledClass);

// Add courses by prefix (scrape and insert into database)
//authorize(["registrar"])
registrationRouter.post("/courses/add-by-prefix", addCoursesByPrefix);

// Fetch student's registration holds
registrationRouter.get(
  "/holds/:studentId",
  authorize(["student", "registrar", "academic_advisor"]),
  getRegistrationHolds
);

// Add financial/advising hold to the specified student
registrationRouter.post(
  "/place-hold",
  authorize(["registrar", "academic_advisor"]),
  placeRegistrationHold
);

// Remove financial/advising hold from specified student
registrationRouter.post(
  "/remove-hold",
  authorize(["registrar", "academic_advisor"]),
  removeRegistrationHold
);

// Fetch courses and GPNC to edit class
registrationRouter.get("/classes/edit", authorize(["student"]), getStudentClassGpnc);

// Updatte the student's GPNC
registrationRouter.post("/update-gpnc", authorize(["student"]), updateStudentGpnc);

export default registrationRouter;
