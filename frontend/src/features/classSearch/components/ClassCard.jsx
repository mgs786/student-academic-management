import { useContext } from "react";
import { AuthContext } from "../../../contexts/AuthContext";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import ClassRow from "./ClassRow";
import EditCapacityButton from "./EditCapacityButton";
import { addToShoppingCart } from "../api/addToShoppingCart";
import toast from "react-hot-toast";

export default function ClassCard({ sbuClass, onUpdateCapacity, units }) {
  const { authUser } = useContext(AuthContext);

  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (coursesPayload) => addToShoppingCart(coursesPayload),
    onSuccess: (data) => {
      const results = data?.data?.additionResults || [];
      const successes = results.filter((r) => r.success);
      const failures = results.filter((r) => !r.success);

      // Success toast
      if (successes.length > 0) {
        toast.success(`${successes.length} class(es) added to cart!`);
        queryClient.invalidateQueries(["shopping-cart"]);
      }

      // Failure toast(s)
      failures.forEach((f) => {
        toast.error(f.message || "Failed to add class to cart");
      });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Something went wrong.");
    },
  });

  return (
    <>
      {authUser.role !== "student" && (
        <>
          <div className="grid grid-cols-[0.5fr_1fr_1fr_1fr_2fr_3fr_3fr_2fr_1.25fr_1.25fr_1.5fr] items-center gap-3 rounded-[10px] border px-2 py-3 text-xs">
            <ClassRow sbuClass={sbuClass} units={units} />
            {authUser.role === "registrar" && (
              <EditCapacityButton sbuClass={sbuClass} onUpdateCapacity={onUpdateCapacity} />
            )}
          </div>

          {sbuClass.associatedSections?.length > 0 &&
            sbuClass.associatedSections?.map((assocSection) => (
              <>
                <div className="grid grid-cols-[0.5fr_1fr_1fr_1fr_2fr_3fr_3fr_2fr_1.25fr_1.25fr_1.5fr] items-center gap-3 rounded-[10px] border px-2 py-3 text-xs">
                  <ClassRow sbuClass={assocSection} units={units} />
                  {authUser.role === "registrar" && (
                    <EditCapacityButton sbuClass={sbuClass} onUpdateCapacity={onUpdateCapacity} />
                  )}
                </div>
              </>
            ))}
        </>
      )}

      {/* student view class search grouping section with associated section */}
      {authUser.role === "student" &&
        (sbuClass.associatedSections?.length > 0 ? (
          sbuClass.associatedSections.map((assocSection) => (
            <>
              <div className="relative rounded-[10px] border">
                <div className="grid grid-cols-[0.5fr_1fr_1fr_1fr_2fr_3fr_3fr_2fr_1.25fr_1.25fr_1.5fr] items-center gap-x-3 gap-y-2 px-2 py-3 text-xs">
                  <ClassRow sbuClass={sbuClass} units={units} />

                  <div className="col-span-full my-1 w-[calc(100%-115px)] border-t"></div>

                  <ClassRow key={assocSection._id} sbuClass={assocSection} />
                  <div className="text-center"></div>

                  <div className="absolute top-1/2 right-4 -translate-y-1/2">
                    <button
                      className="cursor-pointer rounded-[10px] border px-2 py-1 text-xs"
                      onClick={() => {
                        const coursesPayload = [
                          { classId: sbuClass._id.toString() },
                          { classId: assocSection._id.toString() },
                        ];

                        mutation.mutate(coursesPayload);
                      }}
                    >
                      Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            </>
          ))
        ) : (
          <>
            <div className="relative rounded-[10px] border">
              <div className="grid grid-cols-[0.5fr_1fr_1fr_1fr_2fr_3fr_3fr_2fr_1.25fr_1.25fr_1.5fr] items-center gap-x-3 gap-y-2 px-2 py-3 text-xs">
                <ClassRow sbuClass={sbuClass} units={units} />
                <div className="absolute top-1/2 right-4 -translate-y-1/2">
                  <button
                    className="cursor-pointer rounded-[10px] border px-2 py-1 text-xs"
                    onClick={() => {
                      mutation.mutate([{ classId: sbuClass._id.toString() }]);
                    }}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          </>
        ))}
    </>
  );
}
