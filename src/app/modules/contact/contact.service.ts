import { ContactMessageModel } from './contact.model';
import { IContactMessage } from './contact.interface';
import { emailService } from '../emailService/emailService';

export type IContactMessageInput = {
  fullName: string;
  email: string;
  phoneNumber: string;
  customerType: string;
  howHearAboutUs: string;
  message: string;
  nearestLocation: string;
};

const createContactMessage = async (
  contactData: IContactMessageInput,
): Promise<IContactMessage> => {
  // Create the contact message in the database
  const contactMessage = await ContactMessageModel.create(contactData);

  // Send email notification to admin
  await emailService.sendCustomerContactMessageEmail(contactData);

  return contactMessage;
};

export { createContactMessage };
