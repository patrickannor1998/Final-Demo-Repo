// A member of teaching staff. Which classes and subjects a teacher takes is recorded in
// TeachingAssignment (one row per class + subject); a class's form teacher is Class.classTeacher.
import mongoose from 'mongoose';
import { Schema, email, model, options, phone, ref } from './shared.js';

const teacherSchema = new Schema({
  staffNo: { type: String, required: [true, 'Staff number is required.'], trim: true, uppercase: true, unique: true },
  title: { type: String, enum: ['Mr.', 'Mrs.', 'Ms.', 'Miss', 'Dr.', 'Rev.', ''], default: '' },
  name: { type: String, required: [true, 'Name is required.'], trim: true, maxlength: 120 },
  gender: { type: String, enum: ['Male', 'Female'] },
  phone: phone(),
  email: email(),
  qualification: { type: String, trim: true }, // e.g. B.Ed. Basic Education
  roleTitle: { type: String, trim: true }, // e.g. "Science Teacher · JHS 1"
  /** Subjects the teacher is qualified to teach (used to suggest assignments). */
  specialisms: [ref('Subject')],
  bio: { type: String, maxlength: 1000 },
  photo: String,
  showOnWebsite: { type: Boolean, default: false },
  status: { type: String, enum: ['Active', 'On leave', 'Left'], default: 'Active' },
  dateJoined: Date,
  user: { ...ref('User'), unique: true, sparse: true },
}, options());

teacherSchema.index({ name: 1 });

/** Class + subject pairs this teacher teaches: populate('assignments'). */
teacherSchema.virtual('assignments', { ref: 'TeachingAssignment', localField: '_id', foreignField: 'teacher' });
/** Classes where this teacher is the form (class) teacher: populate('formClasses'). */
teacherSchema.virtual('formClasses', { ref: 'Class', localField: '_id', foreignField: 'classTeacher' });

/**
 * Everything a teacher may work with in a year: the classes and subjects they are assigned to,
 * plus their form classes (a form teacher can see every subject of that class).
 */
teacherSchema.statics.workload = async function workload(teacherId, year) {
  const TeachingAssignment = mongoose.model('TeachingAssignment');
  const Class = mongoose.model('Class');
  const filter = { teacher: teacherId, active: true, ...(year ? { academicYear: year } : {}) };
  const [pairs, formClasses] = await Promise.all([
    TeachingAssignment.find(filter).populate('class', 'name level').populate('subject', 'name code').lean(),
    Class.find({ classTeacher: teacherId, ...(year ? { academicYear: year } : {}) }).select('name level').lean(),
  ]);
  const classIds = new Set([...pairs.map((p) => String(p.class._id)), ...formClasses.map((c) => String(c._id))]);
  return { pairs, formClasses, classIds: [...classIds] };
};

/** Removing a teacher frees their assignments and form classes instead of leaving broken links. */
teacherSchema.pre('deleteOne', { document: true, query: false }, async function release() {
  await mongoose.model('TeachingAssignment').deleteMany({ teacher: this._id });
  await mongoose.model('Class').updateMany({ classTeacher: this._id }, { $unset: { classTeacher: 1 } });
});

export default model('Teacher', teacherSchema);
