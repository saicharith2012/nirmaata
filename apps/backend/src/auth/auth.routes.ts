import { Router } from "express";
import { createAccount, login, logout, refreshAccessToken } from "./auth.controllers";

const router = Router();

router.post("/signup", createAccount);
router.post("/login", login);
router.post("/refresh", refreshAccessToken)
router.post("/logout", logout)

export default router