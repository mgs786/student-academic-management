import { useQuery } from "@tanstack/react-query";
import { getRegistrationHolds } from "../../enrollment/api/getRegistrationHolds";
import { useParams } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../../../contexts/AuthContext";

export default function RegistrationHolds() {
  const { authUser } = useContext(AuthContext);
  const { studentId } = useParams();

  const { data, isFetching } = useQuery({
    queryKey: ["student-holds", studentId],
    queryFn: () => getRegistrationHolds(authUser.role === "student" ? authUser._id : studentId),
  });

  console.log(data);

  // format date and time
  function formatDateTime(dateTimeString) {
    const dateObj = new Date(dateTimeString);

    const date = { year: "numeric", month: "long", day: "numeric", timeZone: "America/New_York" };

    const rawDate = dateObj.toLocaleDateString("en-US", date);

    const day = dateObj.toLocaleString("en-US", { day: "numeric", timeZone: "America/New_York" });
    const getOrdinal = (n) => {
      const s = ["th", "st", "nd", "rd"];
      const v = n % 100;
      return n + (s[(v - 20) % 10] || s[v] || s[0]);
    };

    const formattedDate = rawDate.replace(day, getOrdinal(Number(day)));

    const time = {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "America/New_York",
    };
    const formattedTime = dateObj.toLocaleTimeString("en-US", time);

    return { formattedDate, formattedTime };
  }

  return (
    <>
      <div className="flex w-[30%] flex-col">
        <div className="mt-10 border-b">
          <h2 className="text-[15px]">REGISTRATION HOLDS</h2>
        </div>

        <div className="overflow-y-auto">
          <div className="h-[22vh] overflow-y-auto">
            {!isFetching &&
              (data.holds.length > 0 ? (
                data?.holds?.map(({ _doc }) => {
                  const { formattedDate, formattedTime } = formatDateTime(_doc.createdAt);

                  return (
                    <div key={_doc._id} className="mt-2 rounded-[10px] border px-3 py-2">
                      <p className="text-[12px] text-[#6b000d]">
                        {formattedDate} {formattedTime} • {_doc.placedBy.name.first}{" "}
                        {_doc.placedBy.name.last}
                      </p>
                      <p className="pt-0.5 text-[14px]">
                        {_doc.type.charAt(0).toUpperCase() + _doc.type.slice(1)} Hold
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="flex h-[22vh] items-center justify-center text-[13px] text-[#6b000d]">
                  No Registration Holds
                </div>
              ))}
          </div>
        </div>
      </div>
    </>
  );
}
