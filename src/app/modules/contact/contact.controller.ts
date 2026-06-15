import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { createContactMessage } from './contact.service';

const createContactMessageController = catchAsync(async (req: Request, res: Response) => {
  const contactData = req.body;
  const result = await createContactMessage(contactData);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Contact message sent successfully. We will get back to you soon.',
    data: result,
  });
});

export const ContactController = {
  createContactMessage: createContactMessageController,
};
