import * as ToggleGroup from "@radix-ui/react-toggle-group";

export default function ButtonGroup({ view, setView, sectionType }) {
  return (
    <ToggleGroup.Root
      type="single"
      value={view}
      onValueChange={null}
      className="flex rounded-md border bg-white"
    >
      <ToggleGroup.Item
        value={"degreeReq"}
        className="cursor-pointer rounded-md px-3 py-1 data-[state=on]:bg-[#e4e4e4] data-[state=on]:font-semibold"
        onClick={() => setView("degreeReq")}
      >
        {sectionType === "declared" ? "Graduation" : "Degree"}
      </ToggleGroup.Item>
      <ToggleGroup.Item
        value={"admissionReq"}
        className="cursor-pointer rounded-md px-3 py-1 data-[state=on]:bg-[#e4e4e4] data-[state=on]:font-semibold"
        onClick={() => setView("admissionReq")}
      >
        Admission
      </ToggleGroup.Item>
    </ToggleGroup.Root>
  );
}
