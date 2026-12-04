import { useQuery } from "@tanstack/react-query";
import { getStudentProgramChangeRequests } from "../api/getStudentProgramChangeRequests";
import toast from "react-hot-toast";

export default function MyProgramChangeRequestsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["student-program-change-requests"],
    queryFn: () => getStudentProgramChangeRequests(),
  });

  if (isLoading) {
    return (
      <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
        <div className="flex justify-center items-center h-64">
          <p className="text-gray-500">Loading requests...</p>
        </div>
      </div>
    );
  }

  if (error) {
    toast.error("Failed to load requests");
    return (
      <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
        <div className="flex justify-center items-center h-64">
          <p className="text-red-600">Error loading requests</p>
        </div>
      </div>
    );
  }

  const requests = data?.requests || [];

  const getStatusBadge = (accepted) => {
    if (accepted === null) {
      return <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs">Pending</span>;
    } else if (accepted === true) {
      return <span className="px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs">Accepted</span>;
    } else {
      return <span className="px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs">Rejected</span>;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
      <div className="flex justify-between mt-10 mb-3 border-b">
        <h2 className="text-[15px]">MY PROGRAM CHANGE REQUESTS</h2>
      </div>

      {requests.length === 0 ? (
        <div className="mt-8 text-center text-gray-500">
          <p>You have no program change requests.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {requests.map((request) => (
            <div
              key={request._id}
              className="border rounded-lg p-4 bg-white shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="text-lg font-semibold">
                    {request.requestType === "add" ? "Add" : "Drop"} {request.requestedProgram?.type === "major" ? "Major" : "Minor"}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    Program: <span className="font-medium">{request.requestedProgram?.programName}</span>
                    {request.requestedProgram?.degree && (
                      <span className="ml-2">({request.requestedProgram.degree})</span>
                    )}
                  </p>
                </div>
                {getStatusBadge(request.accepted)}
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600 mt-4">
                <div>
                  <span className="font-medium">Submitted:</span> {formatDate(request.createdAt)}
                </div>
                {request.evaluatedBy && (
                  <div>
                    <span className="font-medium">Evaluated by:</span>{" "}
                    {request.evaluatedBy?.name?.first} {request.evaluatedBy?.name?.last}
                  </div>
                )}
                {request.updatedAt && request.accepted !== null && (
                  <div>
                    <span className="font-medium">Evaluated on:</span> {formatDate(request.updatedAt)}
                  </div>
                )}
              </div>

              {request.requestToTransferIntoCeas && (
                <div className="mt-3 p-2 bg-blue-50 rounded text-sm text-blue-800">
                  <span className="font-medium">Note:</span> This is a CEAS transfer request and requires CEAS advisor approval.
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}


