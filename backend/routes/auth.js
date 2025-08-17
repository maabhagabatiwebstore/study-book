const router = require('express').Router();
const User = require('../models/User'); // Mongoose User model
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require("nodemailer");

// Secret key for JWT
const JWT_SECRET = 'your_jwt_secret_key';


let otpStore = {}; // { email: otp }

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS // better use App Password
  }
});

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user exists
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ msg: "Email already registered" });

    // Hash password
    const hash = await bcrypt.hash(password, 10);

    // Create user
    const user = new User({ name, email, password: hash });
    await user.save();

    res.json({ msg: "User registered successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ msg: "Server error" });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ msg: 'User not found' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ msg: 'Invalid credentials' });

    // generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    console.log("OTP :"+otp);
    otpStore[email] = otp;

    // send email
    await transporter.sendMail({
      from: 'ranjansahusi84@gmail.com',
      to: email,
      subject: 'Your OTP Code',
      text: `Your OTP is: ${otp}`
    });

    res.json({ msg: 'OTP sent to your email' });
  } catch (err) {
    res.status(500).send('Server error');
  }
});



// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (otpStore[email] !== otp) {
      return res.status(400).json({ msg: 'Invalid OTP' });
    }

    delete otpStore[email]; // remove after success

    const user = await User.findOne({ email });
    const token = jwt.sign({ id: user.id }, 'jwtSecret', { expiresIn: '1h' });

    res.json({ token });
  } catch (err) {
    res.status(500).send('Server error');
  }
});

module.exports = router;
