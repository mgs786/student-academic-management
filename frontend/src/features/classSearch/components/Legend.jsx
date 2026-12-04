export default function Legend() {
  return (
    <div className="flex gap-6 rounded-sm border px-4 py-0.25">
      <div className="flex items-center gap-2">
        <div className="h-[10px] w-[10px] rounded-full bg-[#11FF00]"></div>
        <div>Open</div>
      </div>
      <div className="flex items-center gap-2">
        <div className="h-[10px] w-[10px] rounded-full bg-[#6b000d]"></div>
        <div>Full</div>
      </div>
      <div className="flex items-center gap-2">
        <div className="h-[10px] w-[10px] rounded-full bg-[#FFBB4D]"></div>
        <div>Wailist</div>
      </div>
    </div>
  );
}
