import api from "../../../api/axios";
import { useNavigate, useLocation } from "react-router-dom";
import { useGoogleLogin } from "@react-oauth/google";
import { useQueryClient } from "@tanstack/react-query";

function LoginButton({ setErrorMessage }) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const login = useGoogleLogin({
    flow: "auth-code",
    ux_mode: "popup",
    redirect_uri: "postmessage",
    onSuccess: async (response) => {
      try {
        const res = await api.post(`/api/auth/login`, { authCode: response.code });
        queryClient.setQueryData(["authUser"], res.data.user);
        navigate(location.state?.from || "/", { replace: true });
      } catch (error) {
        setErrorMessage(error?.response?.data?.message || "There was an error with logging in.");
      }
    },
  });

  return (
    <button
      onClick={() => login()}
      className="font-inter flex items-center justify-center gap-3 rounded-md border border-gray-300 bg-white px-8 py-3 font-medium text-gray-700 shadow-sm transition hover:bg-gray-50"
    >
      <img
        src="https://developers.google.com/identity/images/g-logo.png"
        alt="Google logo"
        className="h-5 w-5"
      />
      Sign in with Google
    </button>
  );
}

export default LoginButton;
