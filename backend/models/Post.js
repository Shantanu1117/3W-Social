import mongoose from 'mongoose';

const likeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    username: {
      type: String,
      required: true,
      trim: true
    },
    likedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    _id: false,
    versionKey: false
  }
);

const replySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    username: {
      type: String,
      required: true,
      trim: true
    },
    displayName: {
      type: String,
      trim: true,
      default: ''
    },
    avatar: {
      type: String,
      trim: true,
      default: ''
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    versionKey: false
  }
);

const commentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    username: {
      type: String,
      required: true,
      trim: true
    },
    displayName: {
      type: String,
      trim: true,
      default: ''
    },
    avatar: {
      type: String,
      trim: true,
      default: ''
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500
    },
    replies: {
      type: [replySchema],
      default: []
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    versionKey: false
  }
);

const pollOptionSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    votes: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: []
    }
  },
  {
    versionKey: false
  }
);

const pollSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      trim: true,
      maxlength: 200,
      default: ''
    },
    options: {
      type: [pollOptionSchema],
      default: []
    },
    expiresAt: {
      type: Date,
      default: null
    }
  },
  {
    _id: false,
    versionKey: false
  }
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    text: {
      type: String,
      trim: true,
      default: '',
      maxlength: 2000
    },
    imageUrl: {
      type: String,
      trim: true,
      default: ''
    },
    imagePublicId: {
      type: String,
      trim: true,
      default: ''
    },
    mediaType: {
      type: String,
      enum: ['', 'image', 'video'],
      default: ''
    },
    linkUrl: {
      type: String,
      trim: true,
      default: ''
    },
    feeling: {
      type: String,
      trim: true,
      maxlength: 40,
      default: ''
    },
    hashtags: {
      type: [{ type: String, lowercase: true, trim: true }],
      default: []
    },
    poll: {
      type: pollSchema,
      default: null
    },
    visibility: {
      type: String,
      enum: ['public', 'followers'],
      default: 'public'
    },
    sharesCount: {
      type: Number,
      default: 0
    },
    likes: {
      type: [likeSchema],
      default: []
    },
    comments: {
      type: [commentSchema],
      default: []
    }
  },
  {
    collection: 'posts',
    timestamps: true,
    versionKey: false
  }
);

postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ hashtags: 1, createdAt: -1 });
postSchema.index({ 'likes.user': 1 });

export const Post = mongoose.model('Post', postSchema);
