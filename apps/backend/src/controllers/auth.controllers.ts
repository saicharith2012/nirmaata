import { loginSchema, signupSchema } from "@nirmaata/validators";
import type { RequestHandler } from "express";
import { sendValidationError } from "../utils/validation";
import prisma from "@nirmaata/db/client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../utils/env";

export const createAccount: RequestHandler = async (req, res) => {
  try {
    // validate req body with zod schema
    const parsedBody = signupSchema.safeParse(req.body);

    if (!parsedBody.success) {
      sendValidationError(parsedBody.error, res);
      return;
    }

    const { email, password } = parsedBody.data;

    // check if any user with the email already exists, return if exists
    const existingUser = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (existingUser) {
      res.status(409).json({
        ok: false,
        message: "Email is already used.",
      });
      return;
    }

    // hash the password
    const hashedPassword = await bcrypt.hash(password, 5);

    // create the user entry in the db
    const user = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
      },
    });

    if (!user) {
      res.status(401).json({
        ok: false,
        message: "Failed to create account.",
      });
      return;
    }

    // send success response
    res.status(200).json({
      ok: true,
      message: "Account successfully created.",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      ok: false,
      message: `Internal server error. ${error instanceof Error ? error.message : "Error while creating the account"}.`,
    });
  }
};

export const login: RequestHandler = async (req, res) => {
  try {
    // validate request body
    const parsedBody = loginSchema.safeParse(req.body);

    if (!parsedBody.success) {
      sendValidationError(parsedBody.error, res);
      return;
    }

    const { email, password } = parsedBody.data;

    // check if the user already exists
    const existingUser = await prisma.user.findUnique({
      where: {
        email,
      },
    });

    if (!existingUser) {
      res.status(404).json({
        ok: false,
        message: "User not found.",
      });
      return;
    }

    // validate password
    const isPasswordCorrect = await bcrypt.compare(
      password,
      existingUser.password,
    );

    if (!isPasswordCorrect) {
      res.status(401).json({
        ok: false,
        message: "Invalid credentials.",
      });
      return;
    }

    // create jwt token
    const token = jwt.sign(
      {
        userId: existingUser.id,
      },
      env.JWT_SECRET,
    );

    // send response
    res.status(200).json({
      ok: true,
      token,
      message: "Logged in succesfully.",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      ok: false,
      message: `Internal server error. ${error instanceof Error ? error.message : "Error while logging in"}.`,
    });
  }
};
