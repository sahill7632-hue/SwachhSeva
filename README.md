# 🗑️ SwachhSeva – Smart Garbage Complaint Management System

A full-stack web application for Municipal Corporation / Nagar Palika to manage citizen garbage complaints efficiently.

---

## 📁 Project Structure

```
SwachhSeva/
├── config/
│   └── db.js                  ← MongoDB connection
├── controllers/
│   ├── authController.js      ← Register, Login, Profile
│   ├── complaintController.js ← Submit & view complaints
│   └── adminController.js     ← Admin stats, manage complaints
├── middleware/
│   └── authMiddleware.js      ← JWT protect + adminOnly
├── models/
│   ├── User.js                ← User schema (bcrypt hashing)
│   └── Complaint.js           ← Complaint schema (auto ID)
├── routes/
│   ├── authRoutes.js
│   ├── complaintRoutes.js     ← Multer file upload
│   └── adminRoutes.js
├── views/
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html         ← User complaint tracker
│   ├── complaint.html         ← Submit complaint form
│   └── admin.html             ← Admin panel
├── public/
│   ├── css/style.css
│   └── js/utils.js
├── uploads/                   ← Uploaded images stored here
├── server.js                  ← Express app entry point
├── seedAdmin.js               ← One-time admin account creator
├── .env                       ← Environment config
└── package.json
```

---

## ⚙️ Prerequisites

Make sure you have these installed:

| Tool | Version | Download |
|------|---------|----------|
| Node.js | 18+ | https://nodejs.org |
| MongoDB | 6+ (Community) | https://www.mongodb.com/try/download/community |
| npm | Comes with Node.js | — |

---

## 🚀 Installation & Setup

### Step 1 – Navigate to project folder
```bash
cd SwachhSeva
```

### Step 2 – Install dependencies
```bash
npm install
```

### Step 3 – Start MongoDB
Make sure MongoDB is running on your machine:
```bash
# Windows (if installed as service, it auto-starts)
# Or run manually:
mongod
```

### Step 4 – Configure environment
The `.env` file is already created with defaults:
```
PORT=5000
MONGO_URI=mongodb://localhost:27017/swachhseva
JWT_SECRET=swachhseva_super_secret_jwt_key_2024
JWT_EXPIRE=7d
NODE_ENV=development
```
> ✏️ Change `JWT_SECRET` to a strong random string in production.

### Step 5 – Create Admin Account
Run this **once** to seed the default admin:
```bash
node seedAdmin.js
```
Output:
```
✅ Admin account created successfully!
   Email   : admin@swachhseva.in
   Password: Admin@1234
   Role    : admin
```

### Step 6 – Start the server
```bash
npm run dev        # Development (auto-restart with nodemon)
# OR
npm start          # Production
```

---

## 🌐 Access the Application

| Page | URL |
|------|-----|
| Home / Login | http://localhost:5000 |
| Register | http://localhost:5000/register |
| User Dashboard | http://localhost:5000/dashboard |
| Submit Complaint | http://localhost:5000/complaint |
| **Admin Panel** | http://localhost:5000/admin |

---

## 🔐 Default Admin Login

```
Email    : admin@swachhseva.in
Password : Admin@1234
```
> ⚠️ Change this password after first login.

---

## 📡 API Endpoints Reference

### Auth Routes (`/api/auth`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register new citizen |
| POST | `/api/auth/login` | Public | Login (returns JWT token) |
| GET | `/api/auth/profile` | Private | Get logged-in user profile |

### Complaint Routes (`/api/complaints`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/complaints` | User | Submit new complaint (with image) |
| GET | `/api/complaints/my` | User | Get own complaints |
| GET | `/api/complaints/:id` | User | Get single complaint |

### Admin Routes (`/api/admin`)
| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/admin/stats` | Admin | Dashboard statistics |
| GET | `/api/admin/complaints` | Admin | All complaints (with filters) |
| PUT | `/api/admin/complaints/:id` | Admin | Update status / remarks |
| DELETE | `/api/admin/complaints/:id` | Admin | Delete complaint |
| GET | `/api/admin/users` | Admin | All registered users |

---

## ✨ Features Summary

### 👤 Citizens Can:
- Register and login securely
- Submit garbage complaints with photo, location, area, ward
- Track complaint status in real time
- Filter complaints by status and date
- View complaint ID for reference

### 🛡️ Admin Can:
- View dashboard with live statistics
- See 7-day trend chart
- View complaints by area and category
- Filter by status, area, and date range
- Update complaint status (Pending / In Progress / Resolved / Rejected)
- Add admin remarks per complaint
- Delete complaints
- View all registered citizens

---

## 🔒 Security Features
- Passwords hashed with **bcrypt** (salt rounds: 12)
- **JWT tokens** expire in 7 days
- Role-based access (**user** / **admin**)
- Admin routes double-protected (JWT + role check)
- File upload: 5MB size limit, images only
- CORS enabled

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose ODM |
| Auth | JWT (jsonwebtoken), bcryptjs |
| Upload | Multer |
| Dev Tool | Nodemon |

---

## 📌 Complaint ID Format

Auto-generated format: `SSC-YYMMDD-XXXX`

Example: `SSC-260519-7842`

- `SSC` = SwachhSeva Complaint
- `260519` = Date (YY/MM/DD)
- `7842` = Random 4-digit number

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| `MongoDB connection error` | Make sure MongoDB service is running |
| `Port 5000 already in use` | Change `PORT=5000` in `.env` |
| `Cannot find module` | Run `npm install` again |
| Login says invalid token | Clear `localStorage` in browser |
| Image not showing | Check `/uploads` folder permissions |
