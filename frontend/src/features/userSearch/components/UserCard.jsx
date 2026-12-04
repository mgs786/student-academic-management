import { useContext } from "react";
import { AuthContext } from "../../../contexts/AuthContext";
import { useMutation } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import { placeRegistrationHold } from "../api/placeRegistrationHold";
import { removeRegistrationHold } from "../api/removeRegistrationHold";
import { exportUser } from "../api/exportUser";

export default function UserCard({ user, role }) {
  const { authUser } = useContext(AuthContext);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const placeHoldMutation = useMutation({
    mutationFn: () => placeRegistrationHold({ studentId: user._id }),
    onSuccess: () => {
      toast.success(`${user.name.first} ${user.name.last}: Hold Added`);
      queryClient.invalidateQueries(["userSearch"]);
    },
    onError: () => {
      toast.error(`Failed to place hold for ${user.name.first} ${user.name.last}`);
    },
  });

  const removeHoldMutation = useMutation({
    mutationFn: () => removeRegistrationHold({ studentId: user._id }),
    onSuccess: () => {
      toast.success(`${user.name.first} ${user.name.last}: Hold Removed`);
      queryClient.invalidateQueries(["userSearch"]);
    },
    onError: () => {
      toast.error(`Failed to remove hold for ${user.name.first} ${user.name.last}`);
    },
  });

  const exportUserMutation = useMutation({
    mutationFn: () => exportUser(user._id),
    onError: () => toast.error(`Failed to export ${user.name.first} ${user.name.last}.`),
  });

  return (
    <div>
      <div className="mt-2 rounded-lg border p-4">
        <div className="flex justify-between">
          <div className="flex items-center">
            <div className="flex h-[50px] w-[50px] items-center justify-center rounded-full bg-[#6b000d] text-white">
              {`${user.name.first[0]}${user.name.last[0]}`}
            </div>
            <div className="ml-4 text-[14px] leading-4.5">
              <p className="text-[16px] font-semibold">{`${user.name.first} ${user.name.last}`}</p>
              <p>{user.email}</p>
              <p>{user.sbuId}</p>
            </div>
          </div>

          <div className="flex gap-5">
            {role === "students" ? (
              <>
                {authUser.role === "registrar" && (
                  <>
                    <button
                      className="h-[25px] cursor-pointer rounded-full border border-[#6B000D] px-3 py-0.5 text-[14px] text-[#6b000d]"
                      onClick={() => exportUserMutation.mutate()}
                    >
                      Export User
                    </button>
                    {!user.hasHold ? (
                      <button
                        className="h-[25px] cursor-pointer rounded-full border border-[#6B000D] px-3 py-0.5 text-[14px] text-[#6b000d]"
                        onClick={() => placeHoldMutation.mutate()}
                      >
                        Add Financial Hold
                      </button>
                    ) : (
                      <button
                        className="h-[25px] cursor-pointer rounded-full border border-[#6B000D] px-3 py-0.5 text-[14px] text-[#6b000d]"
                        onClick={() => removeHoldMutation.mutate()}
                      >
                        Remove Financial Hold
                      </button>
                    )}
                  </>
                )}

                {authUser.role === "academic_advisor" &&
                  user.hasHold !== null &&
                  (!user.hasHold ? (
                    <button
                      className="h-[25px] cursor-pointer rounded-full border border-[#6B000D] px-3 py-0.5 text-[14px] text-[#6b000d]"
                      onClick={() => placeHoldMutation.mutate()}
                    >
                      Add Advising Hold
                    </button>
                  ) : (
                    <button
                      className="h-[25px] cursor-pointer rounded-full border border-[#6B000D] px-3 py-0.5 text-[14px] text-[#6b000d]"
                      onClick={() => removeHoldMutation.mutate()}
                    >
                      Remove Advising Hold
                    </button>
                  ))}

                <button
                  className="h-[25px] cursor-pointer rounded-full border border-[#6B000D] px-3 py-0.5 text-[14px] text-[#6b000d]"
                  onClick={() => navigate(`/students/${user._id}/overview`)}
                >
                  View Profile
                </button>
              </>
            ) : (
              <button
                className="h-[25px] cursor-pointer rounded-full border border-[#6B000D] px-3 py-0.5 text-[14px] text-[#6b000d]"
                onClick={() => exportUserMutation.mutate()}
              >
                Export User
              </button>
            )}
          </div>
        </div>

        {role === "students" && (
          <div className="mt-3 ml-[66px] flex gap-x-12">
            {user.collegeAcronym && (
              <div>
                <p className="text-[12px] text-[#4b4b4b]">COLLEGE</p>
                <p className="text-[16px]">{user.collegeAcronym}</p>
              </div>
            )}
            {user.aoi && (
              <div>
                <p className="text-[12px] text-[#4b4b4b]">AOI</p>
                <p className="text-[16px]">{user.aoi}</p>
              </div>
            )}
            {user.majors.length > 0 && (
              <div>
                <p className="text-[12px] text-[#4b4b4b]">MAJOR</p>
                <p className="text-[16px]">
                  {user.majors.map((major) => `${major.majorName} (${major.degree})`).join(", ")}
                </p>
              </div>
            )}
            {user.minors.length > 0 && (
              <div>
                <p className="text-[12px] text-[#4b4b4b]">MINOR</p>
                <p className="text-[16px]">
                  {user.minors.map((minor) => `${minor.minorName}`).join(", ")}
                </p>
              </div>
            )}
            {user.actualGraduationTerm && (
              <div>
                <p className="text-[12px] text-[#4b4b4b]">GRADUATION TERM</p>
                <p className="text-[16px]">
                  {user.actualGraduationTerm.semester} {user.actualGraduationTerm.year}
                </p>
              </div>
            )}
            <div>
              <p className="text-[12px] text-[#4b4b4b]">STANDING</p>
              <p className="text-[16px]">{user.classStanding}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
