// School office staff who run the admin portal. Permissions decide which admin areas they may use.
import { Schema, email, model, options, phone, ref } from './shared.js';

export const ADMIN_PERMISSIONS = [
  'all', 'students', 'staff', 'academics', 'admissions', 'attendance', 'meals', 'communication', 'website', 'settings',
];

const schoolAdminSchema = new Schema({
  name: { type: String, required: [true, 'Name is required.'], trim: true, maxlength: 120 },
  title: { type: String, enum: ['Mr.', 'Mrs.', 'Ms.', 'Miss', 'Dr.', 'Rev.', ''], default: '' },
  staffNo: { type: String, trim: true, uppercase: true, unique: true, sparse: true },
  position: { type: String, trim: true, default: 'Administrator' }, // e.g. Head Teacher, Bursar, Admissions Officer
  phone: phone(),
  email: email(),
  photo: String,
  permissions: {
    type: [{ type: String, enum: ADMIN_PERMISSIONS }],
    default: ['all'],
    validate: { validator: (p) => p.length > 0, message: 'Give the administrator at least one permission.' },
  },
  user: { ...ref('User'), unique: true, sparse: true },
}, options());

/** True when this admin may use an area of the admin portal. */
schoolAdminSchema.methods.can = function can(area) {
  return this.permissions.includes('all') || this.permissions.includes(area);
};

export default model('SchoolAdmin', schoolAdminSchema);
