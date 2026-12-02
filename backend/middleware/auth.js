import jwt from "jsonwebtoken";

const authUser = async (req, res, next) => {
    const { token } = req.headers;

    if (!token) {
        return res.json({
            success: false,
            message: "Not Authorized. Please login again.",
        });
    }

    try {
        const token_decode = jwt.verify(token, process.env.JWT_SECRET);

        // Admin tokens carry { role, email } and no id. They are not customer tokens.
        if (!token_decode || typeof token_decode !== "object" || !token_decode.id) {
            return res.json({
                success: false,
                message: "Please log in with a customer account to continue.",
            });
        }

        req.body = req.body || {};
        req.body.userId = token_decode.id;
        next();
    } catch (error) {
        console.log(error);
        res.json({ success: false, message: error.message });
    }
};

export default authUser;