const jwt = require("jsonwebtoken");
const userModel = require("../models/user.model");
const cacheInstace = require("../config/redis");

const authMiddleware = async (req, res, next) => {
  try {
    const accessToken = req.cookies.accessToken;

    if (!accessToken)
      return res.status(404).json({
        success: false,
        message: "token not found",
    });

    const isTokenBlackListed = await cacheInstace.get(accessToken);

    if(isTokenBlackListed) return res.status(401).json({
      success: false,
      message: "unauthorized user"
    });

    const decode = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);

    if (!decode)
      return res.status(401).json({
        success: false,
        message: "Unauthorized user",
      });

    let user = await userModel.findById(decode.id);

    if (!user)
      return res.status(401).json({
        success: false,
        message: "Unauthorized user",
      });

    req.user = user;
    next();
  } catch (error) {
    return res.status(400).json({
        success: false,
        message: "error"
    });
  }
};


module.exports = authMiddleware;