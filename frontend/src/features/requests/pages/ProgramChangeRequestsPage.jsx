import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProgramChangeRequests } from "../api/getProgramChangeRequests";
import { getAdmissionRequirementsStatus } from "../api/getAdmissionRequirementsStatus";
import { evaluateProgramChangeRequest } from "../api/evaluateProgramChangeRequest";
import toast from "react-hot-toast";
import * as Dialog from "@radix-ui/react-dialog";
import AdmissionRequirementsModal from "../components/AdmissionRequirementsModal";

export default function ProgramChangeRequestsPage() {
  const [statusFilter, setStatusFilter] = useState("pending");
  const [requestTypeFilter, setRequestTypeFilter] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [evaluateAction, setEvaluateAction] = useState(null); // 'accept' or 'reject'
  const [evaluateModalOpen, setEvaluateModalOpen] = useState(false);
  const [evaluationNote, setEvaluationNote] = useState("");
  const [admissionReqSelectedRequest, setAdmissionReqSelectedRequest] = useState(null);

  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["program-change-requests", statusFilter, requestTypeFilter],
    queryFn: () =>
      getProgramChangeRequests({
        status: statusFilter,
        requestType: requestTypeFilter || undefined,
      }),
  });

  const { data: admissionReqStatusData, error: admissionReqStatusQueryError } = useQuery({
    queryKey: [
      "program-change-requests",
      "admission-requirements-status",
      admissionReqSelectedRequest,
    ],
    queryFn: () => getAdmissionRequirementsStatus(admissionReqSelectedRequest),
    enabled: admissionReqSelectedRequest !== null,
  });

  console.log(data);
  console.log(admissionReqSelectedRequest);

  const evaluateMutation = useMutation({
    mutationFn: ({ requestId, accepted, requestInfo }) =>
      evaluateProgramChangeRequest(requestId, accepted, evaluationNote),
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries(["program-change-requests"]);
      const requestInfo = variables.requestInfo;
      setEvaluateModalOpen(false);
      setSelectedRequest(null);
      setEvaluateAction(null);
      setEvaluationNote("");

      // Show appropriate success message
      if (variables.accepted) {
        const programType = requestInfo?.requestedProgram?.type === "major" ? "major" : "minor";
        const programName = requestInfo?.requestedProgram?.programName || "";
        const actionText = requestInfo?.requestType === "add" ? "added to" : "removed from";
        toast.success(
          `✓ Request accepted successfully! ${programType === "major" ? "Major" : "Minor"} "${programName}" has been ${actionText} the student's profile.`,
          {
            style: {
              background: "#10b981",
              color: "#fff",
              fontSize: "14px",
            },
            iconTheme: {
              primary: "#fff",
              secondary: "#10b981",
            },
            duration: 6000,
          },
        );
      } else {
        toast.success("Request rejected successfully.", {
          style: {
            background: "#f59e0b",
            color: "#fff",
            fontSize: "14px",
          },
          iconTheme: {
            primary: "#fff",
            secondary: "#f59e0b",
          },
          duration: 4000,
        });
      }
    },
    onError: (error) => {
      const errorMessage =
        error.response?.data?.message || error.message || "Failed to evaluate request";
      toast.error(errorMessage, {
        style: {
          background: "#ef4444",
          color: "#fff",
          fontSize: "14px",
        },
        iconTheme: {
          primary: "#fff",
          secondary: "#ef4444",
        },
        duration: 5000,
      });
    },
  });

  const handleEvaluate = (request, action) => {
    setSelectedRequest(request);
    setEvaluateAction(action);
    setEvaluateModalOpen(true);
  };

  const confirmEvaluate = () => {
    if (selectedRequest && evaluateAction) {
      evaluateMutation.mutate({
        requestId: selectedRequest._id,
        accepted: evaluateAction === "accept",
        requestInfo: {
          requestedProgram: selectedRequest.requestedProgram,
          requestType: selectedRequest.requestType,
        },
      });
    }
  };

  const handleViewAdmissionReqStatus = (requestId) => {
    setAdmissionReqSelectedRequest(requestId);
  };

  if (isLoading) {
    return (
      <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
        <div className="flex h-64 items-center justify-center">
          <p className="text-gray-500">Loading requests...</p>
        </div>
      </div>
    );
  }

  if (error) {
    toast.error("Failed to load requests");
    return (
      <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
        <div className="flex h-64 items-center justify-center">
          <p className="text-red-600">Error loading requests</p>
        </div>
      </div>
    );
  }

  const requests = data?.requests || [];

  const getStatusBadge = (accepted) => {
    if (accepted === null) {
      return (
        <span className="rounded-full bg-yellow-100 px-2 py-1 text-xs text-yellow-800">
          Pending
        </span>
      );
    } else if (accepted === true) {
      return (
        <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-800">Accepted</span>
      );
    } else {
      return (
        <span className="rounded-full bg-red-100 px-2 py-1 text-xs text-red-800">Rejected</span>
      );
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "N/A";
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
      <div className="mt-10 mb-3 flex justify-between border-b">
        <h2 className="text-[15px]">PROGRAM CHANGE REQUESTS</h2>
      </div>

      {/* Filters */}
      <div className="mt-6 mb-4 flex gap-4">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Status:</label>
          <select
            className="rounded-xl bg-gray-200 p-2 text-sm"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="pending">Pending</option>
            <option value="evaluated">Evaluated</option>
            <option value="">All</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">Type:</label>
          <select
            className="rounded-xl bg-gray-200 p-2 text-sm"
            value={requestTypeFilter}
            onChange={(e) => setRequestTypeFilter(e.target.value)}
          >
            <option value="">All</option>
            <option value="add">Add</option>
            <option value="drop">Drop</option>
          </select>
        </div>
      </div>

      {requests.length === 0 ? (
        <div className="mt-8 text-center text-gray-500">
          <p>No requests found.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {requests.map((request) => (
            <div
              key={request._id}
              className="rounded-lg border bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="mb-3 flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold">
                    {request.requestType === "add" ? "Add" : "Drop"}{" "}
                    {request.requestedProgram?.type === "major" ? "Major" : "Minor"}
                  </h3>
                  <p className="mt-1 text-sm text-gray-600">
                    Program:{" "}
                    <span className="font-medium">{request.requestedProgram?.programName}</span>
                    {request.requestedProgram?.degree && (
                      <span className="ml-2">({request.requestedProgram.degree})</span>
                    )}
                  </p>
                  <p className="mt-1 text-sm text-gray-600">
                    Student: {request.requestingStudent?.name?.first}{" "}
                    {request.requestingStudent?.name?.last} (SBU ID:{" "}
                    {request.requestingStudent?.sbuId})
                  </p>
                </div>
                {getStatusBadge(request.accepted)}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 text-sm text-gray-600">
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
                    <span className="font-medium">Evaluated on:</span>{" "}
                    {formatDate(request.updatedAt)}
                  </div>
                )}
              </div>

              {request.requestToTransferIntoCeas && (
                <div className="mt-3 rounded bg-blue-50 p-2 text-sm text-blue-800">
                  <span className="font-medium">Note:</span> This is a CEAS transfer request.
                </div>
              )}

              {request.accepted === null && (
                <div className="mt-4 flex items-center justify-between">
                  <div className="flex gap-2">
                    <button
                      className="cursor-pointer rounded-xl bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:opacity-50"
                      onClick={() => handleEvaluate(request, "accept")}
                      disabled={evaluateMutation.isPending}
                    >
                      Accept
                    </button>
                    <button
                      className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50"
                      onClick={() => handleEvaluate(request, "reject")}
                      disabled={evaluateMutation.isPending}
                    >
                      Reject
                    </button>
                  </div>
                  {request.requestType === "add" && (
                    <Dialog.Root>
                      <Dialog.Trigger asChild={true}>
                        <button
                          className="cursor-pointer rounded-xl bg-gray-200 px-4 py-2 text-sm hover:bg-gray-300"
                          onClick={() => handleViewAdmissionReqStatus(request._id)}
                        >
                          View Admission Requirements Status
                        </button>
                      </Dialog.Trigger>
                      <Dialog.Portal>
                        <Dialog.Overlay className="fixed inset-0 bg-black/50" />
                        <AdmissionRequirementsModal
                          student={request.requestingStudent}
                          admissionRequirements={admissionReqStatusData?.admissionReq ?? null}
                          error={admissionReqStatusQueryError}
                        />
                      </Dialog.Portal>
                    </Dialog.Root>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Evaluation Modal */}
      {evaluateModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => {
              setEvaluateModalOpen(false);
              setSelectedRequest(null);
              setEvaluationNote("");
            }}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-[90%] max-w-md rounded-xl bg-white shadow-xl"
          >
            <div className="border-b px-5 py-3">
              <h3 className="text-base font-semibold text-gray-900">
                Confirm {evaluateAction === "accept" ? "Acceptance" : "Rejection"}
              </h3>
            </div>
            <div className="p-5">
              <p className="mb-4 text-sm text-gray-900">
                Are you sure you want to {evaluateAction === "accept" ? "accept" : "reject"} this
                request?
              </p>
              <div className="mb-4">
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Note (optional):
                </label>
                <textarea
                  className="w-full rounded-lg border p-2 text-sm"
                  rows="3"
                  value={evaluationNote}
                  onChange={(e) => setEvaluationNote(e.target.value)}
                  placeholder="Add a note about this evaluation..."
                />
              </div>
              <div className="mt-4 flex justify-end gap-3">
                <button
                  className="rounded-xl bg-gray-200 px-3 py-2 hover:cursor-pointer"
                  onClick={() => {
                    setEvaluateModalOpen(false);
                    setSelectedRequest(null);
                    setEvaluateAction(null);
                    setEvaluationNote("");
                  }}
                >
                  Cancel
                </button>
                <button
                  className={`rounded-xl px-3 py-2 text-white hover:cursor-pointer disabled:opacity-50 ${
                    evaluateAction === "accept" ? "bg-green-600" : "bg-red-600"
                  }`}
                  onClick={confirmEvaluate}
                  disabled={evaluateMutation.isPending}
                >
                  {evaluateMutation.isPending ? "Processing..." : "Confirm"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
