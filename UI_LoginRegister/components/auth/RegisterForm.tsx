"use client";

import React, { useState } from "react";
import {
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  IdCardIcon,
  LockIcon,
  MailIcon,
  UserIcon,
} from "./AuthIcons";
import { RegisterPayload } from "./types";
import {
  validateEmail,
  validatePassword,
  validateRequired,
} from "./validation";

interface RegisterFormProps {
  isSubmitting: boolean;
  onSubmit: (payload: RegisterPayload) => Promise<void>;
  onSwitchToLogin: () => void;
}

interface RegisterErrors {
  fullName?: string;
  studentId?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  acceptedTerms?: string;
}

export function RegisterForm({
  isSubmitting,
  onSubmit,
  onSwitchToLogin,
}: RegisterFormProps) {
  const [fullName, setFullName] = useState("");
  const [studentId, setStudentId] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});

  const clearError = (field: keyof RegisterErrors) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): boolean => {
    const nextErrors: RegisterErrors = {
      fullName: validateRequired(fullName, "Full name"),
      studentId: validateRequired(studentId, "Student ID / NIM"),
      email: validateEmail(email),
      password: validatePassword(password, 8),
    };

    if (!confirmPassword) {
      nextErrors.confirmPassword = "Please confirm your password.";
    } else if (confirmPassword !== password) {
      nextErrors.confirmPassword = "Passwords do not match.";
    }

    if (!acceptedTerms) {
      nextErrors.acceptedTerms =
        "Please accept the Terms & Conditions to continue.";
    }

    setErrors(nextErrors);
    return !Object.values(nextErrors).some(Boolean);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!validate()) return;

    await onSubmit({
      fullName: fullName.trim(),
      studentId: studentId.trim(),
      email: email.trim(),
      password,
      confirmPassword,
      acceptedTerms,
    });
  };

  return (
    <form className="cc-auth-form" onSubmit={handleSubmit} noValidate>
      <div className="cc-form-header">
        <h1 className="cc-form-title">Create Your Account</h1>
        <p className="cc-form-subtitle">
          Join CampusCare and help create a better campus experience.
        </p>
      </div>

      <div className="cc-field-row">
        <div className="cc-field-group">
          <label htmlFor="register-fullname" className="cc-label">
            Full Name
          </label>
          <div
            className={`cc-input-wrapper ${
              errors.fullName ? "cc-input-wrapper--error" : ""
            }`}
          >
            <span className="cc-input-icon" aria-hidden="true">
              <UserIcon />
            </span>
            <input
              id="register-fullname"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Gissel Putri"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                clearError("fullName");
              }}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={
                errors.fullName ? "register-fullname-error" : undefined
              }
              className="cc-input"
              disabled={isSubmitting}
            />
          </div>
          {errors.fullName && (
            <p
              id="register-fullname-error"
              className="cc-field-error"
              role="alert"
            >
              {errors.fullName}
            </p>
          )}
        </div>

        <div className="cc-field-group">
          <label htmlFor="register-student-id" className="cc-label">
            Student ID / NIM
          </label>
          <div
            className={`cc-input-wrapper ${
              errors.studentId ? "cc-input-wrapper--error" : ""
            }`}
          >
            <span className="cc-input-icon" aria-hidden="true">
              <IdCardIcon />
            </span>
            <input
              id="register-student-id"
              name="studentId"
              type="text"
              placeholder="e.g. 2304110042"
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value);
                clearError("studentId");
              }}
              aria-invalid={Boolean(errors.studentId)}
              aria-describedby={
                errors.studentId ? "register-student-id-error" : undefined
              }
              className="cc-input"
              disabled={isSubmitting}
            />
          </div>
          {errors.studentId && (
            <p
              id="register-student-id-error"
              className="cc-field-error"
              role="alert"
            >
              {errors.studentId}
            </p>
          )}
        </div>
      </div>

      <div className="cc-field-group">
        <label htmlFor="register-email" className="cc-label">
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
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="student@campus.ac.id"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearError("email");
            }}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            className="cc-input"
            disabled={isSubmitting}
          />
        </div>
        {errors.email && (
          <p id="register-email-error" className="cc-field-error" role="alert">
            {errors.email}
          </p>
        )}
      </div>

      <div className="cc-field-row">
        <div className="cc-field-group">
          <label htmlFor="register-password" className="cc-label">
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
              id="register-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                clearError("password");
              }}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "register-password-error" : undefined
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
            <p
              id="register-password-error"
              className="cc-field-error"
              role="alert"
            >
              {errors.password}
            </p>
          )}
        </div>

        <div className="cc-field-group">
          <label htmlFor="register-confirm-password" className="cc-label">
            Confirm Password
          </label>
          <div
            className={`cc-input-wrapper ${
              errors.confirmPassword ? "cc-input-wrapper--error" : ""
            }`}
          >
            <span className="cc-input-icon" aria-hidden="true">
              <LockIcon />
            </span>
            <input
              id="register-confirm-password"
              name="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Repeat password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                clearError("confirmPassword");
              }}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword
                  ? "register-confirm-password-error"
                  : undefined
              }
              className="cc-input cc-input--with-toggle"
              disabled={isSubmitting}
            />
            <button
              type="button"
              className="cc-password-toggle"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? "Hide confirm password"
                  : "Show confirm password"
              }
              aria-pressed={showConfirmPassword}
              disabled={isSubmitting}
            >
              {showConfirmPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          </div>
          {errors.confirmPassword && (
            <p
              id="register-confirm-password-error"
              className="cc-field-error"
              role="alert"
            >
              {errors.confirmPassword}
            </p>
          )}
        </div>
      </div>

      <div className="cc-terms-group">
        <label className="cc-checkbox-label cc-checkbox-label--terms">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => {
              setAcceptedTerms(e.target.checked);
              clearError("acceptedTerms");
            }}
            className="cc-checkbox"
            disabled={isSubmitting}
          />
          <span>
            I agree to the{" "}
            <span className="cc-inline-emphasis">Terms &amp; Conditions</span>{" "}
            and CampusCare Student Privacy Policy.
          </span>
        </label>
        {errors.acceptedTerms && (
          <p className="cc-field-error" role="alert">
            {errors.acceptedTerms}
          </p>
        )}
      </div>

      <button
        type="submit"
        className="cc-primary-btn"
        disabled={isSubmitting}
      >
        <span>{isSubmitting ? "Creating Account..." : "Create Account"}</span>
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
        Already have an account?{" "}
        <button
          type="button"
          className="cc-switch-link"
          onClick={onSwitchToLogin}
          disabled={isSubmitting}
        >
          Sign in
        </button>
      </p>
    </form>
  );
}
