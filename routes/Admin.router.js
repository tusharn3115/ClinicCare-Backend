import { Router } from "express";
// import Admin from "../models/Admin.model.js";

import { getAdminApi } from "../controllers/Admin.controller.js";
import { AdminVerifyMiddleware } from "../middlewares/AdminVerify.middleware.js";
const router = Router();

router.route("/").get(getAdminApi)


export default router;