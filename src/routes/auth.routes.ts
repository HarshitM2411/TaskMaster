import { Router } from 'express';
import { registerHandler, loginHandler, logoutHandler } from '../controllers/auth.controller';
import { validate } from '../middleware/validate';
import { registerSchema, loginSchema } from '../validation/auth.schema';

const router = Router();

router.post('/register', validate(registerSchema), registerHandler);
router.post('/login', validate(loginSchema), loginHandler);
router.post('/logout', logoutHandler);

export default router;
