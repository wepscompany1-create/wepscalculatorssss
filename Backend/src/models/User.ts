export interface User {
  id?: number;
  username: string;
  email: string;
  password_hash: string;
  phone: string;
  customer_type: string;
  company_name?: string;
  created_at?: Date;
  updated_at?: Date;
}

export interface CreateUserInput {
  username: string;
  email: string;
  password: string;
  phone: string;
  customer_type: string;
  company_name?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}
