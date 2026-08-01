"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export type StaffSignInState = {
  error?: string;
};

export async function staffCredentialsSignIn(
  _prev: StaffSignInState,
  formData: FormData,
): Promise<StaffSignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter email and password." };
  }

  try {
    await signIn("credentials", {
      email,
      password,
      redirectTo: "/staff",
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return { error: "Those credentials don’t match a staff account." };
    }
    throw err;
  }

  return {};
}
