# Tailor Management System (MERN)

Full-stack MERN application for tailor shops, boutiques, and tailoring institutes with:
- Admin/Staff authentication (JWT + bcrypt + RBAC)
- Customer + measurements + order lifecycle
- Order reference image upload (file or URL)
- Billing, payment history, PDF invoice generation
- Razorpay online payment integration
- Delivery reminder SMS gateway integration (SMS Gateway App API)
- Student/course/attendance/fees management
- Batch scheduling and class calendar
- Certificate PDF generation for students
- Inventory + suppliers + low-stock alerts
- Expense tracking + monthly revenue/expense/profit reports
- CSV export for reports
- Modern responsive dashboard UI + public website module

## Tech Stack
- Frontend: React, React Router, Axios, Recharts, Lucide icons
- Backend: Node.js, Express, JWT, bcryptjs, PDFKit, Razorpay, Multer
- Database: MongoDB (Mongoose)

## Project Structure
```txt
tailer_management/
  backend/
  frontend/
  docs/
```

## Backend Setup
1. `cd backend`
2. `cp .env.example .env`
3. Update `.env` values (MongoDB Atlas URI, JWT secret, SMS gateway if needed)
4. `npm install`
5. `npm run seed`
6. `npm run dev`

Default owner admin:
- Email: `sivasakthivelpalanisamy11@gmail.com` (from `OWNER_ADMIN_EMAIL`)
- Password: value from `OWNER_ADMIN_PASSWORD` (default `Admin@123`)

Role behavior:
- Public signup always creates `customer` role.
- Login automatically opens the correct role mode for the account.
- Owner admin account is always enforced as `admin`.
- Admin can create `customer`, `student`, and `staff` users.
- Admin can assign student modules.
- Staff can support students (edit student account details, assign student modules, reset student password).
- Customer login does not show student modules.
- Admin can update public website business profile (phone/WhatsApp/hours/address/map URL) from Settings.

## Authentication
- Login: `POST /api/auth/login`
- Create account: `POST /api/auth/register`
- Forgot password (token generation): `POST /api/auth/forgot-password`
- Reset password with token: `POST /api/auth/reset-password`
- Update mobile number (logged-in user): `PATCH /api/auth/profile/mobile`
- Change password with old password: `POST /api/auth/profile/change-password`
- Send password OTP by SMS: `POST /api/auth/profile/password-otp/send`
- Verify OTP and set new password: `POST /api/auth/profile/password-otp/verify`
- Use `EXPOSE_RESET_TOKEN=true` for local development if you want the API to return reset token in the response.

Default course levels (seeded):
- Beginner Tailoring
- Intermediate Tailoring
- Advanced Tailoring
- Expert Tailoring

## Frontend Setup
1. `cd frontend`
2. `cp .env.example .env`
3. `npm install`
4. `npm run dev`

Frontend default URL: `http://localhost:5173`
Backend default URL: `http://localhost:5000`

## MongoDB Atlas Setup
1. Create a cluster in MongoDB Atlas.
2. Create database user (`Database Access`).
3. Add your IP in `Network Access` (or `0.0.0.0/0` for testing).
4. Copy connection string and place it in `backend/.env` as `MONGO_URI`.
5. Ensure DB name is `tailor_management` in the URI.
6. If password has special chars, URL-encode it before placing in URI.

## SMS Gateway (Delivery Reminders)
Set these in `backend/.env`:
- `ENABLE_SMS=true`
- Primary provider (SMS Gate 3rd party API):
  - `SMS_GATEWAY_USERNAME=...`
  - `SMS_GATEWAY_PASSWORD=...`
  - `SMS_GATEWAY_BASE_URL=https://api.sms-gate.app/3rdparty/v1` (optional override)
- Optional legacy gateway-app provider (backward compatible):
  - `SMS_GATEWAY_APP_URL=...`
  - `SMS_GATEWAY_APP_METHOD=POST` (or `GET`)
  - `SMS_GATEWAY_APP_API_KEY=...`
  - `SMS_GATEWAY_APP_DEVICE_ID=...`
- Studio contact config (used by SMS + public website):
  - `ADMIN_PHONE=+917418042205`
  - `WHATSAPP_NUMBER=917418042205`
  - `STUDIO_NAME=StitchFlow`
  - `STUDIO_HOURS=9:00 AM - 8:00 PM (Mon-Sat)`
  - `STUDIO_ADDRESS=Chennai, Tamil Nadu`
  - `STUDIO_MAP_EMBED_URL=https://www.google.com/maps?q=Chennai&output=embed`

If SMS config is not set, APIs respond with a safe fallback message.

## Billing
- API endpoint: `GET /api/payments/bill/:orderId/pdf`
- Billing page downloads PDF directly from backend.
- Razorpay create order: `POST /api/payments/razorpay/create-order`
- Razorpay verify: `POST /api/payments/razorpay/verify`
- Required env: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`

## Uploads
- Image upload endpoint: `POST /api/orders/upload-reference` (`multipart/form-data`, field: `image`)
- Uploaded files are served from `/uploads/<filename>`

## Reports
- Daily revenue
- Monthly revenue vs expense vs profit
- Pending / delivered orders
- Student fee pending
- Inventory low stock
- CSV exports:
  - `GET /api/reports/export/monthly-summary`
  - `GET /api/reports/export/pending-orders`
  - `GET /api/reports/export/student-fees-pending`
  - `GET /api/reports/export/low-stock`

## Database Collections
- users
- customers
- measurements
- orders
- payments
- expenses
- students
- attendance
- courses
- inventoryitems
- suppliers
- activities
- batchschedules
- appointments
- contactmessages
- galleryimages

## Public Website Module
- Home/About/Services/Courses/Gallery/Contact/Appointment sections
- Online measurement submission form for customers
- WhatsApp floating button
- Google Maps embed
- Online royalty-free image URLs
- Dynamic public studio config endpoint: `GET /api/public/meta`
- Online measurement endpoint: `POST /api/public/measurements`
- Admin website business settings endpoints:
  - `GET /api/website/settings`
  - `PUT /api/website/settings`
  - `GET /api/website/measurements` (view online measurement leads)
  - `PATCH /api/website/measurements/:id/status` (new/in_progress/completed)

See: [Open Source Assets](docs/OPEN_SOURCE_ASSETS.md)

Deployment: [Guide](docs/DEPLOYMENT.md)
