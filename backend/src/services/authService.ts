
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";

export class AuthServiceError extends Error {statusCode: number;

  constructor(message: string, statusCode: number) {super(message);this.name = "AuthServiceError";this.statusCode = statusCode;}
}

export const registerUserService = async (data: {name: string;email: string;password: string;}) => {
  const { name, email, password } = data;

  if (!name || !email || !password) {
    throw new AuthServiceError("Please fill all fields", 400);
  }

  if (password.length < 8) {
    throw new AuthServiceError("Password must be at least 8 characters",400);
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {throw new AuthServiceError("Email already registered", 409);}
  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name,
    email,
    password: hashedPassword
  });

  const token = generateToken(user._id.toString());

  return { token,
    user: {id: user._id,name: user.name, email: user.email,role: user.role}
  };
};

export const loginUserService = async (data: {
  email: string;
  password: string;
}) => {
  const { email, password } = data;

  if (!email || !password) {
    throw new AuthServiceError("Email and password are required",400);
  }

  const user = await User.findOne({ email });

  if (!user) {
    throw new AuthServiceError("Invalid email or password",401);
  }

  if (!user.password) {
  throw new Error("Password login is not available for this account");
}

const passwordMatch = await bcrypt.compare(password, user.password);

  if (!passwordMatch) {
    throw new AuthServiceError(
      "Invalid email or password",
      401
    );
  }

  const token = generateToken(user._id.toString());

  return {
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role
    }
  };
};

export const getUserProfileService = async (userId: string) => {
  const user = await User.findById(userId).select("-password");

  if (!user) {
    throw new AuthServiceError("User not found", 404);
  }

  return user;
};
