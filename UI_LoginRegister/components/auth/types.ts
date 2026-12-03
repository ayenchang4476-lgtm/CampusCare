export type AuthMode = "login" | "register";

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface RegisterPayload {
  fullName: string;
  studentId: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedTerms: boolean;
}

export interface AuthFeedback {
  type: "success" | "error" | "info";
  title: string;
  message: string;
}
