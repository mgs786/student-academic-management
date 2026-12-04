import { PiUsersThreeFill } from "react-icons/pi";
import { MdClass } from "react-icons/md";
import EnrollmentIcon from "../assets/navbarIcons/EnrollmentIcon";
import { TiDocumentAdd } from "react-icons/ti";
import DashboardIcon from "../assets/navbarIcons/dashboardIcon";
import SchedulePlanningIcon from "../assets/navbarIcons/SchedulePlanningIcon";
import DegreeRequirementsIcon from "../assets/navbarIcons/DegreeRequirementsIcon";
import DeclareMajorMinorIcon from "../assets/navbarIcons/DeclareMajorMinorIcon";
import AcademicHistoryIcon from "../assets/navbarIcons/AcademicHistoryIcon";
import { MdBookmarkBorder } from "react-icons/md";
import { LuPenTool } from "react-icons/lu";
import { GrDocumentText } from "react-icons/gr";
import { IoIosArrowBack } from "react-icons/io";
import { HiOutlineUserCircle } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";

import NavItem from "./navbarSections/NavItem";

function Navbar({ role, mode, student }) {
  const navigate = useNavigate();

  const navbarSections = {
    registrar: [
      {
        label: "USERS",
        icon: PiUsersThreeFill,
        iconClassName: "h-[18px] w-[18px]",
        path: "/search/users/students",
        pathPrefix: "/search/users",
      },
      {
        label: "REGISTRATION SCHEDULE",
        icon: SchedulePlanningIcon,
        path: "/registration-schedule",
        pathPrefix: "/registration-schedule",
      },
      {
        label: "COURSE CATALOG",
        icon: MdClass,
        iconClassName: "h-[20px] w-[20px]",
        path: "/course-catalog",
        pathPrefix: "/course-catalog",
      },
      {
        label: "CLASS SEARCH",
        icon: EnrollmentIcon,
        iconClassName: "h-[18px] w-[18px]",
        path: "/class-search",
        pathPrefix: "/class-search",
      },
      {
        label: "IMPORT DATA",
        icon: TiDocumentAdd,
        iconClassName: "h-[18px] w-[18px]",
        path: "/import/user-data",
        pathPrefix: "/import",
      },
    ],
    student: [
      { label: "DASHBOARD", icon: DashboardIcon, path: "/dashboard", pathPrefix: "/dashboard" },
      {
        label: "ENROLLMENT",
        icon: EnrollmentIcon,
        path: "/enrollment",
        pathPrefix: "/enrollment",
      },
      {
        label: "SCHEDULE PLANNING",
        icon: SchedulePlanningIcon,
        path: "/schedule-planning",
        pathPrefix: "/schedule-planning",
      },
      {
        label: "DEGREE REQUIREMENTS",
        icon: DegreeRequirementsIcon,
        path: "/degree-requirements/declared",
        pathPrefix: "/degree-requirements",
      },
      {
        label: "DECLARE MAJOR/MINOR",
        icon: DeclareMajorMinorIcon,
        path: "/declare-program",
        pathPrefix: "/declare-program",
      },
      {
        label: "ACADEMIC HISTORY",
        icon: AcademicHistoryIcon,
        path: "/academic-history",
        pathPrefix: "/academic-history",
      },
    ],
    academic_advisor: [
      {
        label: "STUDENTS",
        icon: PiUsersThreeFill,
        iconClassName: "h-[18px] w-[18px]",
        path: "/search/students",
        pathPrefix: "/search/students",
      },
      {
        label: "COURSE CATALOG",
        icon: MdClass,
        iconClassName: "w-[20px] h-[20px]",
        path: "/course-catalog",
        pathPrefix: "/course-catalog",
      },
      {
        label: "CLASS SEARCH",
        icon: EnrollmentIcon,
        path: "/class-search",
        pathPrefix: "/class-search",
      },
      {
        label: "REQUESTS",
        icon: LuPenTool,
        iconClassName: "w-[18px] h-[18px]",
        path: "/requests/program-change-requests",
        pathPrefix: "/requests",
      },
    ],
    instructor: [
      {
        label: "MY CLASSES",
        icon: MdBookmarkBorder,
        iconClassName: "w-[18px] h-[18px]",
        path: "/my-classes",
        pathPrefix: "/my-classes",
      },
      {
        label: "COURSE CATALOG",
        icon: MdClass,
        iconClassName: "w-[20px] h-[20px]",
        path: "/course-catalog",
        pathPrefix: "/course-catalog",
      },
      {
        label: "CLASS SEARCH",
        icon: EnrollmentIcon,
        path: "/class-search",
        pathPrefix: "/class-search",
      },
      // {
      //   label: "REQUESTS",
      //   icon: LuPenTool,
      //   iconClassName: "w-[18px] h-[18px]",
      //   path: "/requests",
      //   pathPrefix: "/requests",
      // },
      // {
      //   label: "WAIVERS",
      //   icon: GrDocumentText,
      //   iconClassName: "w-[18px] h-[18px]",
      //   path: "/waivers",
      //   pathPrefix: "/waivers",
      // },
    ],
  };

  const navbarProfileSections = student
    ? [
        {
          label: "OVERVIEW",
          icon: DashboardIcon,
          path: `/students/${student._id}/overview`,
          pathPrefix: `/students/${student._id}/overview`,
        },
        {
          label: "DEGREE REQUIREMENTS",
          icon: DegreeRequirementsIcon,
          path: `/students/${student._id}/degree-requirements/declared`,
          pathPrefix: `/students/${student._id}/degree-requirements`,
        },
        {
          label: "ACADEMIC HISTORY",
          icon: AcademicHistoryIcon,
          path: `/students/${student._id}/academic-history`,
          pathPrefix: `/students/${student._id}/academic-history`,
        },
      ]
    : [];

  return (
    <>
      <div className="flex">
        <div className="w-[200px] grow rounded-tr-[22.5px] bg-[#6B000d]">
          {mode === "studentProfile" && student ? (
            <div>
              <button
                className="mt-5 mb-8 flex cursor-pointer items-center gap-1 pl-5 text-[13px] text-white"
                onClick={() =>
                  navigate(
                    role === "registrar"
                      ? "/search/users/students"
                      : role === "academic_advisor"
                        ? "/search/students"
                        : "",
                  )
                }
              >
                <IoIosArrowBack />
                <p>User Search</p>
              </button>

              <div className="flex flex-col items-center gap-y-[6px] text-[15px] text-white">
                <HiOutlineUserCircle className="h-[100px] w-[100px]" />
                <p className="my-2 text-xs">UNDERGRADUATE</p>
                <p>
                  {student.name.first} {student.name.last}
                </p>
                <p>{student.sbuId}</p>
                <p>Standing: {student.classStanding}</p>
              </div>

              <div className="py-10 text-[13.5px] text-white">
                {navbarProfileSections.map((section) => (
                  <NavItem
                    key={section.path}
                    path={section.path}
                    pathPrefix={section.pathPrefix}
                    section={section.label}
                    icon={section.icon}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div className="py-10 text-[13.5px] text-white">
              {navbarSections[role].map((section) => (
                <NavItem
                  key={section.path}
                  path={section.path}
                  pathPrefix={section.pathPrefix}
                  section={section.label}
                  icon={section.icon}
                  iconClassName={section.iconClassName}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Navbar;
