export interface AccountUser {
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
}

export interface AuthSessionResponse {
  message: string;
  token: string;
  user: AccountUser;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  rePassword: string;
  phone: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface ProfileUpdatePayload {
  name: string;
  email: string;
  phone: string;
}

export interface PasswordChangePayload {
  currentPassword: string;
  password: string;
  rePassword: string;
}

export interface TokenCheckResponse {
  message: string;
  decoded?: {
    id: string;
    name: string;
    role: string;
    iat: number;
    exp: number;
  };
}
