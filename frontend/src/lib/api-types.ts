/** The JSON shapes of the backend, named after its Java records. */

export interface FieldProblem {
  field: string;
  code: string;
  message: string;
}

export interface ProblemDetail {
  title?: string;
  detail?: string;
  errors?: FieldProblem[];
}

export interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface GoogleSignInRequest {
  idToken: string;
}

export interface RenameRequest {
  displayName: string;
}

export interface Account {
  id: number;
  email: string;
  displayName: string;
}

export interface TokenResponse {
  token: string;
}

export interface ClubSummary {
  id: number;
  name: string;
  address: string;
  clickplayUrl: string | null;
  districtId: number | null;
}

export interface ProfileRequest {
  ntrp: number;
  birthYear: number;
  districtId: number;
}

export interface Profile {
  ntrp: number;
  birthYear: number;
  districtId: number;
  districtName: string;
  reliability: number;
}

export interface DistrictSummary {
  id: number;
  name: string;
}
