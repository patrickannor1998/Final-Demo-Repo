// A pupil. Every student belongs to exactly one class and has at least one guardian (parent).
import mongoose from 'mongoose';
import { GENDERS, RELATIONSHIPS, Schema, day, model, noDuplicates, options, ref } from './shared.js';

const guardianSchema = new Schema({
  parent: ref('Parent', true, 'Parent'),
  relationship: { type: String, enum: RELATIONSHIPS, default: 'Guardian' },
  isPrimary: { type: Boolean, default: false },
  canPickUp: { type: Boolean, default: true },
}, { _id: false });

const studentSchema = new Schema({
  studentNo: {
    type: String, required: [true, 'Student number is required.'], trim: true, uppercase: true, unique: true,
    match: [/^ST\/\d{4}\/\d{3,}$/, 'Student numbers look like ST/2026/067.'],
  },
  surname: { type: String, required: [true, 'Surname is required.'], trim: true, maxlength: 60 },
  firstName: { type: String, required: [true, 'First name is required.'], trim: true, maxlength: 60 },
  otherNames: { type: String, trim: true, maxlength: 80 },
  dob: day(true, 'Date of birth'),
  gender: { type: String, enum: GENDERS, required: [true, 'Gender is required.'] },
  class: { ...ref('Class', true, 'Class'), index: true },
  guardians: {
    type: [guardianSchema],
    validate: [
      { validator: (g) => g.length > 0, message: 'A student needs at least one parent or guardian.' },
      noDuplicates('parent', 'The same parent is listed twice.'),
    ],
  },
  house: String,
  photo: String,
  medicalNotes: { type: String, maxlength: 1000 },
  allergies: [String],
  admissionDate: { ...day(false), default: Date.now },
  admission: ref('Admission'),
  status: { type: String, enum: ['Active', 'Graduated', 'Transferred', 'Withdrawn', 'Suspended'], default: 'Active' },
  user: { ...ref('User'), unique: true, sparse: true },
}, options());

studentSchema.index({ 'guardians.parent': 1 });
studentSchema.index({ class: 1, surname: 1, firstName: 1 });

studentSchema.virtual('name').get(function name() {
  return [this.firstName, this.otherNames, this.surname].filter(Boolean).join(' ');
});

/** Exactly one primary guardian: the first one unless another is marked. */
studentSchema.pre('validate', function primaryGuardian(next) {
  if (this.guardians?.length) {
    const firstPrimary = this.guardians.findIndex((g) => g.isPrimary);
    this.guardians.forEach((g, i) => { g.isPrimary = i === (firstPrimary === -1 ? 0 : firstPrimary); });
  }
  next();
});

/** Deleting a student removes their attendance, results and submissions. */
studentSchema.pre('deleteOne', { document: true, query: false }, async function cascade() {
  const names = ['Attendance', 'Result', 'Submission'].filter((n) => mongoose.modelNames().includes(n));
  await Promise.all(names.map((n) => mongoose.model(n).deleteMany({ student: this._id })));
});

export default model('Student', studentSchema);
