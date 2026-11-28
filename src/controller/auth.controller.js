const userModel = require("../models/user.model");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const refreshModel = require("../models/refreshSession.model");
const generateToken = require("../utils/token");
const cacheInstace = require("../config/redis");



const registerController = async (req, res) => {
  const { email, password, name, role } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    });
  }
  const isExist = await userModel.findOne({ email: email });

  if (isExist)
    return res.status(409).json({
      message: "Email already exist",
      success: false,
    });

  const user = await userModel.create({
    email,
    password,
    name,
    role,
  });

  const accessToken = generateToken(
    user._id,
    process.env.JWT_ACCESS_SECRET,
    "15m",
  );

  const refreshToken = generateToken(
    user._id,
    process.env.JWT_REFRESH_SECRET,
    "1d",
  );

  const refreshHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const refreshSession = await refreshModel.create({
    userId: user._id,
    tokenHash: refreshHash,
    expiresAt: new Date(Date.now() +  1 * 60 * 60 * 1000),
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 1 * 60 * 60 * 1000,
  });

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60 * 1000,
  });

  return res.status(201).json({
    success: true,
    message: "User created successfully",
    data: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    },
  });
};



const loginController = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({
      success: false,
      message: "All fields are required",
    });

  const user = await userModel.findOne({ email }).select("+password");

  if (!user)
    return res.status(401).json({
      success: false,
      message: "invalid credentials",
    });

  const isValidPassword = await user.comparePassword(password);

  if (!isValidPassword)
    return res.status(401).json({
      success: false,
      message: "invalid credentials",
    });

  const refreshToken = generateToken(
    user.id,
    process.env.JWT_REFRESH_SECRET,
    "7d",
  );

  const accessToken = generateToken(
    user.id,
    process.env.JWT_ACCESS_SECRET,
    "15m",
  );

  const refreshHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const refreshSession = await refreshModel.create({
    userId: user._id,
    tokenHash: refreshHash,
    expiresAt: new Date(Date.now() + 1 * 60 * 60 * 1000),
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 1* 60 * 60 * 1000,
  });

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60 * 1000,
  });
  return res.status(200).json({
    success: true,
    message: "login successful",
    data: {
      id: user._id,
      email: user.email,
    },
  });
};


const refreshController = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken)
    return res.status(401).json({
      success: false,
      message: "Refresh token missing",
    });

  let decoded;
  try {
    decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "invalid credentials",
    });
  }

  const user = await userModel.findById(decoded.id);

  if (!user)
    return res.status(401).json({
      success: false,
      message: "User no longer exist",
    });

  const refreshHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const refreshSession = await refreshModel.findOne({
    tokenHash: refreshHash,
    userId: user._id,
  });

  if (!refreshSession)
    return res.status(401).json({
      success: false,
      message: "invalid refresh session",
    });

  if (refreshSession.revokedAt)
    return res.status(401).json({
      success: false,
      message: "Session revoked",
    });

  if (refreshSession.expiresAt.getTime() <= Date.now())
    return res.status(401).json({
      success: false,
      message: "Session is expired, please login",
    });

  refreshSession.revokedAt = new Date();

  await refreshSession.save();

  const newAccessToken = generateToken(
    user._id,
    process.env.JWT_ACCESS_SECRET,
    "15m",
  );

  const newRefreshToken = generateToken(
    user._id,
    process.env.JWT_REFRESH_SECRET,
    "7d",
  );

  const newRefreshHash = crypto
    .createHash("sha256")
    .update(newRefreshToken)
    .digest("hex");

  await refreshModel.create({
    userId: user._id,
    tokenHash: newRefreshHash,
    expiresAt: new Date(Date.now() + 1 * 60 * 60 * 1000),
  });

  res.cookie("accessToken", newAccessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60 * 1000,
  });

  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge:1* 60 * 60 * 1000,
  });

  return res.status(200).json({
    success: true,
    message: "Token Refreshed Successfully",
  });
};



const logoutController = async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  const accessToken = req.cookies.accessToken;

  if (!accessToken)
    return res.status(401).json({
      success: false,
      message: "unauthorized user",
    });

  let decoded;
  try {
    decoded = jwt.verify(accessToken, process.env.JWT_ACCESS_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "unauthorized user",
    });
  }

  const restTime = Math.max(
    1,
    decoded.exp - Math.floor(Date.now() / 1000),
  );

  await cacheInstace.set(accessToken, "blacklisted", "EX", restTime);

  if (!refreshToken)
    return res.status(401).json({
      success: false,
      message: "Unauthorized user",
    });

  const refreshHash = crypto
    .createHash("sha256")
    .update(refreshToken)
    .digest("hex");

  const refreshSession = await refreshModel.findOne({ tokenHash: refreshHash });

  if (refreshSession) {
    refreshSession.revokedAt = new Date();
    await refreshSession.save();
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
  });

  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  return res.status(200).json({
    success: true,
    message: "logged out successfully",
  });
};

module.exports = {
  registerController,
  loginController,
  refreshController,
  logoutController,
};