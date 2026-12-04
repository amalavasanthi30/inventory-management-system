
import User from "../models/User.js";
import jwt from "jsonwebtoken";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = (user) => ({
    id: user._id,
    name: user.name,
    email: user.email,
    address: user.address || "",
    role: user.role
});

// REGISTER FIRST ADMIN ONLY
export const registerUser = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required"
            });
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({ message: "Invalid input" });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (cleanName.length < 2) {
            return res.status(400).json({
                message: "Name must contain at least 2 characters"
            });
        }

        if (!EMAIL_REGEX.test(cleanEmail)) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must be at least 8 characters"
            });
        }

        // Only the first user can register publicly
        const existingUsers = await User.countDocuments();

        if (existingUsers > 0) {
            return res.status(403).json({
                message: "Admin account already exists. Registration is disabled."
            });
        }

        const user = await User.create({
            name: cleanName,
            email: cleanEmail,
            password,
            address: "",
            role: "Admin"
        });

        res.status(201).json({
            message: "Admin registration successful",
            user: publicUser(user)
        });

    } catch (error) {
        console.error("Register error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                message: "Email already exists"
            });
        }

        res.status(500).json({
            message: "Registration failed"
        });
    }
};

// LOGIN ADMIN
export const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        if (
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({ message: "Invalid input" });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
            role: "Admin"
        }).select("+password");

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const token = jwt.sign(
            {
                userId: user._id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.status(200).json({
            message: "Login successful",
            token,
            user: publicUser(user)
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            message: "Login failed"
        });
    }
};

// GET CURRENT ADMIN PROFILE
export const getMe = (req, res) => {
    res.status(200).json({
        user: publicUser(req.user)
    });
};

// UPDATE ADMIN PROFILE
export const updateProfile = async (req, res) => {
    try {
        const { name, email, address } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof address !== "string"
        ) {
            return res.status(400).json({
                message: "Name, email and address must be valid text"
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanAddress = address.trim();

        if (cleanName.length < 2) {
            return res.status(400).json({
                message: "Name must contain at least 2 characters"
            });
        }

        if (!EMAIL_REGEX.test(cleanEmail)) {
            return res.status(400).json({
                message: "Invalid email address"
            });
        }

        const existingUser = await User.findOne({
            email: cleanEmail,
            _id: { $ne: req.user._id }
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email is already being used"
            });
        }

        const user = await User.findById(req.user._id);

        if (!user) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        user.name = cleanName;
        user.email = cleanEmail;
        user.address = cleanAddress;

        await user.save();

        res.status(200).json({
            message: "Profile updated successfully",
            user: publicUser(user)
        });

    } catch (error) {
        console.error("Profile update error:", error);

        res.status(500).json({
            message: "Profile update failed"
        });
    }
};
