const express = require('express');
const router = express.Router();
const { generateOTP, sendOTPEmail } = require('../utils/emailService');

// In-memory storage (use Redis/MongoDB in production)
const otpStorage = new Map();

// Send OTP
router.post('/send-otp', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }

    // Generate OTP
    const otp = generateOTP();
    
    // Store OTP with expiry (10 minutes)
    otpStorage.set(email, {
      otp: otp,
      expiresAt: Date.now() + 10 * 60 * 1000
    });

    // Send OTP via email
    await sendOTPEmail(email, otp);

    res.status(200).json({ 
      success: true,
      message: 'OTP sent successfully to your email' 
    });

  } catch (error) {
    console.error('Send OTP Error:', error);
    res.status(500).json({ 
      error: 'Failed to send OTP. Please try again.' 
    });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required' });
    }

    // Get stored OTP
    const storedData = otpStorage.get(email);

    if (!storedData) {
      return res.status(400).json({ error: 'OTP not found or expired' });
    }

    // Check if OTP expired
    if (Date.now() > storedData.expiresAt) {
      otpStorage.delete(email);
      return res.status(400).json({ error: 'OTP has expired' });
    }

    // Verify OTP
    if (storedData.otp !== otp) {
      return res.status(400).json({ error: 'Invalid OTP' });
    }

    // OTP is valid - delete it
    otpStorage.delete(email);

    res.status(200).json({ 
      success: true,
      message: 'OTP verified successfully',
      email: email
    });

  } catch (error) {
    console.error('Verify OTP Error:', error);
    res.status(500).json({ 
      error: 'Failed to verify OTP. Please try again.' 
    });
  }
});

// Resend OTP
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }

    // Generate new OTP
    const otp = generateOTP();
    
    // Update storage
    otpStorage.set(email, {
      otp: otp,
      expiresAt: Date.now() + 10 * 60 * 1000
    });

    // Send OTP via email
    await sendOTPEmail(email, otp);

    res.status(200).json({ 
      success: true,
      message: 'OTP resent successfully' 
    });

  } catch (error) {
    console.error('Resend OTP Error:', error);
    res.status(500).json({ 
      error: 'Failed to resend OTP. Please try again.' 
    });
  }
});

module.exports = router;