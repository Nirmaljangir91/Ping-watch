const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const generateAccessToken = (userId) => {
    return jwt.sign(
        {userId},
        process.env.Access_Token_Secret,
        {expiresIn: '15m'}
    );
};


const generateRefreshToken = () => {
    return crypto.randomBytes(64).toString('hex');
};


const hashRefreshToken = (token) => {
    return crypto.createHash('sha256').update(token).digest('hex');
};


module.exports = {
    generateAccessToken,
    generateRefreshToken,
    hashRefreshToken,
}