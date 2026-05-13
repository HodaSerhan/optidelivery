# 🚚 OptiDelivery - מערכת ניהול מסלולי משלוחים

**Angular + Node.js + MySQL**

---

## 📁 מבנה הפרויקט

```
optidelivery/
├── backend/                        ← Node.js + Express API
│   ├── src/
│   │   ├── server.js               ← Entry point
│   │   ├── config/
│   │   │   └── db.js               ← MySQL connection pool
│   │   ├── middleware/
│   │   │   └── auth.js             ← JWT middleware + role guards
│   │   ├── controllers/
│   │   │   ├── authController.js   ← Login / Register / Me
│   │   │   ├── ordersController.js ← CRUD + status update + stats
│   │   │   ├── usersController.js  ← Users / couriers management
│   │   │   ├── customersController.js
│   │   │   └── notificationsController.js
│   │   └── routes/
│   │       └── index.js            ← All API routes
│   ├── database/
│   │   └── schema.sql              ← MySQL schema + tables
│   ├── .env                        ← Environment variables
│   └── package.json
│
└── frontend/                       ← Angular 17
    └── src/app/
        ├── models/index.ts         ← TypeScript interfaces
        ├── services/
        │   ├── auth.service.ts
        │   ├── orders.service.ts
        │   ├── users.service.ts
        │   ├── customers.service.ts
        │   └── notifications.service.ts
        ├── guards/auth.guard.ts
        ├── interceptors/auth.interceptor.ts
        └── components/
            ├── login/              ← Login page (HTML + TS + SCSS)
            ├── navbar/             ← Navbar + notifications
            ├── manager/
            │   ├── manager-dashboard/   ← Stats + overview
            │   ├── manager-orders/      ← Create/view/delete orders
            │   ├── manager-couriers/    ← Add/manage couriers
            │   └── manager-customers/   ← Manage customers
            └── courier/
                └── courier-orders/     ← View + update order status
```

---

## ⚙️ הגדרת MySQL

```sql
-- 1. צור את ה-DATABASE
CREATE DATABASE optidelivery;

-- 2. הרץ את הסכמה
-- פתח MySQL Workbench או terminal:
mysql -u root -p optidelivery < backend/database/schema.sql

-- 3. צור משתמש מנהל ראשוני (הרץ ב-MySQL):
-- קודם צור hash לסיסמה: Admin@1234
-- תשתמש בסקריפט הבא:
node -e "const b=require('bcryptjs');b.hash('Admin@1234',10).then(h=>console.log(h))"

-- העתק את ה-hash ועדכן:
UPDATE users SET password_hash = 'HASH_HERE' WHERE email = 'admin@optidelivery.com';
```

---

## 🚀 הפעלת BACKEND

```bash
cd backend
npm install
# ערוך את .env עם פרטי ה-MySQL שלך
npm run dev
# ✅ Server runs on http://localhost:3000
```

### קובץ `.env` - עדכן:
```
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=YOUR_MYSQL_PASSWORD    ← שנה כאן
DB_NAME=optidelivery
JWT_SECRET=optidelivery_secret_key
```

---

## 🅰️ הפעלת FRONTEND (Angular)

```bash
cd frontend

# אם Angular CLI לא מותקן:
npm install -g @angular/cli

npm install
ng serve
# ✅ App runs on http://localhost:4200
```

---

## 🌐 API Endpoints

### Auth
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/login` | Public | Login |
| POST | `/api/auth/register` | Manager | Create user |
| GET | `/api/auth/me` | Any | Current user |

### Orders
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| GET | `/api/orders` | Any | List orders (courier: own only) |
| GET | `/api/orders/stats` | Manager | Dashboard stats |
| GET | `/api/orders/:id` | Any | Single order |
| POST | `/api/orders` | Manager | Create order |
| PUT | `/api/orders/:id` | Manager | Update order |
| PATCH | `/api/orders/:id/status` | Any | Update status |
| DELETE | `/api/orders/:id` | Manager | Delete order |

### Users
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| GET | `/api/users` | Manager | All users |
| GET | `/api/users/couriers` | Any | Active couriers |
| PUT | `/api/users/:id` | Any | Update user |
| DELETE | `/api/users/:id` | Manager | Deactivate user |

### Customers
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| GET | `/api/customers` | Any | List customers |
| POST | `/api/customers` | Manager | Create customer |
| PUT | `/api/customers/:id` | Manager | Update customer |
| DELETE | `/api/customers/:id` | Manager | Delete customer |

### Notifications
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| GET | `/api/notifications` | Any | User's notifications |
| PATCH | `/api/notifications/:id/read` | Any | Mark as read |
| PATCH | `/api/notifications/read-all` | Any | Mark all read |

---

## 👥 סוגי משתמשים

| Feature | Manager 🔵 | Courier 🟢 |
|---------|-----------|-----------|
| Dashboard עם סטטיסטיקות | ✅ | ❌ |
| ניהול כל ההזמנות | ✅ | ❌ |
| יצירת הזמנות | ✅ | ❌ |
| הקצאת שליח | ✅ | ❌ |
| ניהול שליחים | ✅ | ❌ |
| ניהול לקוחות | ✅ | ❌ |
| צפייה בהזמנות שלו | ✅ | ✅ |
| עדכון סטטוס הזמנה | ✅ | ✅ (שלו בלבד) |
| התראות | ✅ | ✅ |

### סטטוסים שהשליח יכול לעדכן:
- `in_transit` → בדרך
- `delivered` → נמסר
- `failed` → נכשל

---

## 📊 טבלאות ה-DATABASE

```
users          → מנהלים ושליחים
vehicles       → רכבים
customers      → לקוחות
orders         → הזמנות
routes         → מסלולים
route_orders   → קשר מסלול-הזמנה
status_history → היסטוריית סטטוסים (audit log)
notifications  → התראות
```

---

## 🎨 Angular Components

כל component מכיל **3 קבצים**:

```
component-name/
├── component-name.component.ts    ← Logic
├── component-name.component.html  ← Template  
└── component-name.component.scss  ← Styles
```

---

## 🔔 מנגנון ההתראות

כאשר שליח מעדכן סטטוס הזמנה:
1. ה-Backend מעדכן את ה-`orders` table ב-MySQL
2. רשומה נוצרת ב-`status_history` table
3. התראה נשלחת לכל המנהלים ב-`notifications` table
4. ה-Frontend מבצע polling כל 30 שניות לבדיקת התראות חדשות
5. מספר ההתראות הלא-נקראות מוצג ב-Navbar (badge אדום)
