"use client";

import React, { useState } from "react";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  MailIcon,
} from "./AuthIcons";
import { AuthFeedback, LoginCredentials } from "./types";
import { validateEmail, validateRequired } from "./validation";

interface LoginFormProps {
  isSubmitting: boolean;
  onSubmit: (credentials: LoginCredentials) => Promise<void>;
  onSwitchToRegister: () => void;
  onInfoFeedback: (feedback: AuthFeedback) => void;
}

interface LoginErrors {
  email?: string;
  password?: string;
}

export function LoginForm({
  isSubmitting,
  onSubmit,
  onSwitchToRegister,
  onInfoFeedback,
}: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginErrors>({});

  const handleFieldChange = (field: keyof LoginErrors, value: string) => {
    if (field === "email") setEmail(value);
    if (field === "password") setPassword(value);

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): boolean => {
    const nextErrors: LoginErrors = {
      email: validateEmail(email),
      password: validateRequired(password, "Password"),
    };
    setErrors(nextErrors);
    return !nextErrors.email && !nextErrors.password;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    await onSubmit({
      email: email.trim(),
      password,
      rememberMe,
    });
  };

  const handleForgotPasswordClick = () => {
    onInfoFeedback({
      type: "info",
      title: "Password Recovery",
      message:
        "Password reset via email will be enabled once Supabase Auth is connected.",
    });
  };

  return (
    <form className="cc-auth-form" onSubmit={handleSubmit} noValidate>
      <div className="cc-form-header">
        <h1 className="cc-form-title">Welcome Back</h1>
        <p className="cc-form-subtitle">
          Sign in to continue to your CampusCare account.
        </p>
      </div>

      <div className="cc-field-group">
        <label htmlFor="login-email" className="cc-label">
          Email Address
        </label>
        <div
          className={`cc-input-wrapper ${
            errors.email ? "cc-input-wrapper--error" : ""
          }`}
        >
          <span className="cc-input-icon" aria-hidden="true">
            <MailIcon />
          </span>
          <input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="student@campus.ac.id"
            value={email}
            onChange={(e) => handleFieldChange("email", e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            className="cc-input"
            disabled={isSubmitting}
          />
        </div>
        {errors.email && (
          <p id="login-email-error" className="cc-field-error" role="alert">
            {errors.email}
          </p>
        )}
      </div>

      <div className="cc-field-group">
        <label htmlFor="login-password" className="cc-label">
          Password
        </label>
        <div
          className={`cc-input-wrapper ${
            errors.password ? "cc-input-wrapper--error" : ""
          }`}
        >
          <span className="cc-input-icon" aria-hidden="true">
            <LockIcon />
          </span>
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => handleFieldChange("password", e.target.value)}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={
              errors.password ? "login-password-error" : undefined
            }
            className="cc-input cc-input--with-toggle"
            disabled={isSubmitting}
          />
          <button
            type="button"
            className="cc-password-toggle"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            disabled={isSubmitting}
          >
            {showPassword ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        </div>
        {errors.password && (
          <p id="login-password-error" className="cc-field-error" role="alert">
            {errors.password}
          </p>
        )}
      </div>

      <div className="cc-form-options">
        <label className="cc-checkbox-label">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="cc-checkbox"
            disabled={isSubmitting}
          />
          <span>Remember me</span>
        </label>

        <button
          type="button"
          className="cc-text-link"
          onClick={handleForgotPasswordClick}
          disabled={isSubmitting}
        >
          Forgot password?
        </button>
      </div>

      <button
        type="submit"
        className="cc-primary-btn"
        disabled={isSubmitting}
      >
        <span>{isSubmitting ? "Signing In..." : "Sign In"}</span>
        <span className="cc-btn-badge" aria-hidden="true">
          {isSubmitting ? (
            <span className="cc-spinner" />
          ) : (
            <ArrowRightIcon size={14} />
          )}
        </span>
      </button>

      <div className="cc-divider" role="separator">
        <span>OR</span>
      </div>

      <p className="cc-switch-prompt">
        New to CampusCare?{" "}
        <button
          type="button"
          className="cc-switch-link"
          onClick={onSwitchToRegister}
          disabled={isSubmitting}
        >
          Create an account
        </button>
      </p>
    </form>
  );
}
