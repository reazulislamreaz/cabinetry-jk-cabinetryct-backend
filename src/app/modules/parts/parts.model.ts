import mongoose, { Schema } from 'mongoose';
import paginate from '../../common/plugins/paginate';
import { IParts, IPartsModel } from './parts.interface';

function generateSlug(title: string, code: string): string {
  const cleanTitle = title?.trim().toLowerCase().replace(/\s+/g, '-') || '';
  const cleanCode = code?.trim().toLowerCase().replace(/\s+/g, '-') || '';

  if (cleanTitle && cleanCode) {
    return `${cleanTitle}-${cleanCode}`;
  } else if (cleanTitle) {
    return cleanTitle;
  } else if (cleanCode) {
    return cleanCode;
  }
  return 'untitled-part';
}
// Mongoose Schema
const PartsSchema = new Schema<IParts>(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: false,
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Code is required'],
      trim: true,
      maxlength: [50, 'Code cannot exceed 50 characters'],
    },

    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    images: {
      type: [String],
      default: [],
    },
    mainImage: {
      type: String,
      trim: true,
    },
    stockItemId: {
      type: Schema.Types.ObjectId,
      ref: 'StockItem',
      required: [true, 'stockItemId is required'],
    },
    stockItemTitleId: {
      type: Schema.Types.ObjectId,
      ref: 'StockItemTitle',
      required: [true, 'stockItemTitel is required'],
    },
    price: {
      wholesale: {
        type: Number,
        required: [true, 'Wholesale price is required'],
        min: [0, 'Wholesale price cannot be negative'],
      },
      wholesaleWithTenPercent: {
        type: Number,
        required: [true, 'Wholesale with 10% price is required'],
        min: [0, 'Wholesale with 10% price cannot be negative'],
      },
      contractor: {
        type: Number,
        required: [true, 'Contractor price is required'],
        min: [0, 'Contractor price cannot be negative'],
      },
    },
    assemblyPrice: {
      type: Number,
      required: [true, 'Assembly price is required'],
      min: [0, 'Assembly price cannot be negative'],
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
  {
    timestamps: true,
  },
);

// Middleware to generate slug before saving or updating
PartsSchema.pre('save', function (next) {
  if (this.isModified('title') || this.isModified('code')) {
    const title = this.title
      ? this.title.trim().toLowerCase().replace(/\s+/g, '-')
      : '';
    const code = this.code
      ? this.code.trim().toLowerCase().replace(/\s+/g, '-')
      : '';
    if (title && code) {
      this.slug = `${title}-${code}`;
    } else if (title) {
      this.slug = title;
    } else if (code) {
      this.slug = code;
    }
  }
  next();
});

PartsSchema.pre('save', function (next) {
  if (this.isModified('title') || this.isModified('code')) {
    this.slug = generateSlug(this.title, this.code);
  }
  next();
});

PartsSchema.pre('findOneAndUpdate', async function (next) {
  const update = this.getUpdate() as IParts;

  if (update.title || update.code) {
    const docToUpdate = await this.model.findOne(this.getQuery());

    if (!docToUpdate) {
      return next();
    }

    const newTitle = update.title ?? docToUpdate.title;
    const newCode = update.code ?? docToUpdate.code;

    const newSlug = generateSlug(newTitle, newCode);
    this.set({ slug: newSlug });
  }

  next();
});

// Add indexes for better query performance
PartsSchema.index({ isDeleted: 1 });
PartsSchema.index({ stockItemId: 1 });
PartsSchema.index({ stockItemTitleId: 1 });
PartsSchema.index({ createdAt: -1 });

// Add pagination plugin
PartsSchema.plugin(paginate);

export const PartsModel = mongoose.model<IParts, IPartsModel>(
  'Parts',
  PartsSchema,
);
