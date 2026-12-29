const express = require('express');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middlewares/auth.middleware');
const upload = require('../middlewares/upload.middleware');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', protect, authController.logout);
router.get('/me', protect, authController.getMe);
router.put('/me', protect, authController.updateMe);
router.post('/me/avatar', protect, upload.single('anh_dai_dien'), authController.uploadAvatar);
router.put('/change-password', protect, authController.changePassword);

module.exports = router;
