import { accessTokenIdentifier } from "@nirmaata/common/constants";
import type { RequestHandler } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../utils/env";

export const authenticateUser: RequestHandler = async (req, res, next) => {
  try {
    // extract access token from cookie
    const accessToken = req.cookies[accessTokenIdentifier];

    if (!accessToken) {
      res.status(401).json({
        ok: false,
        message: "Unauthorized.",
      });
      return;
    }

    // verify the token and check expiry
    const decodedToken = jwt.verify(accessToken, env.JWT_SECRET) as JwtPayload;

    const { userId, expiry } = decodedToken as JwtPayloadData;

    if (expiry < Date.now()) {
      res.status(401).json({
        ok: false,
        message: "Unauthorized. Token expired.",
      });
      return;
    }

    // attach userId to req body
    req.userId = userId;
    // forward request
    next();
  } catch (error) {
    console.log(error);
    res.status(500).json({
      ok: false,
      message: `Internal server error. ${error instanceof Error ? error.message : "Error while authenticating user"}.`,
    });
  }
};
