import StatusIcon from "./StatusIcon";

export default function Legend() {
  return (
    <div className="flex gap-6 rounded-sm border px-4 py-0.5">
      <div className="flex items-center gap-2">
        <StatusIcon className="text-base" status="satisfied" />
        <div>Satisfied</div>
      </div>
      <div className="flex items-center gap-2">
        <StatusIcon className="text-base" status="pending" />
        <div>Pending</div>
      </div>
      <div className="flex items-center gap-2">
        <StatusIcon className="text-base" status="unsatisfied" />
        <div>Unsatisfied</div>
      </div>
    </div>
  );
}
