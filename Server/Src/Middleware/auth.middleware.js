const jwt = require('jsonwebtoken');
const ApiError = require("../Utills/ApiError.Util.js");
const ApiResponse = require("../Utills/ApiResponse.Util.js");

exports.auth = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if(!authHeader?.startsWith('Bearer')) {
            return next(new ApiError(401, "Unauthorized token is required"));
        }

        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.Access_Token_Secret);

        req.user = {
            userId: decoded.userId,
            role: decoded.role,
        };

        return next();
    } catch (error) {
        return next(new ApiError(401, "Invalid token"));
    }
}