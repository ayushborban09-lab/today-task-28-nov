
const express = require("express");
const { registerController, loginController, refreshController, logoutController } = require("../controller/auth.controller");
const authMiddleware = require("../middlewares/aurh.middlewares");


const router = express.Router();


router.get("/me", authMiddleware, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Logged in user",
    data: req.user,
  });
});

router.post("/register", registerController);

router.post("/login", loginController);

router.post("/refreshToken", refreshController);


router.post("/logout", logoutController);
module.exports = router;