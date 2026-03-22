const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/portfolio', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log('Connected to MongoDB');
}).catch(err => {
    console.error('MongoDB connection error:', err);
});

// User Schema
const userSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    mfaSecret: { type: String, required: true },
    masterCode: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);

// Contact Message Schema
const contactSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
});

const Contact = mongoose.model('Contact', contactSchema);

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ message: 'Access token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ message: 'Invalid or expired token' });
        }
        req.user = user;
        next();
    });
};

// Generate a random master code
function generateMasterCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 24; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
        if ((i + 1) % 4 === 0 && i !== 23) code += '-';
    }
    return code;
}

// Routes

// Register new user
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, password } = req.body;

        // Validate input
        if (!username || !email || !password) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        // Check if user already exists
        const existingUser = await User.findOne({ $or: [{ username }, { email }] });
        if (existingUser) {
            return res.status(400).json({ message: 'Username or email already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Generate MFA secret
        const secret = speakeasy.generateSecret({
            name: `Portfolio (${username})`,
            length: 32
        });

        // Generate master code
        const masterCode = generateMasterCode();
        const hashedMasterCode = await bcrypt.hash(masterCode, 10);

        // Create user
        const user = new User({
            username,
            email,
            password: hashedPassword,
            mfaSecret: secret.base32,
            masterCode: hashedMasterCode
        });

        await user.save();

        // Generate QR code
        const qrCodeDataURL = await QRCode.toDataURL(secret.otpauth_url);

        // Create temporary token for MFA setup
        const tempToken = jwt.sign(
            { userId: user._id, username: user.username, temp: true },
            JWT_SECRET,
            { expiresIn: '10m' }
        );

        res.status(201).json({
            message: 'User registered successfully',
            qrCode: `<img src="${qrCodeDataURL}" alt="QR Code" />`,
            masterCode: masterCode,
            tempToken
        });
    } catch (error) {
        console.error('Registration error:', error);
        res.status(500).json({ message: 'Server error during registration' });
    }
});

// Login user
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        // Validate input
        if (!username || !password) {
            return res.status(400).json({ message: 'Username and password are required' });
        }

        // Find user
        const user = await User.findOne({ username });
        if (!user) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Verify password
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ message: 'Invalid credentials' });
        }

        // Create temporary token for MFA
        const tempToken = jwt.sign(
            { userId: user._id, username: user.username, temp: true },
            JWT_SECRET,
            { expiresIn: '10m' }
        );

        res.json({
            message: 'Login successful. Please complete 2FA.',
            requireMFA: true,
            tempToken
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ message: 'Server error during login' });
    }
});

// Verify MFA code
app.post('/api/auth/verify-mfa', async (req, res) => {
    try {
        const { tempToken, code, useMasterCode } = req.body;

        // Verify temporary token
        let decoded;
        try {
            decoded = jwt.verify(tempToken, JWT_SECRET);
            if (!decoded.temp) {
                return res.status(401).json({ message: 'Invalid token' });
            }
        } catch (err) {
            return res.status(401).json({ message: 'Token expired or invalid' });
        }

        // Find user
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        let verified = false;

        if (useMasterCode) {
            // Verify master code
            verified = await bcrypt.compare(code, user.masterCode);
        } else {
            // Verify TOTP code
            verified = speakeasy.totp.verify({
                secret: user.mfaSecret,
                encoding: 'base32',
                token: code,
                window: 2
            });
        }

        if (!verified) {
            return res.status(401).json({ message: 'Invalid verification code' });
        }

        // Create actual session token
        const token = jwt.sign(
            { userId: user._id, username: user.username },
            JWT_SECRET,
            { expiresIn: '7d' }
        );

        res.json({
            message: 'Authentication successful',
            token,
            username: user.username
        });
    } catch (error) {
        console.error('MFA verification error:', error);
        res.status(500).json({ message: 'Server error during verification' });
    }
});

// Submit contact form
app.post('/api/contact', authenticateToken, async (req, res) => {
    try {
        const { name, email, message } = req.body;

        if (!name || !email || !message) {
            return res.status(400).json({ message: 'All fields are required' });
        }

        const contact = new Contact({
            name,
            email,
            message,
            userId: req.user.userId
        });

        await contact.save();

        res.status(201).json({
            message: 'Message sent successfully',
            contact
        });
    } catch (error) {
        console.error('Contact form error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Get user profile (protected route example)
app.get('/api/user/profile', authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select('-password -mfaSecret -masterCode');
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.json(user);
    } catch (error) {
        console.error('Profile fetch error:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Make sure MongoDB is running on mongodb://localhost:27017');
});
