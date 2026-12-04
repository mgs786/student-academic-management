import { useState } from "react";
import LoginButton from "../components/LoginButton";
import { MdError } from "react-icons/md";

export default function LoginPage() {
  const [errorMessage, setErrorMessage] = useState(null);

  return (
    <div className="flex h-screen flex-col items-center justify-center bg-[#6B000d]">
      <div className="w-[50%] rounded-2xl bg-white px-6 py-15 shadow-2xl lg:w-[35%] xl:w-[25%]">
        <div className="mb-2 flex justify-center">
          <h1 className="text-5xl font-bold text-[#6B000d]">SAM</h1>
        </div>
        <div className="flex justify-center">
          <h2 className="mb-2 text-center text-2xl text-[#6B000d]">Student Academic Management</h2>
        </div>
        <div className="mb-10 flex justify-center text-[#4b4b4b]">
          <h2>Sign in to continue</h2>
        </div>
        <div className="flex justify-center">
          <LoginButton setErrorMessage={setErrorMessage} />
        </div>
        {errorMessage && (
          <div className="mt-5 flex items-center justify-center gap-1 text-[#F44336]">
            <MdError />
            <div className="text-sm">{errorMessage}</div>
          </div>
        )}
      </div>
    </div>
  );
}
