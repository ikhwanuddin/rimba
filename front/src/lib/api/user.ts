import { AxiosInstance } from "axios";
import { z } from "zod";

import * as schemas from "@/lib/schemas";
import type * as types from "@/lib/types";

const DEFAULT_ENDPOINTS = {
  me: "/api/v1/users/me",
  update: "/api/v1/users/me",
  first: "/api/v1/users/first/",
  accounts: "/api/v1/users/accounts/",
  user: "/api/v1/users/",
  register: "/api/v1/auth/register",
};

// RIMBA: the admin's account list (Kelola -> Akun).
export const AccountSchema = z.object({
  id: z.string(),
  username: z.string(),
  name: z.string().nullable(),
  email: z.string().nullable(),
  active: z.boolean(),
  admin: z.boolean(),
  // a test account (the admin trying the annotator pages), hidden from WCS
  test: z.boolean().default(false),
  created: z.string().nullable(),
  last_login: z.string().nullable(),
  last_seen: z.string().nullable(),
});
export type Account = z.infer<typeof AccountSchema>;

export type AccountCreate = {
  username: string;
  name: string;
  email: string;
  password: string;
  is_test?: boolean;
};

export type AccountUpdate = {
  name?: string;
  password?: string;
  is_active?: boolean;
};

export function registerUserAPI(
  instance: AxiosInstance,
  endpoints: typeof DEFAULT_ENDPOINTS = DEFAULT_ENDPOINTS,
) {
  async function getActiveUser(): Promise<types.User> {
    let response = await instance.get(endpoints.me);
    return schemas.UserSchema.parse(response.data);
  }

  async function updateActiveUser(data: types.UserUpdate): Promise<types.User> {
    let body = schemas.UserUpdateSchema.parse(data);
    let response = await instance.patch(endpoints.update, body);
    return schemas.UserSchema.parse(response.data);
  }

  async function createFirstUser(data: types.UserCreate): Promise<types.User> {
    let body = schemas.UserCreateSchema.parse(data);
    let response = await instance.post(endpoints.first, body);
    return schemas.UserSchema.parse(response.data);
  }

  async function listAccounts(): Promise<Account[]> {
    const response = await instance.get(endpoints.accounts);
    return z.array(AccountSchema).parse(response.data);
  }

  async function createAccount(data: AccountCreate) {
    // not /auth/register: the public tunnel answers 404 there
    const response = await instance.post(endpoints.accounts, data);
    return response.data;
  }

  async function updateAccount(id: string, data: AccountUpdate) {
    const response = await instance.patch(`${endpoints.user}${id}`, data);
    return response.data;
  }

  // only for an account without answers (409 otherwise)
  async function setTestAccount(id: string, value: boolean) {
    const response = await instance.patch(
      `${endpoints.accounts}${id}/test/`,
      null,
      { params: { value } },
    );
    return response.data;
  }

  return {
    accounts: listAccounts,
    setTestAccount,
    createAccount,
    updateAccount,
    me: getActiveUser,
    update: updateActiveUser,
    first: createFirstUser,
  } as const;
}
