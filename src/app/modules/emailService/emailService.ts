/* eslint-disable @typescript-eslint/no-explicit-any */
import { Types } from 'mongoose';
import colors from 'colors';
import nodemailer from 'nodemailer';
import { ISendEmail } from '../../../types/sendEmail.types';
import { errorLogger, logger } from '../../../logger';
import { config } from '../../config';
import { UserRole } from '../user/user.interface';
import { IShippingAddress } from '../order/order.interface';
import { IContactMessageInput } from '../contact/contact.service';

// Create Nodemailer transporter
const transporter = nodemailer.createTransport({
  host: config.smtp.host,
  port: Number(config.smtp.port),
  secure: false,
  pool: true,
  auth: {
    user: config.smtp.username,
    pass: config.smtp.password,
  },
});

// Verify connection (skip in test env)
if (config.environment !== 'test') {
  transporter
    .verify()
    .then(() => logger.info(colors.cyan('Connected to email server')))
    .catch(() =>
      logger.warn(
        'Unable to connect to email server. Check your SMTP configuration in .env',
      ),
    );
}

// Main send email function
const sendEmail = async (values: ISendEmail) => {
  try {
    const info = await transporter.sendMail({
      from: `"J&K Cabinetry" <${config.smtp.emailFrom}>`,
      to: values.to,
      subject: values.subject,
      html: values.html,
      headers: {
        'X-Priority': '1',
        Importance: 'high',
      },
    });
    logger.info('Email sent successfully', info.messageId);
  } catch (error) {
    errorLogger.error('Failed to send email', error);
  }
};

const generateProfessionalEmailTemplate = (
  content: string,
  options: { title: string; preheader?: string },
): string => {
  const { title, preheader = '' } = options;

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { margin: 0; padding: 0; background-color: #f4f4f4; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #333333; line-height: 1.6; }
    table { border-collapse: collapse; }
    .container { max-width: 600px; margin: 30px auto;  background-color: #f9f9f9; border: 2px solid #e0e0e0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
    .logo { text-align: center; padding: 20px; border-bottom: 1px solid #eeeeee; }
    .logo img { max-width: 120px; height: auto; }
    .content { padding: 40px; font-size: 15px; }
    .content h2 { color: #721011; font-size: 22px; margin: 0 0 20px 0; font-weight: 600; }
    .content p { margin: 0 0 16px; }
    .otp-code {
      font-family: 'Courier New', Courier, monospace;
      font-size: 32px;
      font-weight: bold;
      letter-spacing: 8px;
      color: #721011;
      text-align: center;
      padding: 20px;
      background: #f8f8f8;
      border: 2px dashed #cccccc;
      border-radius: 6px;
      margin: 24px 0;
    }
    .highlight-box {
      background-color: #f9f9f9;
      border-left: 4px solid #721011;
      padding: 20px;
      margin: 24px 0;
      border-radius: 0 4px 4px 0;
    }
    .credentials-table {
      width: 100%;
      border: 1px solid #d0d0d0;
      border-radius: 4px;
      overflow: hidden;
      margin: 24px 0;
      font-size: 15px;
    }
    .credentials-table td {
      padding: 12px 16px;
      border-bottom: 1px solid #e5e5e5;
    }
    .credentials-table td:first-child {
      background-color: #f5f5f5;
      font-weight: 600;
      width: 35%;
    }
    .footer {
      background-color: #f9f9f9;
      padding: 30px 40px;
      text-align: center;
      font-size: 13px;
      color: #666666;
      border-top: 1px solid #eeeeee;
    }
    .footer a { color: #721011; text-decoration: none; }
    .footer a:hover { text-decoration: underline; }
    @media (max-width: 600px) {
      .container { margin: 10px !important; border-radius: 0; }
      .header, .content, .logo, .footer { padding: 20px !important; }
      .otp-code { font-size: 28px !important; letter-spacing: 5px !important; }
    }
  </style>
</head>
<body>
  ${
    preheader
      ? `<div style="display:none;font-size:1px;color:#f4f4f4;line-height:1px;max-height:0;overflow:hidden;">${preheader}</div>`
      : ''
  }

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center">
        <table class="container" role="presentation">
          <!-- Logo -->
          <tr>
            <td class="logo">
              <img src="https://jk-cabinetry.s3.us-east-1.amazonaws.com/jk-logo.png" alt="J&K Cabinetry" />
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td class="content">
              ${content}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td class="footer">
              <p style="margin: 0 0 8px;">
                <strong>J&K Cabinetry</strong><br>
                325 SUB WAY STE 160, Milford CT 06461 <br>
                Contact Us: <a href="tel:475 441-0119">475-441-0119</a> |
                Email: <a href="mailto:sales@jkcabinetryct.com">sales@jkcabinetryct.com</a>
              </p>
              <p style="margin: 20px 0 0; color: #999999;">
                © ${new Date().getFullYear()} J&K Cabinetry. All rights reserved.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
};

// Helper Components
const generateOTPSection = (otp: string, minutes: number = 30) => `
  <p>Please enter the following verification code to proceed:</p>
  <div class="otp-code">${otp}</div>
  <p>This code will expire in ${minutes} minutes.</p>
`;

const generateHighlightBox = (html: string) => `
  <div class="highlight-box">${html}</div>
`;

const generateCredentialsTable = (
  email: string,
  password: string,
  role?: string,
) => `
  <table class="credentials-table" role="presentation">
    <tr>
      <td>Email Address</td>
      <td>${email}</td>
    </tr>
    <tr>
      <td>Temporary Password</td>
      <td>${password}</td>
    </tr>
    ${
      role
        ? `
    <tr>
      <td>Assigned Role</td>
      <td>${role}</td>
    </tr>`
        : ''
    }
  </table>
`;

// auth related emails
const sendVerificationEmail = async (to: string, otp: string) => {
  const content = `
    <h2>Email Address Verification Required</h2>
    <p>Thank you for registering with J&K Cabinetry.</p>
    <p>To complete your account setup, please verify your email address using the code below:</p>
    ${generateOTPSection(otp)}
    ${generateHighlightBox(
      '<p><strong>Security Notice:</strong> If you did not initiate this registration, please ignore this message.</p>',
    )}
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'Verify Your Email Address',
    preheader: `Verification code: ${otp}`,
  });

  await sendEmail({ to, subject: 'Verify Your Email Address', html });
};

const sendResetPasswordEmail = async (to: string, otp: string) => {
  const content = `
    <h2>Password Reset Request</h2>
    <p>We received a request to reset the password for your J&K Cabinetry account.</p>
    <p>Please use the code below to proceed with resetting your password:</p>
    ${generateOTPSection(otp, 30)}
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'Password Reset Request',
    preheader: `Password reset code: ${otp}`,
  });

  await sendEmail({ to, subject: 'Password Reset Request', html });
};

const sendLoginVerificationEmail = async (to: string, otp: string) => {
  const content = `
    <h2>Login Attempt Detected</h2>
    <p>A login attempt was made to your J&K Cabinetry account.</p>
    <p>For security, please verify your identity using the code below:</p>
    ${generateOTPSection(otp, 10)}
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'Login Verification Required',
    preheader: `Login code: ${otp}`,
  });

  await sendEmail({ to, subject: 'Login Verification Required', html });
};

const sendRegisterAccountRequest = async (to: string, userName: string) => {
  const content = `
    <h2>Registration Submission</h2>
    <p>Dear ${userName},</p>
    <p>Thank you for your interest in becoming a wholesale partner with J&K Cabinetry.</p>
    ${generateHighlightBox(`
      <p><strong>Account Under Review</strong></p>
      <p>As a premium wholesale supplier, all new accounts require manual approval. This process typically takes less than 24 hours.</p>
      <p>You will receive a follow-up email once your account has been approved and activated.</p>
    `)}
    <p>We appreciate your patience and look forward to serving you.</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'Registration Received – Awaiting Approval',
    preheader: 'Your wholesale account is being reviewed',
  });

  await sendEmail({
    to,
    subject: 'Registration Received – Awaiting Approval',
    html,
  });
};

const sendWelcomeEmail = async (to: string, userName: string) => {
  const content = `
    <h2>Welcome to J&K Cabinetry</h2>
    <p>Dear ${userName},</p>
    <p>Congratulations! Your wholesale account has been approved and is now active.</p>
    <p>You now have full access to:</p>
    <ul style="margin: 16px 0; padding-left: 20px;">
      <li>Our complete premium cabinetry catalog</li>
      <li>Exclusive wholesale pricing</li>
      <li>Online ordering and order tracking</li>
      <li>Dedicated account support</li>
    </ul>
    <p>We look forward to a successful partnership.</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'Welcome! Your Account is Now Active',
    preheader: 'Your J&K Cabinetry wholesale account has been approved',
  });

  await sendEmail({ to, subject: 'Welcome! Your Account is Now Active', html });
};

// admin related emails
const sendAdminCreationEmail = async (
  to: string,
  role: string,
  password: string,
  message?: string,
) => {
  const content = `
    <h2>${
      role === UserRole.Admin ? 'Admin' : 'Supporting Admin'
    } Account Created</h2>
    <p>An administrator account has been created for you with the following credentials:</p>
    ${generateCredentialsTable(to, password, role)}
    ${message ? `<p>${message}</p>` : ''}
    <p>You now have access to the J&K Cabinetry administration panel.</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: `${role} Account Created`,
    preheader: `Your ${role} credentials are ready`,
  });

  await sendEmail({ to, subject: `${role} Account Created`, html });
};

const sendCustomerContactMessageEmail = async (
  payload: IContactMessageInput,
) => {
  const adminEmail = config.smtp.emailFrom;

  const content = `
    <h2>New Contact Message</h2>
    <p>A customer has submitted a contact form:</p>
    ${generateHighlightBox(`
      <p><strong>Full Name:</strong> ${payload.fullName}<br>
      <strong>Email:</strong> ${payload.email}<br>
      <strong>Phone Number:</strong> ${payload.phoneNumber}<br>
      <strong>Customer Type:</strong> ${payload.customerType}<br>
      <strong>How Did They Hear About Us:</strong> ${payload.howHearAboutUs}<br>
      <strong>Nearest Location:</strong> ${payload.nearestLocation}<br>
      <strong>Date:</strong> ${new Date().toLocaleString()}</p>
    `)}

    <p><strong>Message:</strong></p>
    <div style="background:#f5f5f5; padding:16px; border-radius:4px; margin:16px 0;">
      ${payload.message.replace(/\n/g, '<br>')}
    </div>
    <p>Please follow up with the customer at your earliest convenience.</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'New Contact Message',
    preheader: `Contact message from ${payload.fullName}`,
  });

  await sendEmail({
    to: adminEmail,
    subject: `Contact Message – ${payload.fullName}`,
    html,
  });
};

const sendRejectAccountEmail = async (to: string, userName: string) => {
  const content = `
    <h2>Account Registration Update</h2>
    <p>Dear ${userName},</p>
    <p>Thank you for your interest in J&K Cabinetry wholesale services.</p>
    ${generateHighlightBox(`
      <p><strong>Registration Status: Not Approved</strong></p>
      <p>After reviewing your application, we regret to inform you that we are unable to approve your wholesale account at this time.</p>
    `)}
    <p>This could be due to various reasons including incomplete business documentation or not meeting our wholesale partnership requirements.</p>
    <p>If you believe this decision was made in error or would like more information, please contact our support team at <a href="mailto:sales@jkcabinetryct.com">sales@jkcabinetryct.com</a>.</p>
    <p>We appreciate your understanding and wish you the best.</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'Account Registration Update',
    preheader: 'Your J&K Cabinetry account registration update',
  });

  await sendEmail({
    to,
    subject: 'Account Registration Update – J&K Cabinetry',
    html,
  });
};

const sendAdminUserRegistrationNotification = async (
  adminEmail: string,
  userData: {
    firstName: string;
    lastName: string;
    email: string;
    phone?: string;
  },
) => {
  const content = `
    <h2>New User Registration</h2>
    <p>A new user has registered on the J&K Cabinetry platform.</p>
    ${generateHighlightBox(`
      <p><strong>New User Information:</strong></p>
      <p><strong>Name:</strong> ${userData.firstName} ${userData.lastName}</p>
      <p><strong>Email:</strong> ${userData.email}</p>
      ${
        userData.phone ? `<p><strong>Phone:</strong> ${userData.phone}</p>` : ''
      }
      <p><strong>Registration Date:</strong> ${new Date().toLocaleString()}</p>
    `)}
    <p>Please review this user's account and verify or reject as necessary.</p>
    <p>You can manage user accounts in the admin panel.</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'New User Registration – Please Review',
    preheader: `New user ${userData.firstName} ${userData.lastName} has registered`,
  });

  await sendEmail({
    to: adminEmail,
    subject: `New User Registration – ${userData.firstName} ${userData.lastName}`,
    html,
  });
};

// order related emails
interface IOrderEmailData {
  orderNumber: string;
  userName: string;
  items: {
    partsId: Types.ObjectId | string;
    quantity: number;
    totalPrice: number;
    partDetails?: {
      title: string;
      code: string;
      price: {
        wholesale: number;
        wholesaleWithTenPercent: number;
        contractor: number;
      };
      assemblyPrice: number;
    };
  }[];
  subtotal: number;
  totalPrice: number;
  shippingAddress?: {
    firstName: string;
    lastName: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
}

const generateOrderItemsTable = (
  items: IOrderEmailData['items'],
  subtotal: number,
  totalPrice: number,
) => `
  <table style="width:100%; border-collapse:collapse; margin:20px 0;">
    <thead>
      <tr style="background-color:#721011; color:white;">
        <th style="padding:12px; text-align:left; border:1px solid #ddd;">Item</th>
        <th style="padding:12px; text-align:left; border:1px solid #ddd;">Code</th>
        <th style="padding:12px; text-align:center; border:1px solid #ddd;">Qty</th>
        <th style="padding:12px; text-align:right; border:1px solid #ddd;">Unit Price</th>
        <th style="padding:12px; text-align:right; border:1px solid #ddd;">Assembly</th>
        <th style="padding:12px; text-align:right; border:1px solid #ddd;">Total</th>
      </tr>
    </thead>
    <tbody>
      ${items
        .map((item) => {
          const partDetails = item.partDetails;
          const unitPrice = partDetails ? partDetails.price.wholesale : 0;
          const assemblyPrice = partDetails ? partDetails.assemblyPrice : 0;
          return `
        <tr>
          <td style="padding:12px; border:1px solid #ddd;">${
            partDetails ? partDetails.title : item.partsId
          }</td>
          <td style="padding:12px; border:1px solid #ddd;">${
            partDetails ? partDetails.code : 'N/A'
          }</td>
          <td style="padding:12px; text-align:center; border:1px solid #ddd;">${
            item.quantity
          }</td>
          <td style="padding:12px; text-align:right; border:1px solid #ddd;">$${unitPrice.toFixed(
            2,
          )}</td>
          <td style="padding:12px; text-align:right; border:1px solid #ddd;">$${assemblyPrice.toFixed(
            2,
          )}</td>
          <td style="padding:12px; text-align:right; border:1px solid #ddd;">$${item.totalPrice.toFixed(
            2,
          )}</td>
        </tr>
      `;
        })
        .join('')}
      <tr style="background-color:#f9f9f9;">
        <td colspan="5" style="padding:12px; border:1px solid #ddd; text-align:right;"><strong>Subtotal:</strong></td>
        <td style="padding:12px; text-align:right; border:1px solid #ddd;">$${subtotal.toFixed(
          2,
        )}</td>
      </tr>
      <tr style="background-color:#721011; color:white;">
        <td colspan="5" style="padding:12px; border:1px solid #ddd; text-align:right;"><strong>Total:</strong></td>
        <td style="padding:12px; text-align:right; border:1px solid #ddd;"><strong>$${totalPrice.toFixed(
          2,
        )}</strong></td>
      </tr>
    </tbody>
  </table>
`;

const generateShippingAddressBlock = (
  address: IOrderEmailData['shippingAddress'],
) => {
  if (!address) return '';
  return `
    <div style="background-color:#f9f9f9; padding:16px; border-radius:4px; margin:16px 0;">
      <p style="margin:0 0 8px;"><strong>Shipping Address:</strong></p>
      <p style="margin:0;">
        ${address.firstName} ${address.lastName}<br>
        ${address.address}<br>
        ${address.city}, ${address.state} ${address.zipCode}<br>
        ${address.country}
      </p>
    </div>
  `;
};

const sendOrderCreateEmail = async (to: string, orderData: IOrderEmailData) => {
  const content = `
    <h2>Order Placed</h2>
    <p>Dear ${orderData.userName},</p>
    <p>Thank you for your order! Your order has been successfully placed.</p>
    ${generateHighlightBox(`
      <p><strong>Order Number:</strong> ${orderData.orderNumber}</p>
      <p><strong>Order Date:</strong> ${new Date().toLocaleDateString()}</p>
    `)}
    <p><strong>Order Details:</strong></p>
    ${generateOrderItemsTable(
      orderData.items,
      orderData.subtotal,
      orderData.totalPrice,
    )}
    ${generateShippingAddressBlock(orderData.shippingAddress)}
    <p>We will notify you when your order status is updated.</p>
    <p>Thank you for choosing J&K Cabinetry!</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'Order Confirmation',
    preheader: `Order ${orderData.orderNumber} has been placed`,
  });

  await sendEmail({
    to,
    subject: `Order Confirmation – ${orderData.orderNumber}`,
    html,
  });
};

const sendOrderUpdateEmail = async (
  to: string,
  orderNumber: string,
  userName: string,
  status: string,
  statusMessage?: string,
) => {
  const statusMessages: Record<string, string> = {
    confirmed: 'Your order has been confirmed and is being prepared.',
    processing: 'Your order is now being processed.',
    shipped: 'Great news! Your order has been shipped and is on its way.',
    delivered: 'Your order has been delivered. Thank you for your business!',
    cancelled: 'Your order has been cancelled.',
  };

  const message =
    statusMessage ||
    statusMessages[status] ||
    `Your order status has been updated to: ${status}`;

  const content = `
    <h2>Order Status Update</h2>
    <p>Dear ${userName},</p>
    ${generateHighlightBox(`
      <p><strong>Order Number:</strong> ${orderNumber}</p>
      <p><strong>New Status:</strong> ${
        status.charAt(0).toUpperCase() + status.slice(1)
      }</p>
    `)}
    <p>${message}</p>
    <p>If you have any questions about your order, please don't hesitate to contact us.</p>
    <p>Thank you for choosing J&K Cabinetry!</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: 'Order Status Update',
    preheader: `Order ${orderNumber} status: ${status}`,
  });

  await sendEmail({
    to,
    subject: `Order Update – ${orderNumber}`,
    html,
  });
};

const sendPaymentNotificationEmail = async (
  to: string,
  orderNumber: string,
  userName: string,
  payableAmount: number,
  paymentLink: string,
) => {
  const content = `
    <h2>Payment Required for Order #${orderNumber}</h2>
    <p>Dear ${userName},</p>
    <p>Your order requires payment before processing. Please complete the payment using the link below:</p>
    ${generateHighlightBox(`
      <p><strong>Order Number:</strong> ${orderNumber}</p>
      <p><strong>Amount Due:</strong> $${payableAmount.toFixed(2)}</p>
      <p><strong>Payment Link:</strong> <a href="${paymentLink}" style="color:#721011; font-weight:bold;">Click here to pay now</a></p>
    `)}
    <p><strong>Payment Instructions:</strong></p>
    <ul style="margin: 16px 0; padding-left: 20px;">
      <li>Click the payment link above to proceed to the secure payment page</li>
      <li>Follow the instructions to complete your payment</li>
      <li>Payment must be completed within 48 hours of this notification</li>
    </ul>
    <p>Once payment is received, your order will be processed immediately.</p>
    <p>If you have any questions about this payment request, please contact our support team.</p>
    <p>Thank you for choosing J&K Cabinetry!</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: `Payment Required for Order #${orderNumber}`,
    preheader: `Amount due: $${payableAmount.toFixed(
      2,
    )} for order #${orderNumber}`,
  });

  await sendEmail({
    to,
    subject: `Payment Required for Order #${orderNumber}`,
    html,
  });
};

const sendAdminOrderNotification = async (
  adminEmail: string,
  orderData: {
    orderNumber: string;
    userName: string;
    userEmail: string;
    items: {
      partsId: Types.ObjectId | string;
      quantity: number;
      totalPrice: number;
      partDetails?: any;
    }[];
    subtotal: number;
    totalPrice: number;
    shippingAddress?: IShippingAddress;
  },
) => {
  const content = `
    <h2>New Order Created</h2>
    <p>A new order has been placed on the J&K Cabinetry platform.</p>
    ${generateHighlightBox(`
      <p><strong>Order Information:</strong></p>
      <p><strong>Order Number:</strong> ${orderData.orderNumber}</p>
      <p><strong>Customer Name:</strong> ${orderData.userName}</p>
      <p><strong>Customer Email:</strong> ${orderData.userEmail}</p>
      <p><strong>Order Date:</strong> ${new Date().toLocaleString()}</p>
      <p><strong>Order Total:</strong> $${orderData.totalPrice.toFixed(2)}</p>
    `)}
    <p><strong>Order Items:</strong></p>
    ${generateOrderItemsTable(
      orderData?.items || [],
      orderData.subtotal,
      orderData.totalPrice,
    )}
    ${
      orderData.shippingAddress
        ? generateShippingAddressBlock(orderData.shippingAddress)
        : ''
    }
    <p>Please review this order in the admin panel and update the status as needed.</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: `New Order #${orderData.orderNumber} – Please Review`,
    preheader: `New order from ${orderData.userName} - ${orderData.orderNumber}`,
  });

  await sendEmail({
    to: adminEmail,
    subject: `New Order #${orderData.orderNumber} – ${orderData.userName}`,
    html,
  });
};

const sendAdminOrderStatusUpdateNotification = async (
  adminEmail: string,
  orderData: {
    orderNumber: string;
    userName: string;
    userEmail: string;
    status: string;
    oldStatus?: string;
  },
) => {
  const content = `
    <h2>Order Status Updated</h2>
    <p>The status of an order has been updated on the J&K Cabinetry platform.</p>
    ${generateHighlightBox(`
      <p><strong>Order Information:</strong></p>
      <p><strong>Order Number:</strong> ${orderData.orderNumber}</p>
      <p><strong>Customer Name:</strong> ${orderData.userName}</p>
      <p><strong>Customer Email:</strong> ${orderData.userEmail}</p>
      <p><strong>Previous Status:</strong> ${orderData.oldStatus || 'N/A'}</p>
      <p><strong>New Status:</strong> ${orderData.status}</p>
      <p><strong>Update Date:</strong> ${new Date().toLocaleString()}</p>
    `)}
    <p>Please review this order in the admin panel as needed.</p>
  `;

  const html = generateProfessionalEmailTemplate(content, {
    title: `Order #${orderData.orderNumber} Status Updated – ${orderData.status}`,
    preheader: `Order ${orderData.orderNumber} status changed to ${orderData.status}`,
  });

  await sendEmail({
    to: adminEmail,
    subject: `Order #${orderData.orderNumber} Status Updated – ${orderData.status}`,
    html,
  });
};

// Export all functions
export const emailService = {
  sendEmail,
  sendVerificationEmail,
  sendResetPasswordEmail,
  sendLoginVerificationEmail,
  sendRegisterAccountRequest,
  sendWelcomeEmail,
  sendAdminCreationEmail,
  sendCustomerContactMessageEmail,
  sendRejectAccountEmail,
  sendOrderCreateEmail,
  sendOrderUpdateEmail,
  sendPaymentNotificationEmail,
  sendAdminUserRegistrationNotification,
  sendAdminOrderNotification,
  sendAdminOrderStatusUpdateNotification,
};
