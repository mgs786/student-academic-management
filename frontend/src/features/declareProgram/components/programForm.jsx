import { useState, useMemo, useContext } from "react";
import { addProgram } from "../api/addProgram";
import { dropProgram } from "../api/dropProgram";
import { usePrograms } from "../hooks/usePrograms";
import { MODES } from "../utils/mode";
import { useQuery } from "@tanstack/react-query";
import { getStudentDashboard } from "../../studentDashboard/api/getStudentDashboard";
import toast from "react-hot-toast";
import { AuthContext } from "../../../contexts/AuthContext";

export default function ProgramForm({ selectType }) {
  const mode = MODES[selectType];
  const { programs, selectedProgram, setSelectedProgram, selectedDegree, setSelectedDegree } = usePrograms(mode);

  const [isCommitting, setIsCommitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [fieldError, setFieldError] = useState("");

  const [resultOpen, setResultOpen] = useState(false);
  const [resultOk, setResultOk] = useState(false);
  const [resultMessage, setResultMessage] = useState("");

  const isAdd = useMemo(() => mode.startsWith("add"), [mode]);
  const isMajor = useMemo(() => mode.endsWith("major"), [mode]);
  
  const { authUser } = useContext(AuthContext);

  // Get current term from dashboard (needed for both add and drop)
  const { data: dashboardData } = useQuery({
    queryKey: ["student-dashboard"],
    queryFn: () => getStudentDashboard(authUser.role === "student" ? authUser._id : studentId),
  });

  console.log('dashboard data -----', dashboardData)

  const currentTerm = dashboardData?.term || { semester: "Fall", year: 2025 };
  const student = dashboardData?.student;
  console.log(student)

  const headerText = isAdd
    ? `Add a ${isMajor ? "major" : "minor"}`
    : `Drop a ${isMajor ? "major" : "minor"}`;

  const confirmTitle = isAdd
    ? (isMajor ? "Confirm Add Major" : "Confirm Add Minor")
    : (isMajor ? "Confirm Drop Major" : "Confirm Drop Minor");

  const confirmMsg = isAdd
    ? (isMajor
        ? "By submitting, you confirm you meet all major eligibility requirements."
        : "By submitting, you confirm you meet all minor eligibility requirements.")
    : (isMajor
        ? "By submitting, you confirm you are dropping your major. Dropping may affect degree progress/eligibility. You can only submit this form once per semester (one for a major and one for a minor)."
        : "By submitting, you confirm you are dropping your minor. Dropping may affect degree progress/eligibility.");

  const handleSubmit = () => {
    if (!selectedProgram) {
      setFieldError("Please choose a program first.");
      return;
    }
    if (isAdd && isMajor && !selectedDegree) {
      setFieldError("Please choose a degree first.");
      return;
    }
    
    // For drop mode, validate that student has programs
    if (!isAdd) {
      if (isMajor && (!student?.majors || student.majors.length === 0)) {
        setFieldError("You don't have any majors to drop.");
        return;
      }
      if (!isMajor && (!student?.minors || student.minors.length === 0)) {
        setFieldError("You don't have any minors to drop.");
        return;
      }
    }
    
    setFieldError("");
    setConfirmOpen(true);
  };

  const onPrimary = async () => {
    setIsCommitting(true);
    setConfirmOpen(false);

    try {
      let requestData;
      
      if (isAdd) {
        // Add program request
        requestData = {
          programName: selectedProgram,
          type: isMajor ? "major" : "minor",
          effectiveTerm: currentTerm,
        };

        if (isMajor) {
          requestData.degree = selectedDegree;
        }

        const response = await addProgram(requestData);
        const successMessage = response?.message || "Program declaration request created successfully.";
        
        setResultOk(true);
        setResultMessage(successMessage);
        setResultOpen(true);
        
        // Show green success toast
        toast.success("✓ Program declaration request created successfully!", {
          style: {
            background: "#10b981",
            color: "#fff",
            fontSize: "14px",
          },
          iconTheme: {
            primary: "#fff",
            secondary: "#10b981",
          },
          duration: 5000,
        });
      } else {
        // Drop program request
        // Parse the selected program - for majors it's "Major Name (Degree)", for minors it's just "Minor Name"
        let programName, degree;
        
        if (isMajor) {
          // Format: "Major Name (Degree)"
          const match = selectedProgram.match(/^(.+?)\s*\(([^)]+)\)$/);
          if (match) {
            programName = match[1].trim();
            degree = match[2].trim();
          } else {
            throw new Error("Invalid major format. Please select a valid major.");
          }
        } else {
          // For minors, it's just the name
          programName = selectedProgram;
        }
        
        requestData = {
          programName: programName,
          type: isMajor ? "major" : "minor",
          effectiveTerm: currentTerm,
        };

        if (isMajor) {
          requestData.degree = degree;
        }

        const response = await dropProgram(requestData);
        const successMessage = response?.message || "Program drop request created successfully.";
        
        setResultOk(true);
        setResultMessage(successMessage);
        setResultOpen(true);
        
        // Show green success toast
        toast.success("✓ Program drop request created successfully!", {
          style: {
            background: "#10b981",
            color: "#fff",
            fontSize: "14px",
          },
          iconTheme: {
            primary: "#fff",
            secondary: "#10b981",
          },
          duration: 5000,
        });
      }
    } catch (error) {
      const errorMessage = error.response?.data?.message || error.message || "Failed to submit request";
      setResultOk(false);
      setResultMessage(errorMessage);
      setResultOpen(true);
      toast.error(errorMessage, {
        style: {
          background: "#ef4444",
          color: "#fff",
          fontSize: "14px",
        },
        duration: 5000,
      });
    } finally {
      setIsCommitting(false);
    }
  };

  const closeResult = () => {
    if (resultOk) {
      window.location.reload();
    } else {
      setResultOpen(false);
    }
  };
 console.log(programs)
  return (
    <>
      <div className="mt-3">
        <div className="rounded-full bg-[#6B000d] text-[14px] p-1 pl-2 mb-2 text-white">
          <p className="ml-2">{headerText}</p>
        </div>

        <div className="ml-4 space-y-3">
          <div>
            <select
              className="mt-1 p-1 block w-[20%] rounded-xl bg-gray-200 text-[14px]"
              value={selectedProgram || ""}
              onChange={(e) => {
                setSelectedProgram(e.target.value);
                if (isMajor) {
                  // Auto-select degree if there's only one option for this program
                  const matchingPrograms = programs.filter(
                    (p) => (typeof p === "object" ? p.name : p) === e.target.value
                  );
                  if (matchingPrograms.length === 1 && matchingPrograms[0].degree) {
                    setSelectedDegree(matchingPrograms[0].degree);
                  } else {
                    setSelectedDegree(null);
                  }
                }
              }}
            >
              <option value="">Choose a program</option>
              {programs.map((program, index) => {
                
                const programName = program.name ?? program;
                if (isAdd) {
                  // For add mode, programs are objects with name and degree
                  const programKey = `${program.name}-${program.degree || index}`;
                  return (
                    <option key={programKey} value={programName}>
                      {programName} {isMajor && program.degree ? `(${program.degree})` : ""}
                    </option>
                  );
                } else {
                  // For drop mode, programs are already formatted strings like "Major Name (Degree)" or "Minor Name"
                  return (
                    <option 
                      key={`${programName}-${index}`} 
                      value={programName}>
                      {programName}
                    </option>
                  );
                }
              })}
            </select>
          </div>
          {isAdd && isMajor && selectedProgram && (
            <div>
              <label className="block text-sm text-gray-700 mb-1">Degree:</label>
              <select
                className="mt-1 p-1 block w-[20%] rounded-xl bg-gray-200 text-[14px]"
                value={selectedDegree || ""}
                onChange={(e) => setSelectedDegree(e.target.value)}
              >
                <option value="">Choose a degree</option>
                {programs
                  .filter((p) => (typeof p === "object" ? p.name : p) === selectedProgram)
                  .map((program, index) => {
                    if (typeof program === "object" && program.degree) {
                      return (
                        <option key={`${program.degree}-${index}`} value={program.degree}>
                          {program.degree}
                        </option>
                      );
                    }
                    return null;
                  })
                  .filter(Boolean)}
              </select>
            </div>
          )}
          {fieldError && <p className="text-red-600 text-[12px] mt-1">{fieldError}</p>}
        </div>
      </div>

      <div className="mt-6">
        <button
          className="bg-[#6B000d] text-white p-2 rounded-xl hover:cursor-pointer disabled:opacity-50"
          onClick={handleSubmit}
          disabled={isCommitting}
        >
          {isCommitting ? "Submitting..." : "Submit"}
        </button>
      </div>

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setConfirmOpen(false)} aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="relative bg-white rounded-xl shadow-xl w-[90%] max-w-md"
          >
            <div className="px-5 py-3 border-b">
              <h3 id="confirm-title" className="text-base font-semibold text-gray-900">{confirmTitle}</h3>
            </div>
            <div className="p-5">
              <p className="text-sm text-gray-900">{confirmMsg}</p>
              <div className="mt-4 flex gap-3 justify-end">
                <button className="px-3 py-2 rounded-xl bg-gray-200 hover:cursor-pointer" onClick={() => setConfirmOpen(false)}>
                  Cancel
                </button>
                <button className="px-3 py-2 rounded-xl bg-[#6B000d] text-white hover:cursor-pointer" onClick={onPrimary}>
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {resultOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50" aria-hidden="true" />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="result-title"
            className={`relative rounded-xl shadow-xl w-[90%] max-w-md ${
              resultOk ? "bg-green-50 border-2 border-green-500" : "bg-white"
            }`}
          >
            <div className={`px-5 py-3 border-b ${resultOk ? "bg-green-500" : ""}`}>
              <h3 id="result-title" className={`text-base font-semibold ${resultOk ? "text-white" : "text-gray-900"}`}>
                {resultOk ? "✓ Submission Successful" : "Submission Error"}
              </h3>
            </div>
            <div className="p-5">
              <p className={`text-sm ${resultOk ? "text-green-800 font-medium" : "text-gray-900"}`}>
                {resultOk ? (
                  <span>
                    <span className="font-bold">Success!</span> {resultMessage || (isAdd ? "Program declaration request created successfully." : "Program drop request created successfully.")}
                  </span>
                ) : (
                  resultMessage
                )}
              </p>
              <div className="mt-4 flex justify-end">
                <button
                  className={`px-3 py-2 rounded-xl text-white hover:cursor-pointer ${
                    resultOk ? "bg-green-600 hover:bg-green-700" : "bg-[#6B000d]"
                  }`}
                  onClick={closeResult}
                >
                  {resultOk ? "OK" : "Close"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
