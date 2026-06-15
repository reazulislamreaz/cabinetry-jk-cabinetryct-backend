export interface IContactMessage {
  _id?: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  customerType: string;
  howHearAboutUs: string;
  message: string;
  nearestLocation: string;
  createdAt?: Date;
  updatedAt?: Date;
}