import { UserRegistrationData } from "../types";


export type LoginInfo = {
    email: string;
    password: string;
}

export type AuthTokens = {
    access: string;
    refresh: string;
}

export type Session = AuthTokens & {user: AuthUser};

export type AuthUser = {
    id: string;
    email: string;
    is_email_verified: boolean;
    first_name: string;
    last_name: string | null;
    role: string;
    is_staff: boolean;
    student_id: string | null;
    picture_url: string | null;
}

export type LoginInput = {
    email: string;
    password: string;
}

export type RefreshResult = {
    access: string;
    refresh?: string;
}


export type AuthDriver = {
    login(input: LoginInput): Promise<Session>;
    logout(accessToken: string, refreshToken: string): Promise<void>;
    me(accessToken: string): Promise<AuthUser>;
    register(input: UserRegistrationData): Promise<AuthUser>;
}