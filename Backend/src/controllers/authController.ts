import { Response } from 'express';
import bcrypt from 'bcrypt';
import { query } from '../config/database.js';
import { User, CreateUserInput, LoginInput } from '../models/User.js';
import { AuthRequest, generateToken } from '../middleware/authMiddleware.js';

// Register new user
export const register = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { username, email, password, phone, customer_type, company_name }: CreateUserInput = req.body;

    // Validate required fields
    if (!username || !email || !password || !phone || !customer_type) {
      res.status(400).json({ error: 'All required fields must be provided' });
      return;
    }

    // Check if user already exists
    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1 OR username = $2 OR phone = $3',
      [email, username, phone]
    );

    if (existingUser.rows.length > 0) {
      res.status(409).json({ error: 'User with this email, username, or phone already exists' });
      return;
    }

    // Hash password
    const saltRounds = 10;
    const password_hash = await bcrypt.hash(password, saltRounds);

    // Insert new user
    const result = await query(
      `INSERT INTO users (username, email, password_hash, phone, customer_type, company_name)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, username, email, phone, customer_type, company_name, created_at`,
      [username, email, password_hash, phone, customer_type, company_name || null]
    );

    const newUser = result.rows[0];

    // Generate token
    const token = generateToken(newUser.id, newUser.email);

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        phone: newUser.phone,
        customer_type: newUser.customer_type,
        company_name: newUser.company_name
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
};

// Login user
export const login = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { email, password }: LoginInput = req.body;

    // Validate required fields
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    // Find user by email
    const result = await query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    if (result.rows.length === 0) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    const user: User = result.rows[0];

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);

    if (!isPasswordValid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }

    // Generate token
    const token = generateToken(user.id!, user.email);

    res.status(200).json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        customer_type: user.customer_type,
        company_name: user.company_name
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
};

// Get current user
export const getCurrentUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.userId;

    const result = await query(
      'SELECT id, username, email, phone, customer_type, company_name, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.status(200).json({ user: result.rows[0] });
  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Logout (client-side token removal)
export const logout = async (req: AuthRequest, res: Response): Promise<void> => {
  res.status(200).json({ message: 'Logout successful. Please remove token from client.' });
};
