import mongoose from 'mongoose';

export const ROLES = {
  CITIZEN: 'citizen',
  OFFICER: 'officer',
  ADMIN: 'admin',
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: Object.values(ROLES),
      default: ROLES.CITIZEN,
      index: true,
    },
    departmentId: {
      type: String,
      default: null,
      index: true,
    },
    area: {
      type: String,
      default: 'City Resident',
      trim: true,
    },
    avatarInitials: {
      type: String,
      default: 'CS',
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    departmentId: this.departmentId,
    area: this.area,
    avatarInitials: this.avatarInitials,
    createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', userSchema);
