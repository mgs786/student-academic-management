import * as Dialog from "@radix-ui/react-dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { IoMdClose } from "react-icons/io";
import ProgramRequirements from "../../degreeRequirements/components/cards/ProgramRequirements";

export default function AdmissionRequirementsModal({ student, admissionRequirements, error }) {
  return (
    <Dialog.Content className="fixed top-1/2 left-1/2 flex h-[85vh] w-[80%] min-w-2xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-xl bg-white p-8 shadow-lg">
      <Dialog.Close asChild>
        <IoMdClose className="absolute top-3 right-3 cursor-pointer rounded-full p-1 text-3xl hover:bg-gray-200" />
      </Dialog.Close>
      <Dialog.Title className="text-3xl font-extrabold">
        {student.name.first} {student.name.last}
      </Dialog.Title>
      <VisuallyHidden asChild>
        <Dialog.Description>
          This displays the admission requirements status for the student's requested program they
          want to add.
        </Dialog.Description>
      </VisuallyHidden>
      {error ? (
        <div className="mt-7 overflow-y-auto pr-3">
          There was an issue in retrieving the admission requirements status.
        </div>
      ) : admissionRequirements === null ? (
        <div className="mt-7 overflow-y-auto pr-3 text-sm italic">Loading...</div>
      ) : (
        <div className="mt-7 overflow-y-auto pr-3">
          <ProgramRequirements programRequirements={admissionRequirements} />
        </div>
      )}
    </Dialog.Content>
  );
}
