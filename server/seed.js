// Demo data for a Ghanaian basic school. Runs once, when the database is empty.
//
// Demo sign-in accounts (change or disable these before going live):
//   School Admin : admin            / Admin@2026
//   Teacher      : kwame.mensah     / Teacher@2026   (all teachers share this password)
//   Parent       : emmanuel.tetteh  / Parent@2026    (all parents share this password)
//   Student      : adwoa.mensima    / Student@2026   (all students share this password)
import { get, insert, run, transaction, newAdmissionReference } from './db.js';
import { hashPasswordSync } from './auth.js';

export const DEMO_PASSWORDS = { admin: 'Admin@2026', teacher: 'Teacher@2026', parent: 'Parent@2026', student: 'Student@2026' };

const U = (id, w = 900) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=75`;

// deterministic pseudo-random numbers so the demo looks the same every time
function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261208);
const pickOne = (a) => a[Math.floor(rand() * a.length)];
const between = (a, b) => a + rand() * (b - a);

const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const isWeekday = (d) => d.getDay() > 0 && d.getDay() < 6;
function schoolDays(from, count, dir) {
  const out = [];
  let d = new Date(from);
  while (out.length < count) {
    if (isWeekday(d)) out.push(new Date(d));
    d = addDays(d, dir);
  }
  return out;
}
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

export function ensureSeed() {
  if (get('SELECT COUNT(*) AS n FROM users').n > 0) return;
  transaction(seed);
  console.log('[schooltrack] Demo database created.');
}

function seed() {
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  // ---------- settings & website content ----------
  const settings = {
    school_name: 'McCarthy Hill School', motto: 'Learn • Connect • Grow', academic_year: '2026/2027', current_term: 'First Term',
    term_start: '2026-09-08', term_end: '2026-12-18', results_term: 'Third Term', results_year: '2025/2026',
    school_phone: '+233 (0) 24 000 0000', school_email: 'info@schooltrack.edu.gh', school_address: 'P.O. Box 123, East Legon, Accra, Ghana',
    head_teacher: 'Mrs. Abena Owusu', parent_teacher_messaging: 'on', meal_feedback: 'on', school_start: '7:30 AM', school_close: '2:30 PM',
  };
  for (const [k, v] of Object.entries(settings)) run('INSERT INTO settings (key, value) VALUES (?, ?)', k, v);

  const content = {
    hero_badge: 'Welcome to McCarthy Hill School',
    hero_heading: 'Building a Brighter Future Through Quality Education',
    hero_text: 'Welcome to McCarthy Hill School, where parents, teachers and students connect to create a better learning experience. Stay informed about academic progress, school activities, assignments and daily school meals.',
    hero_script_1: 'Little Minds,', hero_script_2: 'Big Futures',
    about_text: 'McCarthy Hill School is a modern Ghanaian basic school committed to high-quality education, strong moral values and the all-round development of every child. Through our digital platform, parents, teachers and pupils stay connected every day — from homework and results to attendance and school meals.',
    location: 'East Legon, Accra — Ghana', phone: '+233 (0) 24 000 0000', phone_alt: '+233 (0) 30 000 0000',
    email: 'info@schooltrack.edu.gh', address: 'P.O. Box 123, East Legon, Accra, Ghana', hours: 'Mon – Fri: 7:00 AM – 4:00 PM',
    cta_heading: 'Give Your Child a Brighter Future with McCarthy Hill School', admissions_label: 'Admissions 2027/2028 now open',
  };
  for (const [k, v] of Object.entries(content)) run('INSERT INTO site_content (key, value) VALUES (?, ?)', k, v);

  // ---------- programmes ----------
  const programmes = [
    ['Kindergarten', 'KG 1 – KG 2', 'Ages 4 – 6', 'A warm, play-based start where little learners build early literacy, numeracy, creativity and social confidence.', U('1588075592446-265fd1e6e76f'), 'blue', 'Baby', 'Phonics & early reading|Play-based learning|Daily nutritious meals'],
    ['Primary School', 'Basic 1 – Basic 6', 'Ages 6 – 12', 'A strong foundation in English, Mathematics, Science, Ghanaian Language and Creative Arts, following the GES curriculum.', U('1529390079861-591de354faf5'), 'teal', 'BookOpen', 'GES standards-based curriculum|ICT & coding club|Weekly progress reports'],
    ['Junior High School', 'JHS 1 – JHS 3', 'Ages 12 – 15', 'Focused preparation for the BECE with career guidance, practical science, leadership and character development.', U('1427504494785-3a9ca7044f45'), 'purple', 'GraduationCap', 'BECE preparation & mock exams|Science & ICT labs|Career guidance'],
  ].map(([name, levels, age, description, image, color, icon, points]) => insert('programmes', { name, levels, age, description, image, color, icon, points }));

  // ---------- subjects ----------
  const SUBJ = {};
  [
    ['English Language', 'ENG', 'blue'], ['Mathematics', 'MTH', 'indigo'], ['Integrated Science', 'SCI', 'teal'],
    ['Social Studies', 'SOC', 'orange'], ['Religious & Moral Education', 'RME', 'purple'], ['Ghanaian Language (Twi)', 'GHL', 'orange'],
    ['Computing', 'ICT', 'blue'], ['Creative Arts & Design', 'CAD', 'purple'], ['French', 'FRE', 'indigo'],
    ['Career Technology', 'CTE', 'teal'], ['Literacy', 'LIT', 'blue'], ['Numeracy', 'NUM', 'indigo'], ['Our World Our People', 'OWOP', 'teal'],
  ].forEach(([name, code, color]) => { SUBJ[code] = insert('subjects', { name, code, color }); });
  const KG_SUBJ = ['LIT', 'NUM', 'OWOP', 'CAD'];
  const PRI_SUBJ = ['ENG', 'MTH', 'SCI', 'OWOP', 'RME', 'GHL', 'CAD', 'ICT'];
  const JHS_SUBJ = ['ENG', 'MTH', 'SCI', 'SOC', 'RME', 'GHL', 'ICT', 'CTE', 'FRE'];

  // ---------- teachers ----------
  const T = {};
  [
    ['abena', 'Mrs.', 'Abena Owusu', 'Head Teacher', 'M.Ed. Educational Leadership', U('1531123897727-8f129e1688ce', 500), 1],
    ['kwame', 'Mr.', 'Kwame Mensah', 'JHS Coordinator · Mathematics', 'B.Ed. Mathematics (UEW)', U('1522529599102-193c0d76b5b6', 500), 1],
    ['efua', 'Ms.', 'Efua Asante', 'Primary Lead · Basic 4', 'B.Ed. Basic Education (UCC)', U('1611432579699-484f7990b127', 500), 1],
    ['yaw', 'Mr.', 'Yaw Boateng', 'Sports Master · Basic 6', 'Diploma in Basic Education, PE', U('1506277886164-e25aa3f4ef7f', 500), 1],
    ['akosua', 'Mrs.', 'Akosua Frimpong', 'KG 1 Teacher', 'Diploma in Early Childhood Education', '', 0],
    ['gifty', 'Ms.', 'Gifty Lamptey', 'KG 2 Teacher', 'B.Ed. Early Childhood (UEW)', '', 0],
    ['daniel', 'Mr.', 'Daniel Ofori', 'Basic 1 Teacher', 'B.Ed. Basic Education', '', 0],
    ['comfort', 'Mrs.', 'Comfort Addo', 'Basic 2 Teacher', 'Diploma in Basic Education', '', 0],
    ['samuel', 'Mr.', 'Samuel Quaye', 'Basic 3 Teacher', 'B.Ed. Basic Education', '', 0],
    ['josephine', 'Mrs.', 'Josephine Amoah', 'Basic 5 Teacher', 'B.Ed. Primary Education', '', 0],
    ['richard', 'Mr.', 'Richard Osei', 'Science Teacher · JHS 1', 'B.Sc. Biology, PGDE', '', 0],
    ['priscilla', 'Ms.', 'Priscilla Appiah', 'Social Studies & RME · JHS 2', 'B.A. Social Studies Education', '', 0],
    ['selorm', 'Mr.', 'Selorm Agbeko', 'Computing & Career Tech', 'B.Sc. Information Technology', '', 0],
    ['naa', 'Mrs.', 'Naa Dedei Quarshie', 'Languages (Twi & French)', 'B.A. French & Akan', '', 0],
  ].forEach(([key, title, name, role_title, qualification, photo, web], i) => {
    T[key] = insert('teachers', {
      name, title, role_title, qualification, photo, show_on_website: web, staff_no: `TS-${String(101 + i)}`,
      phone: `+233 24 ${String(1000000 + i * 7341).slice(0, 3)} ${String(4000 + i * 37).slice(0, 4)}`,
      email: `${name.toLowerCase().split(' ')[0]}.${name.toLowerCase().split(' ').slice(-1)[0]}@schooltrack.edu.gh`,
      bio: `${title} ${name} is a dedicated educator at McCarthy Hill School.`,
    });
  });

  // ---------- classes ----------
  const CLASSES = [
    ['KG 1', 0, 'akosua'], ['KG 2', 0, 'gifty'], ['Basic 1', 1, 'daniel'], ['Basic 2', 1, 'comfort'], ['Basic 3', 1, 'samuel'],
    ['Basic 4', 1, 'efua'], ['Basic 5', 1, 'josephine'], ['Basic 6', 1, 'yaw'], ['JHS 1', 2, 'richard'], ['JHS 2', 2, 'priscilla'], ['JHS 3', 2, 'kwame'],
  ];
  const C = {};
  CLASSES.forEach(([name, p, teacher], i) => {
    C[name] = insert('classes', { name, programme_id: programmes[p], class_teacher_id: T[teacher], room: `Room ${i < 2 ? 'K' : i < 8 ? 'P' : 'J'}${i + 1}`, capacity: 35 });
  });
  const subjectsOf = (cls) => (cls.startsWith('KG') ? KG_SUBJ : cls.startsWith('Basic') ? PRI_SUBJ : JHS_SUBJ);
  const JHS_TEACHER = { ENG: 'abena', MTH: 'kwame', SCI: 'richard', SOC: 'priscilla', RME: 'priscilla', GHL: 'naa', FRE: 'naa', ICT: 'selorm', CTE: 'selorm' };
  const teacherFor = {};
  for (const [name, , homeroom] of CLASSES) {
    for (const code of subjectsOf(name)) {
      const t = name.startsWith('JHS') ? T[JHS_TEACHER[code]] : T[homeroom];
      insert('assignments', { teacher_id: t, class_id: C[name], subject_id: SUBJ[code] });
      teacherFor[`${C[name]}:${SUBJ[code]}`] = t;
    }
  }

  // ---------- timetable ----------
  const PERIODS = [['08:00', '08:45'], ['08:45', '09:30'], ['09:30', '10:15'], ['10:45', '11:30'], ['11:30', '12:15'], ['13:00', '13:45'], ['13:45', '14:30']];
  CLASSES.forEach(([name], ci) => {
    const subs = subjectsOf(name);
    DAYS.forEach((day, di) => {
      PERIODS.forEach(([start_time, end_time], pi) => {
        const code = subs[(di * 3 + pi + ci) % subs.length];
        insert('timetable', { class_id: C[name], day, period: pi + 1, start_time, end_time, subject_id: SUBJ[code], teacher_id: teacherFor[`${C[name]}:${SUBJ[code]}`] });
      });
    });
  });

  // ---------- parents & students ----------
  const BOYS = ['Kofi', 'Kwame', 'Kwabena', 'Kwaku', 'Yaw', 'Kwasi', 'Kojo', 'Nii Armah', 'Fiifi', 'Ebo', 'Selorm', 'Elikem', 'Kobby', 'Prince', 'Samuel', 'Richard', 'Daniel', 'Michael', 'Isaac', 'Bernard'];
  const GIRLS = ['Ama', 'Akosua', 'Abena', 'Afua', 'Yaa', 'Akua', 'Efua', 'Araba', 'Naa Adjeley', 'Dzifa', 'Elorm', 'Nana Ama', 'Abigail', 'Priscilla', 'Gifty', 'Mavis', 'Sandra', 'Maame', 'Rejoice', 'Lydia'];
  const SURNAMES = ['Owusu', 'Asante', 'Boateng', 'Agyeman', 'Darko', 'Ofori', 'Addo', 'Quaye', 'Amoah', 'Osei', 'Appiah', 'Badu', 'Acheampong', 'Frimpong', 'Sarpong', 'Lamptey', 'Ansah', 'Asamoah', 'Donkor', 'Opoku', 'Gyamfi', 'Yeboah', 'Antwi', 'Manu', 'Ampofo', 'Nkansah', 'Kyei', 'Bonsu', 'Aidoo', 'Larbi', 'Tagoe', 'Annan'];
  const FATHERS = ['Emmanuel', 'Kwaku', 'George', 'Joseph', 'Francis', 'Stephen', 'Charles', 'Kofi', 'Peter', 'Kwesi'];
  const MOTHERS = ['Akosua', 'Comfort', 'Grace', 'Beatrice', 'Felicia', 'Rita', 'Patience', 'Doris', 'Mercy', 'Esther'];
  const JOBS = ['Accountant', 'Nurse', 'Trader', 'Civil Engineer', 'Banker', 'Teacher', 'Pharmacist', 'Business Owner', 'Civil Servant', 'Lawyer', 'Fashion Designer', 'IT Consultant'];
  const AREAS = ['East Legon', 'Madina', 'Adenta', 'Spintex', 'Tema Comm. 25', 'Airport Residential', 'Dzorwulu', 'Haatso', 'Ashaley Botwe', 'Lashibi'];

  const usedUsernames = new Set(['admin']);
  const username = (name) => {
    const parts = name.toLowerCase().replace(/^(mr|mrs|ms|dr)\.\s*/, '').replace(/[^a-z\s]/g, '').split(/\s+/);
    let base = `${parts[0]}.${parts[parts.length - 1]}`;
    let u = base;
    let i = 2;
    while (usedUsernames.has(u)) u = `${base}${i++}`;
    usedUsernames.add(u);
    return u;
  };

  const parentRows = [];
  function addParent(fullName, title, surnameForEmail) {
    const id = insert('parents', {
      name: fullName, title, phone: `+233 ${pickOne(['24', '20', '54', '55', '27', '50'])} ${Math.floor(100 + rand() * 900)} ${Math.floor(1000 + rand() * 9000)}`,
      email: `${fullName.split(' ')[0].toLowerCase()}.${surnameForEmail.toLowerCase()}@gmail.com`,
      address: `${Math.floor(1 + rand() * 40)} ${pickOne(['Ofankor', 'Lagos Avenue', 'Boundary Rd', 'Mensah Wood St', 'Kofi Annan Ave'])}, ${pickOne(AREAS)}`,
      occupation: pickOne(JOBS), relationship: title === 'Mr.' ? 'Father' : 'Mother',
    });
    parentRows.push({ id, name: fullName, title });
    return id;
  }

  const DEMO_PARENT = addParent('Emmanuel Tetteh', 'Mr.', 'Tetteh');
  const studentRows = [];
  let seq = 1;
  function addStudent(first, surname, className, gender, parentId, photo = '') {
    const level = CLASSES.findIndex(([n]) => n === className);
    const age = 4 + level;
    const dob = `${today.getFullYear() - age - 1}-${String(1 + Math.floor(rand() * 12)).padStart(2, '0')}-${String(1 + Math.floor(rand() * 27)).padStart(2, '0')}`;
    const id = insert('students', {
      name: `${first} ${surname}`, student_no: `ST/${2026 - Math.min(level, 6)}/${String(seq++).padStart(3, '0')}`,
      class_id: C[className], parent_id: parentId, gender, dob, house: pickOne(['Volta', 'Ankobra', 'Pra', 'Tano']),
      admission_date: `${2026 - Math.min(level, 6)}-09-08`, photo,
    });
    studentRows.push({ id, name: `${first} ${surname}`, class: className, parentId, ability: between(0.55, 0.95) });
    return id;
  }

  // demo families
  addStudent('Kofi', 'Tetteh', 'Basic 4', 'Male', DEMO_PARENT);
  addStudent('Esi', 'Tetteh', 'JHS 3', 'Female', DEMO_PARENT);
  const mensimaParent = addParent('Akosua Mensima', 'Mrs.', 'Mensima');
  const DEMO_STUDENT = addStudent('Adwoa', 'Mensima', 'JHS 3', 'Female', mensimaParent, '/images/student-adwoa.jpg');
  const boakyeParent = addParent('Grace Boakye', 'Mrs.', 'Boakye');
  addStudent('Nana Ama', 'Boakye', 'JHS 2', 'Female', boakyeParent, '/images/student-nana.jpg');

  for (const [className] of CLASSES) {
    const already = studentRows.filter((s) => s.class === className).length;
    for (let i = already; i < 6; i++) {
      const gender = rand() < 0.5 ? 'Male' : 'Female';
      const first = pickOne(gender === 'Male' ? BOYS : GIRLS);
      // ~1 in 5 pupils is a sibling of an existing family
      if (studentRows.length > 8 && rand() < 0.2) {
        const sib = pickOne(studentRows.filter((s) => s.parentId !== DEMO_PARENT && s.class !== className));
        addStudent(first, sib.name.split(' ').slice(-1)[0], className, gender, sib.parentId);
      } else {
        const surname = pickOne(SURNAMES);
        const isMum = rand() < 0.55;
        const pid = addParent(`${pickOne(isMum ? MOTHERS : FATHERS)} ${surname}`, isMum ? 'Mrs.' : 'Mr.', surname);
        addStudent(first, surname, className, gender, pid);
      }
    }
  }

  // ---------- user accounts ----------
  const hashes = Object.fromEntries(Object.entries(DEMO_PASSWORDS).map(([r, p]) => [r, hashPasswordSync(p)]));
  insert('users', { role: 'admin', username: 'admin', email: 'admin@schooltrack.edu.gh', name: 'School Administrator', password_hash: hashes.admin, permissions: 'all' });
  const teacherRows = Object.entries(T).map(([, id]) => get('SELECT id, name, title, email FROM teachers WHERE id = ?', id));
  for (const t of teacherRows) insert('users', { role: 'teacher', username: username(t.name), email: t.email, name: `${t.title} ${t.name}`, password_hash: hashes.teacher, ref_id: t.id });
  for (const p of parentRows) {
    const email = get('SELECT email FROM parents WHERE id = ?', p.id).email;
    insert('users', { role: 'parent', username: username(p.name), email, name: `${p.title} ${p.name}`, password_hash: hashes.parent, ref_id: p.id });
  }
  for (const s of studentRows) insert('users', { role: 'student', username: username(s.name), email: '', name: s.name, password_hash: hashes.student, ref_id: s.id });

  // ---------- meals ----------
  const MENU = {
    Monday: ['Hausa koko & koose', 'Jollof rice with grilled chicken & salad', 'Sliced pineapple'],
    Tuesday: ['Tom brown porridge with bread', 'Waakye with egg, gari & shito', 'Banana'],
    Wednesday: ['Rice water with groundnuts', 'Banku with okro stew & tilapia', 'Watermelon'],
    Thursday: ['Oat porridge & egg sandwich', 'Plain rice with palava sauce & boiled egg', 'Orange'],
    Friday: ['Koko & bofrot', 'Red red (beans stew) with fried plantain', 'Pawpaw'],
  };
  DAYS.forEach((day) => insert('meal_timetable', { day, breakfast: MENU[day][0], lunch: MENU[day][1], snack: MENU[day][2] }));
  const mealDays = [...schoolDays(addDays(today, -1), 9, -1).reverse(), ...schoolDays(today, 6, 1)];
  for (const d of mealDays) {
    const day = DAYS[d.getDay() - 1];
    const [b, l, s] = MENU[day];
    insert('meals', { date: iso(d), meal_type: 'Breakfast', menu: b, description: 'Served 7:30 – 8:00 AM', allergens: b.includes('groundnut') ? 'Groundnuts' : '' });
    insert('meals', { date: iso(d), meal_type: 'Lunch', menu: l, description: 'Served 12:15 – 1:00 PM', allergens: l.includes('egg') ? 'Egg' : l.includes('tilapia') ? 'Fish' : '' });
    insert('meals', { date: iso(d), meal_type: 'Snack', menu: s, description: 'Fresh fruit at break time', allergens: '' });
  }

  // ---------- attendance (last 20 school days) ----------
  const attDays = schoolDays(today, 20, -1).reverse();
  const admin = get("SELECT id FROM users WHERE username = 'admin'").id;
  for (const s of studentRows) {
    for (const d of attDays) {
      const r = rand();
      const status = r < 0.88 + s.ability * 0.08 ? 'Present' : r < 0.97 ? 'Late' : 'Absent';
      insert('attendance', { student_id: s.id, class_id: C[s.class], date: iso(d), status, recorded_by: admin, note: status === 'Absent' ? pickOne(['Sick', 'Family event', '']) : '' });
    }
  }

  // ---------- tasks & submissions ----------
  const TASKS = {
    ENG: [['Essay: My Best Holiday', 'Write a 250-word essay about your best holiday. Use paragraphs and correct punctuation.'], ['Comprehension Passage 4', 'Read the passage on page 42 and answer questions 1–10.']],
    MTH: [['Fractions & Decimals Exercise', 'Solve questions 1–15 in Exercise 3.2 of your textbook. Show all working.'], ['Algebra Homework', 'Simplify the expressions on the worksheet and solve the linear equations.']],
    SCI: [['Parts of a Plant', 'Draw and label the parts of a flowering plant. State the function of each part.'], ['Simple Machines Project', 'Identify 5 simple machines used at home and explain how each makes work easier.']],
    SOC: [['Map Work: Regions of Ghana', 'On a blank map of Ghana, label all 16 regions and their capitals.']],
    RME: [['Moral Values Reflection', 'Write about a time you showed honesty and what you learned from it.']],
    GHL: [['Twi Reading: Anansesem', 'Read the Ananse story and write five new Twi words with their meanings.']],
    ICT: [['Parts of a Computer', 'List and describe the input, output and storage devices of a computer.']],
    CAD: [['Kente Pattern Design', 'Create your own kente-inspired pattern using colour pencils.']],
    CTE: [['Kitchen Safety Rules', 'List ten safety rules to observe when working in the kitchen.']],
    FRE: [['Les Jours de la Semaine', 'Write the days of the week in French and use each one in a sentence.']],
    OWOP: [['My Community Helpers', 'Draw three community helpers and write one sentence about each.']],
    LIT: [['Letter Sounds a – f', 'Practise the letter sounds a to f with your parent and trace the letters.']],
    NUM: [['Counting 1 – 20', 'Count and colour the objects on the worksheet.']],
  };
  const TYPES = ['Homework', 'Class Exercise', 'Assignment'];
  for (const [className] of CLASSES) {
    const subs = subjectsOf(className);
    const n = className === 'JHS 3' || className === 'Basic 4' ? 7 : 3;
    for (let i = 0; i < n; i++) {
      const code = subs[i % subs.length];
      const [title, instructions] = TASKS[code][i % TASKS[code].length];
      const offset = [-9, -6, -3, -1, 1, 3, 5][i % 7];
      const type = TYPES[i % 3];
      const created = addDays(today, offset - 4);
      const tid = insert('tasks', {
        class_id: C[className], subject_id: SUBJ[code], teacher_id: teacherFor[`${C[className]}:${SUBJ[code]}`], type, title, instructions,
        due_date: iso(addDays(today, offset)), max_score: type === 'Assignment' ? 20 : 10, published: 1, created_at: `${iso(created)} 09:00:00`,
      });
      if (offset < 0) {
        for (const s of studentRows.filter((x) => x.class === className)) {
          if (rand() > 0.85) continue;
          const max = type === 'Assignment' ? 20 : 10;
          const graded = offset < -2;
          insert('submissions', {
            task_id: tid, student_id: s.id, content: 'Completed the work as instructed. See my answers in my exercise book.',
            submitted_at: `${iso(addDays(today, offset - 1))} 17:30:00`, status: graded ? 'Graded' : 'Submitted',
            score: graded ? Math.round(max * Math.min(1, s.ability + between(-0.1, 0.1))) : null,
            feedback: graded ? pickOne(['Well done!', 'Good effort — check your spelling.', 'Excellent work, keep it up.', 'Show more working next time.']) : null,
          });
        }
      }
    }
  }

  // ---------- exams ----------
  const examStart = schoolDays(addDays(today, 6), 5, 1);
  for (const [className] of CLASSES) {
    subjectsOf(className).forEach((code, i) => {
      const am = i % 2 === 0;
      insert('exams', {
        class_id: C[className], subject_id: SUBJ[code], title: 'End of First Term Examination', term: 'First Term 2026/2027',
        date: iso(examStart[Math.floor(i / 2) % examStart.length]), start_time: am ? '08:30' : '11:00', end_time: am ? '10:30' : '13:00',
        venue: className.startsWith('JHS') ? 'Examination Hall' : 'Classroom',
      });
    });
  }
  const mock = schoolDays(new Date(today.getFullYear() + 1, 0, 19), 3, 1);
  JHS_SUBJ.forEach((code, i) => insert('exams', {
    class_id: C['JHS 3'], subject_id: SUBJ[code], title: 'BECE Mock Examination', term: 'Second Term 2026/2027',
    date: iso(mock[Math.floor(i / 3)]), start_time: ['08:00', '10:30', '13:00'][i % 3], end_time: ['10:00', '12:30', '15:00'][i % 3], venue: 'Examination Hall',
  }));

  // ---------- results (last two terms) ----------
  const grade = (t) => (t >= 80 ? ['A', 'Excellent'] : t >= 70 ? ['B', 'Very Good'] : t >= 60 ? ['C', 'Good'] : t >= 50 ? ['D', 'Credit'] : t >= 40 ? ['E', 'Pass'] : ['F', 'Fail']);
  for (const [term, drift] of [['Second Term', -0.04], ['Third Term', 0]]) {
    for (const s of studentRows) {
      for (const code of subjectsOf(s.class)) {
        const a = Math.max(0.3, Math.min(0.98, s.ability + drift + between(-0.12, 0.1)));
        const cs = Math.round(30 * Math.min(1, a + 0.05));
        const es = Math.round(70 * a);
        const [g, rem] = grade(cs + es);
        insert('results', {
          student_id: s.id, class_id: C[s.class], subject_id: SUBJ[code], teacher_id: teacherFor[`${C[s.class]}:${SUBJ[code]}`],
          term, year: '2025/2026', class_score: cs, exam_score: es, total: cs + es, grade: g, remarks: rem,
        });
      }
    }
  }

  // ---------- notices ----------
  const N = (title, category, offset, text, extra = {}) => insert('notices', { title, category, date: iso(addDays(today, offset)), text, audience: 'all', published: 1, author_name: 'School Administration', ...extra });
  N('Admission Open for 2027/2028 Academic Year', 'Admission', -6, 'Applications are now open for KG, Primary and JHS. Visit the admissions office or apply online through the website.');
  N('Second Term Reopens on Tuesday, 6th January 2027', 'Academic', -3, 'All pupils are expected to report by 7:30 AM in full school uniform. Fees and textbook lists are available on the portal.');
  N('End of First Term Examinations Begin Next Week', 'Examination', -1, 'Examinations for all classes start next Monday. Timetables are available on the student and parent portals.');
  N('JHS 3 BECE Mock Examination Timetable Released', 'Examination', -10, 'The mock examination begins on 19th January 2027. Download the full timetable from the student portal.');
  N('PTA General Meeting — Saturday, 17th January', 'PTA', -13, 'All parents and guardians are invited to the school assembly hall at 9:00 AM to discuss the second-term development plan.');
  N('Independence Day Celebration & March Past', 'Events', -18, 'Pupils will take part in the 6th March parade, cultural drumming and poetry recitals. Rehearsals start in February.');
  N('School Feeding Menu Updated', 'Academic', -23, 'The new weekly menu includes jollof rice, waakye, banku & okro stew and fresh fruit. Parents can view daily meals on the app.');
  const kwameUser = get("SELECT id, name FROM users WHERE role='teacher' AND ref_id = ?", T.kwame);
  N('JHS 3: BECE Registration Documents', 'Class', -2, 'Parents of JHS 3 pupils should submit two passport photos and a copy of the birth certificate by Friday.', { class_id: C['JHS 3'], audience: 'all', author_id: kwameUser.id, author_name: kwameUser.name });
  const efuaUser = get("SELECT id, name FROM users WHERE role='teacher' AND ref_id = ?", T.efua);
  N('Basic 4 Excursion to the Accra Zoo', 'Class', -4, 'Basic 4 will visit the Accra Zoo next Thursday. Please sign and return the consent form with GH₵ 50.', { class_id: C['Basic 4'], audience: 'parents', author_id: efuaUser.id, author_name: efuaUser.name });

  // ---------- activities ----------
  [
    ['Inter-House Sports Festival', 37, '8:00 AM – 3:00 PM', 'School Park', 'Sports', 'Trophy', 'orange'],
    ['Science & Innovation Fair', 46, '9:00 AM – 1:00 PM', 'Assembly Hall', 'Academic', 'FlaskConical', 'teal'],
    ['Independence Day March Past', 88, '7:30 AM', 'Community Park', 'Culture', 'Flag', 'blue'],
    ['Cultural Day & Kente Show', 102, '10:00 AM – 2:00 PM', 'School Grounds', 'Culture', 'Music', 'purple'],
    ['End of Term Carols Service', 9, '10:00 AM – 12:00 PM', 'Assembly Hall', 'Events', 'Music', 'blue'],
  ].forEach(([title, off, time, place, category, icon, color]) => insert('activities', {
    title, date: iso(addDays(today, off)), time, place, category, icon, color,
    description: `${title} — all pupils and parents are welcome to join us.`,
  }));

  // ---------- gallery ----------
  [
    ['Classroom', 'Students learning together', U('1588072432836-e10032774350'), 'tall'],
    ['Sports', 'Inter-house athletics', U('1461896836934-ffe607ba8211'), 'wide'],
    ['Culture', 'Cultural day smiles', U('1488521787991-ed7bbaae773c'), ''],
    ['Classroom', 'Teacher guiding pupils', U('1577896851231-70ef18881754'), ''],
    ['Events', 'Graduation & prize-giving day', U('1627556704302-624286467c65'), 'wide'],
    ['Sports', 'Football training', U('1517466787929-bc90951d0974'), ''],
    ['Classroom', 'Story time with our pupils', U('1542810634-71277d95dcbb'), 'wide'],
    ['Events', 'Our proud students', '/images/students.jpg', 'tall'],
    ['Culture', 'Music & drumming club', U('1511379938547-c1f69419868d'), ''],
    ['Classroom', 'Our modern library', U('1564981797816-1043664bf78d'), 'wide'],
  ].forEach(([category, title, image, size]) => insert('gallery', { category, title, image, size }));

  // ---------- learning resources ----------
  for (const cls of ['JHS 3', 'JHS 2', 'JHS 1', 'Basic 4', 'Basic 6']) {
    insert('resources', { class_id: C[cls], subject_id: SUBJ.MTH, title: 'Khan Academy — Maths practice', type: 'Link', url: 'https://www.khanacademy.org/math', description: 'Free video lessons and practice exercises.', teacher_id: teacherFor[`${C[cls]}:${SUBJ.MTH}`] });
    insert('resources', { class_id: C[cls], subject_id: SUBJ.ENG, title: 'BBC Bitesize — English', type: 'Link', url: 'https://www.bbc.co.uk/bitesize/subjects/z3kw2hv', description: 'Reading, writing and grammar lessons.', teacher_id: teacherFor[`${C[cls]}:${SUBJ.ENG}`] });
    insert('resources', { class_id: C[cls], subject_id: SUBJ.SCI, title: 'Science revision notes', type: 'Notes', url: '', description: 'Plants, simple machines, the human body and energy — revise chapters 1–4.', teacher_id: teacherFor[`${C[cls]}:${SUBJ.SCI}`] });
  }

  // ---------- messages, feedback, admissions, notifications ----------
  const parentUser = get("SELECT id FROM users WHERE role='parent' AND ref_id = ?", DEMO_PARENT).id;
  const esi = studentRows.find((s) => s.name === 'Esi Tetteh').id;
  insert('messages', { from_user: kwameUser.id, to_user: parentUser, student_id: esi, subject: 'Esi’s progress in Mathematics', body: 'Good afternoon Mr. Tetteh. Esi has improved a lot in algebra this term. Please encourage her to keep practising for the BECE mock.', created_at: `${iso(addDays(today, -3))} 14:10:00`, is_read: 1 });
  insert('messages', { from_user: parentUser, to_user: kwameUser.id, student_id: esi, subject: 'Re: Esi’s progress in Mathematics', body: 'Thank you, Mr. Mensah. We will make sure she practises every evening. Are there any extra classes on Saturdays?', created_at: `${iso(addDays(today, -2))} 19:45:00`, is_read: 0 });

  const lunch = get("SELECT id FROM meals WHERE meal_type = 'Lunch' AND date < ? ORDER BY date DESC LIMIT 1", iso(today));
  insert('feedback', { parent_id: DEMO_PARENT, type: 'Meal', subject: 'Lunch feedback', message: 'Kofi enjoyed the waakye very much. Could you add a little more vegetables?', rating: 4, meal_id: lunch?.id, status: 'Reviewed', reply: 'Thank you! We will add fresh salad on waakye days.', created_at: `${iso(addDays(today, -5))} 18:00:00` });
  insert('feedback', { parent_id: parentRows[5].id, type: 'General', subject: 'School bus timing', message: 'The school bus has been arriving late at Madina. Please look into it.', status: 'New', created_at: `${iso(addDays(today, -1))} 07:40:00` });
  insert('feedback', { parent_id: parentRows[8].id, type: 'Meal', subject: 'Banku day', message: 'My son says the banku is too much for him. Smaller portions for lower classes please.', rating: 3, status: 'New', created_at: `${iso(addDays(today, -2))} 16:20:00` });

  // classes are created in order KG 1, KG 2, Basic 1 … Basic 6, JHS 1 … JHS 3
  const classId = (name) => get('SELECT id FROM classes WHERE name = ?', name)?.id;
  [
    ['Kwabena Asare', 'Basic 3', 'Male', '2018-03-11', 'Ama Asare', 'Mother', '+233 24 555 1234', 'Pending', -2, 'Little Angels Prep, Adenta', null],
    ['Naa Dromo Tagoe', 'KG 1', 'Female', '2022-07-02', 'Michael Tagoe', 'Father', '+233 20 777 9876', 'Pending', -4, null, null],
    ['Kelvin Ampofo', 'JHS 1', 'Male', '2014-01-22', 'Rita Ampofo', 'Mother', '+233 54 222 3344', 'Under Review', -8, 'Grace Basic School, Madina', 'We are reviewing Kelvin’s school report and will contact you this week.'],
    ['Elorm Agbenu', 'KG 2', 'Female', '2021-05-14', 'Doris Agbenu', 'Mother', '+233 27 888 1100', 'Approved', -15, null, 'A place has been offered in KG 2. Please visit the school office to complete the enrolment forms.'],
  ].forEach(([child_name, cls, gender, dob, parent_name, relationship, phone, status, off, previous_school, parent_message]) => {
    const created = `${iso(addDays(today, off))} 10:00:00`;
    const id = insert('admissions', {
      reference: newAdmissionReference(), child_name, class_id: classId(cls), programme: cls.startsWith('KG') ? 'Kindergarten' : cls.startsWith('JHS') ? 'Junior High School' : 'Primary School',
      gender, dob, nationality: 'Ghanaian', previous_school, parent_name, relationship, phone, address: 'Accra', academic_year: '2027/2028',
      email: `${parent_name.split(' ')[0].toLowerCase()}@example.com`, status, parent_message, created_at: created, updated_at: created,
    });
    insert('admission_history', { admission_id: id, status: 'Pending', message: 'Application submitted online.', by_name: parent_name, created_at: created });
    if (status !== 'Pending') insert('admission_history', { admission_id: id, status, message: parent_message, by_name: 'School Administrator', created_at: `${iso(addDays(today, off + 3))} 09:30:00` });
  });

  const studentUser = get("SELECT id FROM users WHERE role='student' AND ref_id = ?", DEMO_STUDENT).id;
  const note = (uid, title, message, link, kind, off, read = 0) => insert('notifications', { user_id: uid, title, message, link, kind, is_read: read, created_at: `${iso(addDays(today, off))} 08:00:00` });
  note(parentUser, 'New message from Mr. Kwame Mensah', 'Esi’s progress in Mathematics', 'messages', 'message', -3, 1);
  note(parentUser, 'Today’s lunch is ready', MENU[DAYS[Math.min(4, Math.max(0, today.getDay() - 1))]][1], 'meals', 'meal', 0);
  note(parentUser, 'New homework for Kofi', 'Integrated Science — Parts of a Plant', 'homework', 'task', -1);
  note(parentUser, 'End of term examinations', 'Exams begin next week. View the timetable.', 'exams', 'notice', -1);
  note(studentUser, 'New assignment: Simple Machines Project', 'Integrated Science · due soon', 'homework', 'task', -1);
  note(studentUser, 'Work graded', '“Fractions & Decimals Exercise” scored 9/10. Excellent work!', 'homework', 'task', -2);
  note(kwameUser.id, 'New message from Mr. Emmanuel Tetteh', 'Re: Esi’s progress in Mathematics', 'messages', 'message', -2);
  note(admin, 'New admission application', 'Kwabena Asare — Primary School', 'admissions', 'info', -2);
}
