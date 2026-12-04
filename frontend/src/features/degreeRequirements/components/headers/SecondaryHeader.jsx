import ButtonGroup from "../ButtonGroup";
import Legend from "../Legend";
import toast from "react-hot-toast";
import { useParams } from "react-router-dom";
import { useState, useContext } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AuthContext } from "../../../../contexts/AuthContext";
import { waiveDegreeReq } from "../../api/waiveDegreeReq";
import { unwaiveDegreeReq } from "../../api/unwaiveDegreeReq";

export default function SecondaryHeader({ view, setView, sectionType }) {
  const { authUser } = useContext(AuthContext);
  const { studentId } = useParams();

  const [formData, setFormData] = useState({
    waiveSubject: "",
    waiveNumber: "",
    unwaiveSubject: "",
    unwaiveNumber: "",
  });

  const [isWaiveButtonDisabled, setIsWaiveButtonDisabled] = useState(false);

  const [isUnwaiveButtonDisabled, setIsUnwaiveButtonDisabled] = useState(false);

  const queryClient = useQueryClient();

  const waiveDegreeReqMutation = useMutation({
    mutationFn: async ({ studentId, subject, courseNum }) => {
      await waiveDegreeReq(studentId, subject, courseNum);
      return { subject, courseNum };
    },
    onMutate: () => {
      setIsWaiveButtonDisabled(true);
    },
    onSuccess: (course) => {
      const { subject, courseNum } = course;
      queryClient.invalidateQueries(["degreeAdmissionRequirements", studentId]);
      setFormData((prev) => ({
        ...prev,
        waiveSubject: "",
        waiveNumber: "",
      }));
      toast.success(`${subject} ${courseNum} successfully waived.`);
    },
    onError: (error) => {
      // Check if it's a duplicate waiver error
      if (error?.status === 409 && error?.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Unexpected waive error.");
      }
    },
    onSettled: () => {
      setIsWaiveButtonDisabled(false);
    },
  });

  const unwaiveDegreeReqMutation = useMutation({
    mutationFn: async ({ studentId, subject, courseNum }) => {
      await unwaiveDegreeReq(studentId, subject, courseNum);
      return { subject, courseNum };
    },
    onMutate: () => {
      setIsUnwaiveButtonDisabled(true);
    },
    onSuccess: (course) => {
      const { subject, courseNum } = course;
      queryClient.invalidateQueries(["degreeAdmissionRequirements", studentId]);
      setFormData((prev) => ({
        ...prev,
        unwaiveSubject: "",
        unwaiveNumber: "",
      }));
      toast.success(`${subject} ${courseNum} successfully unwaived.`);
    },
    onError: (error) => {
      // Check if such waiver existed
      if (
        error?.status === 404 &&
        error?.response?.data?.data?.errorType === "WAIVER_NOT_FOUND" &&
        error?.response?.data?.message
      ) {
        toast.error(error.response.data.message);
      } else {
        toast.error("Unexpected unwaive error.");
      }
    },
    onSettled: () => {
      setIsUnwaiveButtonDisabled(false);
    },
  });

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    const isSubjectField = name === "waiveSubject" || name === "unwaiveSubject";
    const isNumberField = name === "waiveNumber" || name === "unwaiveNumber";

    let newValue = value;

    if (isSubjectField) {
      // Allow letters only, convert lowercase to uppercase, and only 3 characters
      newValue = newValue
        .replace(/[^a-zA-Z]/g, "")
        .toUpperCase()
        .slice(0, 3);
    }

    if (isNumberField) {
      // Digits only and 3 characters only
      newValue = newValue.replace(/\D/g, "").slice(0, 3);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: newValue,
    }));
  };

  const handleWaiveCourse = () => {
    // Ensure subject and number are filled out
    if (formData.waiveSubject === "" || formData.waiveNumber === "") {
      toast.error(
        <div>
          <span className="font-bold">Waive Error:</span> Fill out both subject and number.
        </div>,
      );
      return;
    }

    // Ensure both subject and number each have 3 characters
    if (formData.waiveSubject.length !== 3 || formData.waiveNumber.length !== 3) {
      toast.error(
        <div>
          <span className="font-bold">Waive Error:</span> Subject and number must be 3 letters long
          and 3 digits long respectively.
        </div>,
      );
      return;
    }

    waiveDegreeReqMutation.mutate({
      studentId,
      subject: formData.waiveSubject,
      courseNum: Number(formData.waiveNumber),
    });
  };

  const handleUnwaiveCourse = () => {
    // Ensure subject and number are filled out
    if (formData.unwaiveSubject === "" || formData.unwaiveNumber === "") {
      toast.error(
        <div>
          <span className="font-bold">Unwaive Error:</span> Fill out both subject and number.
        </div>,
      );
      return;
    }

    // Ensure both subject and number each have 3 characters
    if (formData.unwaiveSubject.length !== 3 || formData.unwaiveNumber.length !== 3) {
      toast.error(
        <div>
          <span className="font-bold">Unwaive Error:</span> Subject and number must be 3 letters
          long and 3 digits long respectively.
        </div>,
      );
      return;
    }

    unwaiveDegreeReqMutation.mutate({
      studentId,
      subject: formData.unwaiveSubject,
      courseNum: Number(formData.unwaiveNumber),
    });
  };

  return (
    <div className="mr-3 flex items-end justify-between text-sm">
      <div className="flex items-center gap-2 text-sm">
        <div>Requirements:</div>
        <ButtonGroup view={view} setView={setView} sectionType={sectionType} />
      </div>
      {studentId && authUser.role === "registrar" && (
        // Waive degree requirement UI for registrars and academic advisors
        <div className="grid grid-cols-[min-content_52px_52px] gap-x-2 gap-y-0.5">
          <div></div>
          <div className="w-min text-[0.625rem]">SUBJECT</div>
          <div className="w-min text-[0.625rem]">NUMBER</div>
          <button
            className="cursor-pointer rounded-md bg-red-800 px-4 text-xs text-white disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isWaiveButtonDisabled}
            onClick={handleWaiveCourse}
          >
            WAIVE
          </button>
          <input
            className="w-13 rounded-sm border px-0.5"
            name="waiveSubject"
            type="text"
            value={formData.waiveSubject}
            onChange={handleInputChange}
          />
          <input
            className="w-13 rounded-sm border px-0.5"
            name="waiveNumber"
            type="text"
            value={formData.waiveNumber}
            onChange={handleInputChange}
          />
          <button
            className="cursor-pointer rounded-md bg-red-800 px-4 text-xs text-white disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isUnwaiveButtonDisabled}
            onClick={handleUnwaiveCourse}
          >
            UNWAIVE
          </button>
          <input
            className="w-13 rounded-sm border px-0.5"
            name="unwaiveSubject"
            type="text"
            value={formData.unwaiveSubject}
            onChange={handleInputChange}
          />
          <input
            className="w-13 rounded-sm border px-0.5"
            name="unwaiveNumber"
            type="text"
            value={formData.unwaiveNumber}
            onChange={handleInputChange}
          />
        </div>
      )}
      <Legend />
    </div>
  );
}
