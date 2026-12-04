import { FaRegTrashAlt } from "react-icons/fa";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStudentShoppingCart } from "../api/getStudentShoppingCart";
import { registerClasses } from "../api/registerClasses";
import toast from "react-hot-toast";
import { removeFromShoppingCart } from "../api/removeFromShoppingCart";

export default function ShoppingCart() {
  const { data, isFetching } = useQuery({
    queryKey: ["shopping-cart"],
    queryFn: () => getStudentShoppingCart(),
  });

  console.log(data);

  const shoppingCart = data?.groupedArray || [];

  const totalClasses = shoppingCart?.reduce((acc, sem) => acc + (sem.classes?.length || 0), 0) || 0;

  const queryClient = useQueryClient();

  const registerMutation = useMutation({
    mutationFn: () => registerClasses(),
    onSuccess: (res) => {
      const results = res.registrationResults || [];
      const successes = results.filter((r) => r.success);
      const failures = results.filter((r) => !r.success);

      if (successes.length > 0) {
        toast.success(`${successes.length} class(es) successfully registered!`);
      }

      failures.forEach((f) => {
        toast.error(f.message || "Failed to register class");
      });

      // Refresh shopping cart
      queryClient.invalidateQueries(["shopping-cart"]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Registration failed.");
    },
  });

  const removeCartMutation = useMutation({
    mutationFn: ({ classId }) => removeFromShoppingCart({ classId }),
    onSuccess: () => {
      toast.success("Class removed from shopping cart.");
      queryClient.invalidateQueries(["shopping-cart"]);
    },
    onError: () => {
      toast.error("Failed to remove class.");
    },
  });

  return (
    <div className="flex justify-between">
      <div className="w-[75%] text-[15px]">
        <div className="flex items-center border-b">
          <p>SHOPPING CART</p>
        </div>

        {isFetching ? (
          <div className="flex items-center justify-center">Loading...</div>
        ) : (
          <>
            {shoppingCart.length === 0 ? (
              <div className="flex h-[50vh] items-center justify-center text-[14px] text-[#6b000d]">
                Your shopping cart is empty.
              </div>
            ) : (
              shoppingCart?.map((sem, index) => (
                <div key={index} className="mb-6">
                  <div className="mt-2 rounded-full bg-[#6b000d] pl-2 text-[12px] text-white">
                    {sem.term}
                  </div>

                  <div className="mt-3 grid grid-cols-[1.25fr_3fr_2fr_2fr_2fr_1fr_1fr_0.5fr] gap-3 border-b px-2 text-[12px]">
                    <div className="text-center">CLASS</div>
                    <div className="text-center">TITLE</div>
                    <div className="text-center">TIME</div>
                    <div className="text-center">LOCATION</div>
                    <div className="text-center">INSTRUCTOR</div>
                    <div className="text-center">UNITS</div>
                    <div className="text-center">STATUS</div>
                    <div className="text-center"></div>
                  </div>

                  {sem.classes?.map((cls, index) => (
                    <div
                      className="mt-3 grid grid-cols-[1.25fr_3fr_2fr_2fr_2fr_1fr_1fr_0.5fr] gap-3 rounded-[10px] border px-2 py-4 text-[12px]"
                      key={index}
                    >
                      <div className="flex items-center justify-center text-center leading-4">
                        <div>
                          <p>
                            {cls.course.subject} {cls.course.courseNum}-{cls.section}
                          </p>
                          <p>{cls.classNum !== null && `(${cls.classNum})`}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-center text-center">
                        {cls.course.title} ({cls.component})
                      </div>
                      <div className="flex items-center justify-center text-center leading-4">
                        <div>
                          <p>{cls.days}</p>
                          <p>
                            {cls.startTime} - {cls.endTime}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center justify-center">
                        {cls.location.building} {cls.location.room}
                      </div>
                      <div className="flex items-center justify-center">
                        {cls.instructors.map((instructor, index) => (
                          <p key={index}>{instructor}</p>
                        ))}
                      </div>
                      <div className="flex items-center justify-center"></div>
                      <div className="flex items-center justify-center">
                        <div
                          className={`h-[14px] w-[14px] rounded-full ${
                            cls.enrolledStudents.length < cls.enrolledCapacity
                              ? "bg-[#11FF00]"
                              : cls.waitlist.length < cls.waitlistCapacity
                                ? "bg-[#FFBB4D]"
                                : "bg-[#6b000d]"
                          }`}
                        ></div>
                      </div>
                      <div
                        className="flex cursor-pointer items-center justify-center hover:text-[#6b000d]"
                        onClick={() => removeCartMutation.mutate({ classId: cls._id })}
                      >
                        <FaRegTrashAlt className="h-[14px] w-[14px]" />
                      </div>
                    </div>
                  ))}
                </div>
              ))
            )}
          </>
        )}
      </div>

      <div className="w-[20%] text-[15px]">
        <div className="flex items-center border-b">
          <p>SUMMARY</p>
        </div>

        <div className="mt-3 flex justify-between text-[13px]">
          <p>Classes</p>
          <p>{totalClasses}</p>
        </div>

        <div className="mt-3 flex justify-between text-[13px]">
          <p>Credits</p>
          <p></p>
        </div>

        <button
          type="button"
          className="mt-3 flex w-full cursor-pointer items-center justify-center rounded-[10px] bg-[#6b000d] py-1 text-[13px] text-white"
          onClick={() => registerMutation.mutate()}
        >
          REGISTER
        </button>
      </div>
    </div>
  );
}
