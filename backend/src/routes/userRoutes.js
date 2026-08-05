const express = require('express');
const { authenticate, requireRole } = require('../middleware/auth');
const userCtrl = require('../controllers/userController');

const router = express.Router();
router.use(authenticate);
router.use(requireRole('Administrador')); // gestión de usuarios: solo Administrador

router.get('/', userCtrl.list);
router.post('/', userCtrl.create);
router.put('/:id', userCtrl.update);
router.patch('/:id/password', userCtrl.resetPassword);

module.exports = router;
