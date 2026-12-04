import { useState } from "react";
import SelectSection from "../components/selectSection";
import ProgramForm from "../components/programForm";

export default function DeclareProgramPage() {
  // 0 = none, 1 = add major, 2 = add minor, 3 = drop major, 4 = drop minor
  const [selectType, setSelectType] = useState(0);

  return (
    <div className="mr-8 ml-15 w-full overflow-y-auto [&::-webkit-scrollbar]:hidden">
      <div className="flex justify-between mt-10 mb-3 border-b">
        <h2 className="text-[15px]">DECLARE MAJOR/MINOR</h2>
      </div>
      <SelectSection selectType={selectType} setSelectType={setSelectType} />
      {selectType !== 0 && <ProgramForm selectType={selectType} />}
    </div>
  );
}
