// src/models/Post.js
const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Post title is required"],
      trim: true,
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    content: {
      type: String,
      required: [true, "Post content is required"],
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tags: {
      type: [String],
      default: [],
      set: (tags) => tags.map((t) => t.toLowerCase().trim()),
    },
    state: {
      type: String,
      enum: ["draft", "published"],
      default: "draft",
    },
    like_count: {
      type: Number,
      default: 0,
    },
    comment_count: {
      type: Number,
      default: 0,
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    published_at: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true, // adds createdAt and updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Text index for search
postSchema.index({ title: "text", tags: "text" });
postSchema.index({ author: 1, state: 1 });
postSchema.index({ state: 1, createdAt: -1 });

// Auto-set published_at when state changes to published
postSchema.pre("save", function (next) {
  if (
    this.isModified("state") &&
    this.state === "published" &&
    !this.published_at
  ) {
    this.published_at = new Date();
  }
  next();
});

module.exports = mongoose.model("Post", postSchema);
