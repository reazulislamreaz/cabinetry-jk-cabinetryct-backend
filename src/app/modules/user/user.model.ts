import { Schema, model } from 'mongoose';
import bcrypt from 'bcrypt';
import {
  IUserModel,
  IUser,
  UserRole,
  UserStatus,
  BusinessType,
} from './user.interface';
import paginate from '../../common/plugins/paginate';

const UserSchema: Schema = new Schema<IUser>(
  {
    firstName: {
      type: String,
      trim: true,
    },
    lastName: {
      type: String,
      trim: true,
    },

    profileImage: {
      type: String,
      default:
        'https://jk-cabinetry.s3.us-east-1.amazonaws.com/common/user.jpg',
    },
    companyName: {
      type: String,
      trim: true,
    },
    companyWebsite: {
      type: String,
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    address: {
      type: String,
      trim: true,
    },
    addressLine2: {
      type: String,
      trim: true,
    },
    country: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    zipCode: {
      type: String,
      trim: true,
    },
    businessDocument: {
      type: String,
    },
    salesTaxExemption: {
      type: String,
    },
    businessType: {
      type: String,
      enum: {
        values: Object.values(BusinessType),
        message: `Business type must be one of: ${Object.values(
          BusinessType,
        ).join(', ')}`,
      },
    },
    perMonthSpend: {
      type: Number,
    },
    closestLocation: {
      type: String,
    },
    howHearAboutUs: {
      type: String,
    },
    email: {
      type: String,
      unique: true,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false, // Don't return password in queries by default
    },
    role: {
      type: String,
      enum: {
        values: Object.values(UserRole),
        message:
          'Role must be one of: super_admin, supporting_admin, admin, user',
      },
      default: UserRole.User,
    },
    status: {
      type: String,
      enum: {
        values: Object.values(UserStatus),
        message:
          'Status must be one of: verified, unverified, blocked, delete, banned',
      },
      default: UserStatus.Verified,
    },

    isResetPassword: {
      type: Boolean,
      default: false,
    },
    lastPasswordChange: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

//add paginate
UserSchema.plugin(paginate);

// Ensure indexes are created
UserSchema.index({ role: 1 });

// Pre-save middleware to hash password
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const saltRounds = 12;
  this.password = await bcrypt.hash(this.password as string, saltRounds);
  // Update last password change date
  if (this.isNew || this.isModified('password')) {
    this.lastPasswordChange = new Date();
  }
  next();
});

// Method to compare password
UserSchema.methods.comparePassword = async function (
  candidatePassword: string,
): Promise<boolean> {
  const user = this as IUser;
  return await bcrypt.compare(candidatePassword, user.password);
};

// Method to check if login attempts exceeded
UserSchema.methods.isLocked = function (): boolean {
  return !!(this.lockUntil && this.lockUntil > Date.now());
};

// Method to increment login attempts
UserSchema.methods.incLoginAttempts = async function (): Promise<void> {
  // Check if we have a previous lock that has expired
  if (this.lockUntil && this.lockUntil < Date.now()) {
    // If previous lock has expired, reset attempts and lockUntil
    this.loginAttempts = 1;
    this.lockUntil = undefined;
  } else {
    // Increment attempts
    this.loginAttempts += 1;

    // If attempts exceed threshold, lock the account for 30 minutes
    if (this.loginAttempts >= 5) {
      // Lock for 30 minutes (30 * 60 * 1000 ms)
      const lockDuration = 30 * 60 * 1000;
      this.lockUntil = new Date(Date.now() + lockDuration);
    }
  }
  await this.save();
};

// Method to reset login attempts
UserSchema.methods.resetLoginAttempts = async function (): Promise<void> {
  if (this.loginAttempts !== 0) {
    this.loginAttempts = 0;
    this.lockUntil = undefined;
    await this.save();
  }
};

// Method to update last login
UserSchema.methods.updateLastLogin = async function (): Promise<void> {
  this.lastLogin = new Date();
  await this.save();
};

const User = model<IUser, IUserModel>('User', UserSchema);

export default User;
