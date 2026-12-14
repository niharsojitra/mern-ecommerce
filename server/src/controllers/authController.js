import jwt from "jsonwebtoken";
import User from "../models/User.js"
import { generateAccesstoken, generateRefreshtoken } from "../utils/token.js"

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", 
    maxAge: 7 * 24 * 60 * 60 * 1000,
}

const sendAuth = (user, res, status = 200) => {
    res.cookie("refreshToken", generateRefreshtoken(user), cookieOptions)
    res.status(status).json({
        accessToken: generateAccesstoken(user),
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    })
}

const register = async (req, res, next) => {
    try {
        const { name, email, password} = req.body;
        if(!name || !email || !password) {
            res.status(400);
            throw new Error("Name, Email and Password are required")
        }
        if(await User.findOne({ email })){
            res.status(409);
            throw new Error("Email already registered")
        }

        const user = await User.create({
            name,
            email,
            password
        })
        sendAuth(user, res, 201)

    } catch (error) {
        next(error)
    }
}

const login = async (req, res, next) => {
    try {
        const { email, password} = req.body;
    const user = await User.findOne({ email }).select("+password")
    if( !user || !(await user.matchPassword(password))){
        res.status(401);
        throw new Error("Invalid Email or Password")
    }
    sendAuth(user, res)

    } catch (error) {
        next(error)
    }
}

const refresh = async (req, res, next) => {
    try {
        const token = req.cookies.refreshToken;
        if(!token){
            res.status(401);
            throw new Error("No refresh token")
        }

        const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET)
        const user = await User.findById(decoded.id)

        if(!user){
            res.status(401)
            throw new Error("User not found")
        }
        res.json({ accessToken: generateAccesstoken(user) })

    } catch (error) {
        next(error)
    }
}

const logout = (req,res) => {
    res.clearCookie("refreshToken", { ...cookieOptions , maxAge: 0})
    res.json({ message: "Logged out" })
}

const getMe = (req, res) => {
    const user = req.user;
    res.json({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
    })
}

export {
  register,
  login,
  refresh,
  logout,
  getMe
};