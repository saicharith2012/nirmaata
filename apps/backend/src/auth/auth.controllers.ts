import { loginSchema, signupSchema } from "@nirmaata/validators";
import type { RequestHandler } from "express";
import { sendValidationError } from "../utils/validation";
import prisma from "@nirmaata/db/client";
import bcrypt from "bcrypt";
import {
  accessTokenExpiresAt,
  generateAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  refreshTokenExpiresAt,
} from "./token.service";
import {
  accessTokenIdentifier,
  refreshTokenIdentifier,
} from "@nirmaata/common/constants";

export const createAccount: RequestHandler = async (req, res) => {
  try {
    // validate req body with zod schema
    // check if any user with the email already exists, return if exists
    // hash the password
    // create the user entry in the db
    // send success response
    const parsedBody = signupSchema.safeParse(req.body);

    if (!parsedBody.success) {
      sendValidationError(parsedBody.error, res);
      return;
    }

    const { email, password } = parsedBody.data;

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

    const hashedPassword = await bcrypt.hash(password, 5);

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
    // check if the user already exists
    // validate password
    // create access and refresh token
    // save refresh token (hashed) in db
    // set the tokens as cookies
    // send response
    const parsedBody = loginSchema.safeParse(req.body);

    if (!parsedBody.success) {
      sendValidationError(parsedBody.error, res);
      return;
    }

    const { email, password } = parsedBody.data;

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

    const accessToken = generateAccessToken(existingUser.id);
    const refreshToken = generateRefreshToken();

    const accessTokenExpiry = accessTokenExpiresAt();
    const refreshTokenExpiry = refreshTokenExpiresAt();

    await prisma.refreshToken.create({
      data: {
        userId: existingUser.id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: refreshTokenExpiry,
      },
    });

    res
      .cookie(accessTokenIdentifier, accessToken, {
        httpOnly: true,
        secure: true,
        expires: accessTokenExpiry,
      })
      .cookie(refreshTokenIdentifier, refreshToken, {
        httpOnly: true,
        secure: true,
        expires: refreshTokenExpiry,
      });

    res.status(200).json({
      ok: true,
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

export const refreshAccessToken: RequestHandler = async (req, res) => {
  try {
    // read refreshToken from cookies, if absent, send 400 response
    // calculate the hash
    // fetch the db record matching the hash
    // if not found, return 400
    // if found, check if its expired or revoked
    // create new refresh (rotation) and access tokens,
    // update db with new refresh token
    // send response along with tokens as cookies
    const refreshToken = req.cookies[refreshTokenIdentifier];

    if (!refreshToken) {
      res.status(401).json({
        ok: false,
        message: "Refresh token missing.",
      });
      return;
    }

    const refreshTokenHash = hashRefreshToken(refreshToken);

    const refreshTokenRecord = await prisma.refreshToken.findUnique({
      where: {
        tokenHash: refreshTokenHash,
      },
    });

    if (!refreshTokenRecord) {
      res.status(401).json({
        ok: false,
        message: "Token Invalid.",
      });
      return;
    }

    if (refreshTokenRecord.expiresAt.getTime() < Date.now()) {
      res.status(401).json({
        ok: false,
        message: "Token Expired.",
      });
      return;
    }

    if (refreshTokenRecord.revokedAt) {
      res.status(401).json({
        ok: false,
        message: "Token Revoked.",
      });
      return;
    }

    const newAccessToken = generateAccessToken(refreshTokenRecord.userId);
    const newRefreshToken = generateRefreshToken();
    const accessTokenExpiry = accessTokenExpiresAt();
    const refreshTokenExpiry = refreshTokenExpiresAt();

    await prisma.refreshToken.create({
      data: {
        userId: refreshTokenRecord.userId,
        tokenHash: hashRefreshToken(newRefreshToken),
        expiresAt: refreshTokenExpiry,
      },
    });

    res
      .status(200)
      .cookie(accessTokenIdentifier, newAccessToken, {
        httpOnly: true,
        secure: true,
        expires: accessTokenExpiry,
      })
      .cookie(refreshTokenIdentifier, newRefreshToken, {
        httpOnly: true,
        secure: true,
        expires: refreshTokenExpiry,
      })
      .json({
        ok: true,
        message: "New access token created successfully.",
      });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      ok: false,
      message: `Internal server error. ${error instanceof Error ? error.message : "Error while refreshing access token"}.`,
    });
  }
};

export const logout: RequestHandler = async (req, res) => {
  try {
    // revoke the refresh token
    const refreshToken = req.cookies[refreshTokenIdentifier];

    const record = await prisma.refreshToken.update({
      where: {
        tokenHash: hashRefreshToken(refreshToken),
      },
      data: {
        revokedAt: new Date(),
      },
    });

    if (!record) {
      res.status(401).json({
        ok: false,
        message: "Token invalid.",
      });
      return;
    }

    // clear the cookies
    res.clearCookie(accessTokenIdentifier).clearCookie(refreshTokenIdentifier);

    // send response
    res.status(200).json({
      ok: true,
      message: "Logged out succesfully.",
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({
      ok: false,
      message: `Interal server error. ${error instanceof Error ? error.message : "Error while logging out"}.`,
    });
  }
};
