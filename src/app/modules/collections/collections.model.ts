import mongoose, { Schema } from 'mongoose';
import paginate from '../../common/plugins/paginate';
import { ICollection, ICollectionModel } from './collections.interface';

const CollectionSchema = new Schema<ICollection>(
  {
    code: {
      type: String,
      required: [true, 'Code is required'],
      trim: true,
    },
    color: {
      type: String,
      required: [true, 'Color is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: false,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    mainImage: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

// Middleware to generate slug before saving
CollectionSchema.pre('save', function (next) {
  if (this.isModified('code') || this.isModified('color')) {
    const code = this.code ? this.code.trim().toLowerCase().replace(/\s+/g, '-') : '';
    const color = this.color ? this.color.trim().toLowerCase().replace(/\s+/g, '-') : '';
    // Only set slug if both code and color are provided
    if (code && color) {
      this.slug = `${code}-${color}`;
    } else if (code) {
      this.slug = code;
    } else if (color) {
      this.slug = color;
    }
  }
  next();
});

// add paginate
CollectionSchema.plugin(paginate);

export const CollectionModel = mongoose.model<ICollection, ICollectionModel>(
  'Collection',
  CollectionSchema,
);
