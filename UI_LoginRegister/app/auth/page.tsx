import React from "react";
import { AuthForm } from "../../components/auth/AuthForm";
import "../../styles/auth.css";

export default function AuthPage() {
  return <AuthForm initialMode="login" />;
}
