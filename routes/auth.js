const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');


const authService = require('../services/auth.service');

const authMiddleware = require('../middleware/authMiddleware');


// LOGIN
router.get('/me', authMiddleware, (req, res) => {
  res.json({
    user: req.user
  });
});

router.post('/login', async (req, res) => {
  try {
    const { access_name, password } = req.body;

    // ✅ call service with await
    const users = await authService.findUserByAccessName(access_name);

    // check if user exists
    if (!users || users.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const user = users[0];

    // check password
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // create token
    const token = jwt.sign(
      { id: user.id, access_name: user.access_name },
      process.env.JWT_SECRET || 'SECRET_KEY',
      { expiresIn: '1d' }
    );

      // 🔥 STORE IN HTTPONLY COOKIE
      //#region change it in deployment online
      // secure: true, 
      // sameSite: 'None'
    res.cookie('token', token, {
      httpOnly: true,
      secure: false, // change to true in production (HTTPS on IONOS)
      sameSite: 'Lax',
      maxAge: 24 * 60 * 60 * 1000
    });

    // response
    // res.json({
    //   message: 'Login successful',
    //   token,
    //   user
    // });
     res.json({
      message: 'Login successful',
      user: {
        id: user.id,
        access_name: user.access_name
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    secure: true,
    sameSite: 'Lax'
  });

  res.json({ message: 'Logged out' });
});
module.exports = router;