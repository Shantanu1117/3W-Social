import bcrypt from 'bcrypt';
import mongoose from 'mongoose';

const SALT_ROUNDS = 12;

const privacySchema = new mongoose.Schema(
  {
    profileVisibility: {
      type: String,
      enum: ['public', 'followers'],
      default: 'public'
    },
    allowMessages: {
      type: String,
      enum: ['everyone', 'followers'],
      default: 'everyone'
    }
  },
  { _id: false, versionKey: false }
);

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 30
    },
    displayName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: ''
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 120
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false
    },
    avatar: {
      type: String,
      trim: true,
      default: ''
    },
    avatarPublicId: {
      type: String,
      trim: true,
      default: ''
    },
    coverImage: {
      type: String,
      trim: true,
      default: ''
    },
    coverPublicId: {
      type: String,
      trim: true,
      default: ''
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 260,
      default: ''
    },
    location: {
      type: String,
      trim: true,
      maxlength: 80,
      default: ''
    },
    website: {
      type: String,
      trim: true,
      maxlength: 200,
      default: ''
    },
    followers: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: []
    },
    following: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: []
    },
    bookmarks: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
      default: []
    },
    privacy: {
      type: privacySchema,
      default: () => ({})
    }
  },
  {
    collection: 'users',
    timestamps: true,
    versionKey: false
  }
);

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ username: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });
userSchema.index({ followers: 1 });
userSchema.index({ following: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) {
    return;
  }
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

export const User = mongoose.model('User', userSchema);
