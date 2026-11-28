const roleMiddleware = async (req, res, next) => {
  if (!req.user || req.user.role !== "seller")
    return res.status(403).json({
      success: false,
      message: "unauthorized user",
    });

  next();
};

module.exports = roleMiddleware;