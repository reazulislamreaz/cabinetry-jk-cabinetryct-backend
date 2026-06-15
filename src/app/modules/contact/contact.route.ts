import express from 'express';
import { ContactController } from './contact.controller';

const router = express.Router();

// Create contact message route - no authentication required
router.post('/', ContactController.createContactMessage);

export const ContactRoutes = router;