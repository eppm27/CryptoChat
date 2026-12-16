import React, { useState } from "react";
import usePageTitle from "../utils/usePageTitle";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import AuthShell from "../components/AuthShell";
import { Button, Input } from "../components/ui";

const ForgotPasswordPage = () => {
  usePageTitle("Forgot password");
  const [email, setEmail] = useState("");
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorExist, setErrorExist] = useState(false);

  const handleResetPassword = async () => {
    if (!email) {
      setMessage("Please enter your email");
      setErrorExist(true);
      return;
    }

    setIsLoading(true);

    try {
      const response = await axios.post("/auth/password/reset", { email });
      setMessage(response.data.message);
    } catch (error) {
      setMessage(error.response?.data?.message || "Error sending reset email");
      setErrorExist(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell
      title="Password reset"
      heading="Reset your password"
      subheading="Forgot your password? We'll email you a link."
      footer={
        <>
          Remembered your password?{" "}
          <button type="button" className="font-bold text-amber hover:underline" onClick={() => navigate("/")}>
            Log in
          </button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          handleResetPassword();
        }}
        noValidate
      >
        <Input
          type="email"
          name="email"
          label="Email address"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setMessage("");
            setErrorExist(false);
          }}
          placeholder="Enter your email"
          autoComplete="email"
          required
        />
        {message && (
          <p role="status" className={`text-sm ${errorExist ? "text-red-500" : "text-green-500"}`}>
            {message}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full" loading={isLoading}>
          Send reset link
        </Button>
      </form>
    </AuthShell>
  );
};

export default ForgotPasswordPage;
