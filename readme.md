# J&K Cabinetry - Backend

J&K Cabinetry is a comprehensive wholesale cabinetry management system designed to streamline the ordering, inventory, and customer management processes for premium cabinetry solutions. This backend system provides a robust API for managing users, orders, parts, inventory, and more.

## 🌐 Live URLs

| Service | URL |
|---------|-----|
| **This app** (REST API) | [https://api.jkcabinetryct.com/](https://api.jkcabinetryct.com/) |
| API documentation | [https://api.jkcabinetryct.com/api/v1/docs](https://api.jkcabinetryct.com/api/v1/docs) |
| Customer frontend | [https://jkcabinetryct.com/](https://jkcabinetryct.com/) |
| Admin dashboard | [https://dashboard.jkcabinetryct.com/](https://dashboard.jkcabinetryct.com/) |

## 🚀 Features

### User Management
- User registration and authentication
- Role-based access control (Admin, Supporting Admin, User)
- Email verification and password reset
- User profile management

### Order Management
- Order creation and tracking
- Order status updates (pending, confirmed, processing, shipped, delivered, cancelled)
- Detailed order history
- Payment processing integration

### Parts & Inventory Management
- Comprehensive parts catalog with detailed information
- Stock item and title management
- Price management (wholesale, contractor, with 10% markup)
- Assembly price tracking
- Image management for parts

### Email Notifications
- Automated email notifications for various events
- User registration confirmations
- Order confirmations and status updates
- Admin notifications for new registrations and orders
- Password reset and verification emails

### Admin Panel
- User management and verification
- Order management and status updates
- Parts and inventory management
- Comprehensive reporting and analytics

## 🛠️ Technology Stack

### Backend
- **Node.js** - JavaScript runtime environment
- **Express.js** - Web application framework
- **TypeScript** - Type-safe JavaScript superset
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling

### Authentication & Security
- **JWT** - JSON Web Token authentication
- **bcrypt** - Password hashing
- **Zod** - Schema validation
- **Helmet** - Security middleware
- **CORS** - Cross-Origin Resource Sharing
- **Rate Limiting** - API protection

### File Handling & Storage
- **Multer** - File upload handling
- **AWS S3** - Cloud storage for images
- **Cloudinary** - Image management

### Payment & Communication
- **Stripe** - Payment processing
- **Nodemailer** - Email service
- **Twilio** - SMS notifications (optional)

### Development & Monitoring
- **Winston** - Logging with daily rotation
- **Morgan** - HTTP request logging
- **ESLint** - Code linting
- **Prettier** - Code formatting

## 📋 Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or cloud instance)
- AWS S3 account (for file storage)
- SMTP service (for email notifications)

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/reazulislamreaz/jk-cabinetryct-backend.git
   cd jk-cabinetryct-backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory with the following variables:
   ```env
   # Application Environment
   NODE_ENV=development
   PORT=9879

   # Database Configuration
   MONGODB_URL=mongodb://localhost:27017/j&k-cabinetry

   # JWT Configuration
   JWT_ACCESS_SECRET=your-very-secure-jwt-secret-key
   JWT_REFRESH_SECRET=your-very-secure-jwt-refresh-secret-key
   JWT_ACCESS_EXPIRATION_TIME=5d
   JWT_REFRESH_EXPIRATION_TIME=365d

   # Token Configuration
   TOKEN_SECRET=your-token-secret
   VERIFY_EMAIL_TOKEN_EXPIRATION_TIME=30m
   RESET_PASSWORD_TOKEN_EXPIRATION_TIME=30m

   # OTP Configuration
   OTP_EXPIRATION_TIME=30
   MAX_OTP_ATTEMPTS=5
   ATTEMPT_WINDOW_MINUTES=10

   # SMTP Email Configuration
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USERNAME=your-email@gmail.com
   SMTP_PASSWORD=your-app-password
   EMAIL_FROM=your-email@gmail.com

   # Client URL
   CLIENT_URL=http://localhost:3000

   # Backend IP
   BACKEND_IP=localhost

   # AWS S3 Configuration
   AWS_ACCESS_KEY_ID=your-aws-access-key
   AWS_SECRET_ACCESS_KEY=your-aws-secret-key
   AWS_REGION=us-east-1
   AWS_S3_BUCKET_NAME=your-bucket-name

   # Stripe Configuration (if needed)
   STRIPE_SECRET_KEY=your-stripe-secret-key
   STRIPE_WEBHOOK_SECRET=your-stripe-webhook-secret

   # Google Maps API (if needed)
   GOOGLE_MAPS_API_KEY=your-google-maps-api-key
   ```

4. **Build the application**
   ```bash
   npm run build
   ```

5. **Run the development server**
   ```bash
   npm run dev
   ```

## 📖 API Documentation

**Live docs:** [https://api.jkcabinetryct.com/api/v1/docs](https://api.jkcabinetryct.com/api/v1/docs)

The API follows RESTful principles and returns JSON responses. All endpoints require proper authentication unless specified otherwise.

### Authentication Endpoints
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - User login
- `POST /api/auth/verify-otp` - Verify OTP for email verification
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token

### User Management Endpoints
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/:id` - Get single user
- `PUT /api/users/:id` - Update user profile
- `DELETE /api/users/:id` - Delete user profile

### Order Management Endpoints
- `GET /api/orders` - Get all orders
- `GET /api/orders/:id` - Get single order
- `POST /api/orders` - Create new order
- `PUT /api/orders/:id` - Update order
- `PUT /api/orders/:id/status` - Update order status
- `DELETE /api/orders/:id` - Delete order

### Parts Management Endpoints
- `GET /api/parts` - Get all parts
- `GET /api/parts/:id` - Get single part
- `POST /api/parts` - Create new part
- `PUT /api/parts/:id` - Update part
- `DELETE /api/parts/:id` - Delete part

## 📧 Email Notifications

The system includes comprehensive email notification functionality:
- New user registration notifications to admins
- Order creation notifications to users and admins
- Order status update notifications
- Payment request notifications
- Account verification and welcome emails
- Password reset notifications

## 🔒 Security Features

- JWT-based authentication with refresh tokens
- Password hashing with bcrypt
- Input validation using Zod
- Rate limiting to prevent abuse
- CORS configuration for secure cross-origin requests
- Helmet middleware for HTTP header security
- Data sanitization to prevent injection attacks

## 📊 Database Models

### User Model
- User authentication and authorization
- Role-based access control
- Profile management

### Order Model
- Order tracking and management
- Status updates and history
- Payment information

### Parts Model
- Detailed part information
- Pricing management
- Inventory tracking

### Stock Item Models
- Organized inventory structure
- Title and category management

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Configuration
Ensure all environment variables are properly configured for production deployment, including:
- Secure JWT secrets
- Production database connection
- Proper SMTP configuration
- AWS S3 credentials
- SSL certificates for HTTPS

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 🐛 Issues

If you encounter any issues, please open an issue in the repository with detailed information about the problem and steps to reproduce.

## 📄 License

This project is licensed under the ISC License.

## 🆘 Support

For support, please contact the development team or open an issue in the repository.