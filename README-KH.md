# Dream Stay Hotel Management System

គម្រោងសិក្សា Web Application សម្រាប់គ្រប់គ្រងសណ្ឋាគារ។

## មុខងារដែលមាន
- Login ដោយ Supabase Auth (បុគ្គលិកដែលបានបង្កើតគណនី)
- Dashboard សង្ខេបបន្ទប់ ការកក់ អតិថិជន និងចំណូលដែលបានកត់ត្រា
- Rooms: បន្ថែម កែប្រែ លុប និងមើលបន្ទប់
- Customers: បន្ថែម កែប្រែ លុប និងមើលអតិថិជន
- Bookings: បង្កើត កែប្រែ លុប និងពិនិត្យកាលបរិច្ឆេទ
- Payments: កត់ត្រាការទូទាត់ (មិនមែន Payment Gateway)
- Reports: សង្ខេបចំណូល និងស្ថានភាពការកក់
- Database constraint ការពារការកក់បន្ទប់តែមួយជាន់គ្នា

## A. បើក Project ក្នុង VS Code
1. Extract ZIP នេះ។
2. បើក VS Code។
3. ជ្រើស File → Open Folder។
4. ជ្រើស Folder `dream-stay-hotel`។
5. ត្រូវបើកតាម local web server មិនមែន double-click `index.html` ទេ។ អាចប្រើ VS Code extension Live Server ហើយចុច **Go Live**។

## B. បង្កើត Supabase Project
1. ចូល https://supabase.com/ ហើយបង្កើត Project ថ្មី។
2. ចូល SQL Editor → New query។
3. បើក `supabase/schema.sql` ក្នុង VS Code។
4. Copy SQL ទាំងអស់ ហើយ Paste ក្នុង SQL Editor។
5. ចុច Run។ រង់ចាំឱ្យ SQL ដំណើរការចប់។
6. ចូល Project Settings → API។
7. Copy Project URL និង Publishable key (ឬ anon key ចាស់)។

## C. ភ្ជាប់ Supabase
បើក `js/config.js` ហើយកែ៖

```js
export const SUPABASE_URL = "https://YOUR-PROJECT.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";
```

ដាក់ URL និង Publishable key ពិតរបស់ Project អ្នក។ Save file រួច Refresh browser។

**សុវត្ថិភាព៖** កុំដាក់ `service_role` ឬ Secret key ក្នុង `config.js` ឬ File ណាមួយដែល Browser អាចមើលឃើញ។

## D. បង្កើតគណនីបុគ្គលិកសម្រាប់ Login
1. នៅ Supabase Dashboard ចូល Authentication → Users។
2. ចុច Add user → Create new user។
3. បញ្ចូល Email និង Password សម្រាប់គម្រោងសាកល្បង។
4. បង្កើត User។ Trigger ក្នុង SQL នឹងបង្កើត Profile role `staff` ដោយស្វ័យប្រវត្តិ។
5. ត្រឡប់ទៅ App ហើយ Login ដោយ Email និង Password នោះ។

សម្រាប់ Demo នេះ គ្រប់គណនីដែលបាន Login អាចប្រើទិន្នន័យសណ្ឋាគារបាន។ ការបែងចែកសិទ្ធិ Admin/Staff ឱ្យលម្អិត ត្រូវបន្ថែមមុនប្រើក្នុងអាជីវកម្មពិត។

## E. បន្ថែមព័ត៌មានសាកល្បង
1. ចូល Rooms ហើយបន្ថែមបន្ទប់ (ឬប្រើបន្ទប់គំរូដែល SQL បានបញ្ចូល)។
2. ចូល Customers ហើយបន្ថែមអតិថិជនសាកល្បង។
3. ចូល Bookings ហើយបង្កើតការកក់។
4. ចូល Payments ហើយកត់ត្រាការទូទាត់។
5. មើល Dashboard និង Reports។

## F. Deploy ទៅ Vercel
1. បង្កើត GitHub repository ហើយ Upload project files។
2. ចូល https://vercel.com/ ហើយ Login ដោយ GitHub។
3. ចុច Add New → Project ហើយ Import repository។
4. Framework Preset ជ្រើស Other។
5. Build Command និង Output Directory ទុកទទេ/default សម្រាប់ static project។
6. ចុច Deploy។
7. បើក URL ដែល Vercel ផ្តល់ឱ្យ ហើយសាកល្បង Login។

ចំណាំ៖ Supabase URL និង Publishable key ក្នុង Frontend អាចត្រូវបានអ្នកប្រើមើលឃើញ។ សុវត្ថិភាពពឹងផ្អែកលើ RLS Policies។ កុំដាក់ព័ត៌មានពិត ឬទិន្នន័យរសើបរបស់ភ្ញៀវក្នុង Demo។

## ការដោះស្រាយបញ្ហាទូទៅ
- **Connect your hotel workspace**: ពិនិត្យ `js/config.js` ថាបានដាក់ URL និង Publishable key ត្រឹមត្រូវ។
- **Invalid login credentials**: ពិនិត្យថាបានបង្កើត Auth User ក្នុង Supabase រួចហើយ។
- **relation does not exist**: Run `supabase/schema.sql` ក្នុង SQL Editor។
- **permission denied / RLS error**: ពិនិត្យថាបាន Login ហើយ និង Policies ក្នុង SQL ត្រូវបានបង្កើត។
- **Room already booked / exclusion constraint**: បន្ទប់នោះមាន Booking ដែលកាលបរិច្ឆេទត្រួតគ្នា។ ជ្រើសបន្ទប់ផ្សេង ឬកែថ្ងៃ។
- **Module/CORS error**: បើក App តាម Live Server ឬ Hosting មិនមែន double-click `index.html`។

## អ្វីដែល Version នេះមិនទាន់មាន
- Online card payment gateway
- Email/SMS booking confirmations
- Public customer self-service booking portal
- Advanced role-based access control
- Production-grade audit logs and backups

Version នេះសមស្របសម្រាប់គម្រោងសិក្សា និង Demo មិនមែនសម្រាប់ដំណើរការសណ្ឋាគារពិតដោយមិនពិនិត្យបន្ថែមទេ។
