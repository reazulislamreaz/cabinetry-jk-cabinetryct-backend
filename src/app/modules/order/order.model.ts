import mongoose, { Schema } from 'mongoose';
import {
  IOrder,
  IOrderItem,
  IShippingAddress,
  OrderStatus,
  IOrderModel,
  IPaymentDetails,
} from './order.interface';
import paginate from '../../common/plugins/paginate';

// Order Item Schema
const OrderItemSchema = new Schema<IOrderItem>(
  {
    partsId: {
      type: Schema.Types.ObjectId,
      ref: 'Parts',
      required: [true, 'Parts ID is required'],
    },
    isAssemblyPrice: {
      type: Boolean,
      default: false,
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Total price cannot be negative'],
    },
  },
  { _id: false },
);

// Shipping Address Schema
const ShippingAddressSchema = new Schema<IShippingAddress>(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
    },
    companyName: {
      type: String,
      trim: true,
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
    },
    addressLine2: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
    },
    country: {
      type: String,
      required: [true, 'Country is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    zipCode: {
      type: String,
      required: [true, 'Zip code is required'],
      trim: true,
    },
  },
  { _id: false },
);

const PaymentDetailsSchema = new Schema<IPaymentDetails>(
  {
    payableAmount: {
      type: Number,
      required: [true, 'Payable amount is required'],
      min: [0, 'Payable amount cannot be negative'],
    },
    paymentLink: {
      type: String,
      required: [true, 'Payment link is required'],
    },
  },
  {
    _id: false,
  },
);

// Order Schema
const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: {
      type: String,
      required: [true, 'Order number is required'],
      trim: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
    },
    items: {
      type: [OrderItemSchema],
      required: [true, 'Order items are required'],
      validate: {
        validator: function (items: IOrderItem[]) {
          return items && items.length > 0;
        },
        message: 'Order must have at least one item',
      },
    },
    subtotal: {
      type: Number,
      required: [true, 'Subtotal is required'],
      min: [0, 'Subtotal cannot be negative'],
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Total price cannot be negative'],
    },
    shippingAddress: {
      type: ShippingAddressSchema,
    },
    status: {
      type: String,
      enum: Object.values(OrderStatus),
      default: OrderStatus.PENDING,
    },
    notes: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    paymentDetails: {
      type: PaymentDetailsSchema,
    },
    isPaymentLinkSent: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

// Add indexes for better query performance
OrderSchema.index({ userId: 1, isDeleted: 1 });
OrderSchema.index({ status: 1, isDeleted: 1 });
OrderSchema.index({ createdAt: -1 });

// Add pagination plugin
OrderSchema.plugin(paginate);

export const OrderModel = mongoose.model<IOrder, IOrderModel>(
  'Order',
  OrderSchema,
);
