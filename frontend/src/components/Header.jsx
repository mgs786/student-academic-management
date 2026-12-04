import { useState, useEffect, useContext, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../contexts/AuthContext";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import api from "../api/axios";

export default function Header() {
  const { authUser } = useContext(AuthContext);
  const { name, email, sbuId } = authUser;

  const [isOpen, setIsOpen] = useState(false); // Tracks if profile dropdown is open or not
  const dropdownRef = useRef(); // References DOM node containing profile icon and profile dropdown

  const navigate = useNavigate();

  const queryClient = useQueryClient();

  // Mutation for logging out current user
  const logoutMutation = useMutation({
    mutationFn: async () => {
      await api.post("/api/auth/logout");
    },
    onSuccess: () => {
      queryClient.setQueryData(["authUser"], null);
    },
    onSettled: () => {
      navigate("/login");
      queryClient.clear();
    },
  });

  const [isEditingDate, setIsEditingDate] = useState(false);
  const [editedDate, setEditedDate] = useState();

  // get current date
  const { data: currentDate, isLoading } = useQuery({
    queryKey: ["currentDate"],
    queryFn: async () => {
      const res = await api.get("/api/current-date");
      return res.data;
    },
    enabled: authUser.role === "registrar",
  });

  // sync editedDate with the system date when it loads
  useEffect(() => {
    if (currentDate?.data) {
      setEditedDate(new Date(currentDate.data));
    }
  }, [currentDate]);

  const formatLocalDateTime = (date) => {
    if (!date) return "";
    const offset = date.getTimezoneOffset();
    const localDate = new Date(date.getTime() - offset * 60 * 1000);
    return localDate.toISOString().slice(0, 16);
  };

  const displayDate = currentDate?.data
    ? new Date(currentDate.data).toLocaleString()
    : "Loading date...";

  async function handleDateChange(newDate) {
    // do nothing if date is cleared
    if (!newDate) return;

    const current = new Date(currentDate.data);

    const offset = {
      hour: newDate.getHours() - current.getHours(),
      day: newDate.getDate() - current.getDate(),
      month: newDate.getMonth() - current.getMonth(),
      year: newDate.getFullYear() - current.getFullYear(),
    };

    await api.put("/api/current-date", { newOffset: offset });
    queryClient.invalidateQueries(["currentDate"]);
    setIsEditingDate(false);
  }

  // (TP: ChatGPT) Close profile dropdown when clicking outside of profile or profile dropdown
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    // Attach event listener only when dropdown is open
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    } else {
      document.removeEventListener("mousedown", handleClickOutside);
    }

    // Cleanup event listener on Header unmount
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  return (
    <div className="flex w-full flex-shrink-0 items-center justify-between border-b border-black/20 py-3 pr-5 pl-6 text-[#6B000d] shadow-[0_2px_3px_rgba(0,0,0,0.3)]">
      <div className="flex items-center text-[14px] leading-5">
        <h1 className="text-[30px] font-bold">SAM</h1>

        {authUser.role === "registrar" && !isLoading && (
          <>
            {isEditingDate ? (
              <>
                <input
                  type="datetime-local"
                  value={formatLocalDateTime(editedDate)}
                  onChange={(e) => {
                    const value = e.target.value;
                    setEditedDate(value ? new Date(value) : null);
                  }}
                  className="ml-6 rounded border"
                />
                <button className="ml-3" onClick={() => handleDateChange(editedDate)}>
                  Save
                </button>
              </>
            ) : (
              <>
                <p className="ml-6">{displayDate}</p>
                <button className="ml-3" onClick={() => setIsEditingDate(true)}>
                  Edit
                </button>
              </>
            )}
          </>
        )}
      </div>
      <div className="relative flex items-center gap-3">
        <div className="text-right leading-4">
          <p className="text-[13.5px] font-semibold">{`${name.first} ${name.last}`}</p>
          <p className="text-[12px]">{email}</p>
          <p className="text-[12px]">{sbuId}</p>
        </div>
        <div ref={dropdownRef}>
          <div
            className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full bg-[#6B000d] text-lg text-white transition-all hover:ring-4 hover:ring-gray-300"
            onClick={() => setIsOpen(!isOpen)}
          >
            {`${name.first[0]}${name.last[0]}`}
          </div>
          {isOpen && (
            <div className="absolute top-14 right-0 z-50 w-32 rounded-lg border-gray-200 bg-white drop-shadow-2xl">
              <button
                className="w-full cursor-pointer rounded-lg px-4 py-2 text-left text-black transition-colors hover:bg-gray-200"
                onClick={logoutMutation.mutate}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
