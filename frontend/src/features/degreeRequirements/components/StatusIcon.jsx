import { FaRegCircleCheck } from "react-icons/fa6";
import { FaCircleHalfStroke } from "react-icons/fa6";
import { FaRegCircle } from "react-icons/fa6";

export default function StatusIcon({ className = "", status }) {
  return status === "satisfied" ? (
    <FaRegCircleCheck className={`text-green-700 ${className}`} />
  ) : status === "pending" ? (
    <FaCircleHalfStroke className={`text-blue-500 ${className}`} />
  ) : (
    <FaRegCircle className={`text-red-700 ${className}`} />
  );
}
