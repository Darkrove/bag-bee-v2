"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { UserRole } from "@prisma/client";

import { db } from "@/lib/db";
import { userRoleSchema } from "@/lib/validations/user";

export type FormData = {
  role: UserRole;
};

export async function updateUserRole(userId: string, data: FormData) {
  try {
    const session = await auth();

    // Only admins may change roles, and never their own. (Previously any
    // signed-in user could set their own role, including to ADMIN.)
    if (!session?.user || session.user.role !== UserRole.ADMIN) {
      throw new Error("Unauthorized");
    }
    if (session.user.id === userId) {
      throw new Error("Cannot change your own role");
    }

    const { role } = userRoleSchema.parse(data);

    // Update the user role.
    await db.user.update({
      where: {
        id: userId,
      },
      data: {
        role: role,
      },
    });

    revalidatePath("/dashboard/settings");
    return { status: "success" };
  } catch (error) {
    console.log(error)
    return {
      status: "error",
      message: error.issues,
    };
  }
}
