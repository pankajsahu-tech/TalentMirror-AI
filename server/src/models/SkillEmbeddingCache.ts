import mongoose, { Document, Schema } from 'mongoose';

export interface ISkillEmbeddingCache extends Document {
  skillKey: string;
  embeddingModel: string;
  vector: number[];
  createdAt: Date;
  updatedAt: Date;
}

const skillEmbeddingCacheSchema = new Schema<ISkillEmbeddingCache>(
  {
    skillKey: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    embeddingModel: {
      type: String,
      required: true,
    },
    vector: {
      type: [Number],
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const SkillEmbeddingCache = mongoose.model<ISkillEmbeddingCache>(
  'SkillEmbeddingCache',
  skillEmbeddingCacheSchema
);
