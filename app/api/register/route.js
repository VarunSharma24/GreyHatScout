import bcrypt from "bcryptjs";
import { prisma } from "../../../lib/prisma";

const MAX_NAME_LENGTH = 100;
const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 1024;

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export async function POST(request) {
  try {
    let body;

    try {
      body = await request.json();
    } catch {
      return Response.json(
        {
          success: false,
          error: "Invalid request body.",
        },
        { status: 400 },
      );
    }

    if (!body || typeof body !== "object") {
      return Response.json(
        {
          success: false,
          error: "Invalid request body.",
        },
        { status: 400 },
      );
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";

    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";

    const password = typeof body.password === "string" ? body.password : "";

    if (!name || !email || !password) {
      return Response.json(
        {
          success: false,
          error: "Name, email and password are required.",
        },
        { status: 400 },
      );
    }

    if (name.length > MAX_NAME_LENGTH) {
      return Response.json(
        {
          success: false,
          error: "Name must be 100 characters or fewer.",
        },
        { status: 400 },
      );
    }

    if (email.length > MAX_EMAIL_LENGTH) {
      return Response.json(
        {
          success: false,
          error: "Invalid email address.",
        },
        { status: 400 },
      );
    }

    if (password.length < 8 || password.length > MAX_PASSWORD_LENGTH) {
      return Response.json(
        {
          success: false,
          error: "Password must be between 8 and 1024 characters.",
        },
        { status: 400 },
      );
    }

    if (!isValidEmail(email)) {
      return Response.json(
        {
          success: false,
          error: "Please provide a valid email address.",
        },
        { status: 400 },
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
      },
    });

    if (existingUser) {
      return Response.json(
        {
          success: false,
          error: "An account with this email already exists.",
        },
        { status: 409 },
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    let user;

    try {
      user = await prisma.user.create({
        data: {
          name,
          email,
          passwordHash,
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });
    } catch (error) {
      if (error?.code === "P2002") {
        return Response.json(
          {
            success: false,
            error: "An account with this email already exists.",
          },
          { status: 409 },
        );
      }

      throw error;
    }

    return Response.json(
      {
        success: true,
        message: "Account created successfully.",
        user,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Registration request failed:", error);

    return Response.json(
      {
        success: false,
        error: "Failed to create account.",
      },
      { status: 500 },
    );
  }
}
