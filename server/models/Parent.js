// A parent or guardian. The parent ↔ child link lives on Student.guardians (one source of truth),
// so a parent with several children appears in each child's guardians list.
import mongoose from 'mongoose';
import { Schema, email, model, options, phone, ref } from './shared.js';

const parentSchema = new Schema({
  title: { type: String, enum: ['Mr.', 'Mrs.', 'Ms.', 'Miss', 'Dr.', 'Rev.', ''], default: '' },
  name: { type: String, required: [true, 'Name is required.'], trim: true, maxlength: 120 },
  phone: { ...phone(true), index: true },
  altPhone: phone(),
  email: { ...email(), index: true },
  occupation: { type: String, trim: true },
  address: { type: String, trim: true, maxlength: 200 },
  photo: String,
  user: { ...ref('User'), unique: true, sparse: true },
}, options());

/** The parent's children: populate('children'). */
parentSchema.virtual('children', { ref: 'Student', localField: '_id', foreignField: 'guardians.parent' });

/** Link a child to this parent (idempotent). */
parentSchema.statics.linkStudent = async function linkStudent(parentId, studentId, relationship = 'Guardian') {
  const Student = mongoose.model('Student');
  return Student.updateOne(
    { _id: studentId, 'guardians.parent': { $ne: parentId } },
    { $push: { guardians: { parent: parentId, relationship, isPrimary: false } } },
  );
};

/** Parents not linked to any student (should be none once enrolment is complete). */
parentSchema.statics.withoutChildren = async function withoutChildren() {
  const linked = await mongoose.model('Student').distinct('guardians.parent');
  return this.find({ _id: { $nin: linked } });
};

export default model('Parent', parentSchema);
