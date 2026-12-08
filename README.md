# Smart Complaint Management System

A full-stack complaint management web application built with **HTML, CSS, Vanilla JavaScript**, **Node.js, Express.js**, and **MongoDB Atlas (Mongoose)**.

---

## Features

### User View (`frontend/index.html`)
- Submit complaints with Title, Category (`Technical`, `Maintenance`, `Billing`, `Other`), and Description.
- Automatically generates a unique `complaintId` (e.g., `CMP-8F3K2A`) and sets initial status to `Pending`.
- Persists complaints permanently in MongoDB Atlas.
- Track any complaint by its unique Complaint ID.
- View submitted complaints directly from MongoDB (data remains after refreshing the browser).

### Admin View (`frontend/admin.html`)
- Live dashboard counters: **Total Complaints**, **Pending**, **In Progress**, and **Resolved**.
- Search complaints by Complaint ID, title, or description.
- Filter complaints by **Category** and **Status**.
- Update complaint status (`Pending` → `In Progress` → `Resolved`) with permanent persistence in MongoDB.
- Full-details modal for reading long complaint descriptions.

---

## Project Structure

```text
ARJ/
├── .gitignore
├── README.md
├── backend/
│   ├── .env                  # Your private config (PORT, MONGODB_URI) - gitignored
│   ├── .env.example          # Template for environment variables
│   ├── package.json
│   ├── server.js             # Express app, static frontend serving, error handling
│   ├── config/
│   │   └── db.js             # Mongoose connection to MongoDB Atlas
│   ├── models/
│   │   └── Complaint.js      # Mongoose schema, validation, unique ID generator
│   └── routes/
│       └── complaintRoutes.js # REST API endpoints
└── frontend/
    ├── index.html            # User View
    ├── admin.html            # Admin View
    ├── css/
    │   └── styles.css        # Responsive design & status badge styling
    └── js/
        ├── utils.js          # Shared API helper, formatting, XSS-safe rendering
        ├── user.js           # User submission, tracking, and complaint list logic
        └── admin.js          # Admin counters, search, filters, status updates
```

---

## Setup & Running Locally

### 1. Install Backend Dependencies
```powershell
cd backend
npm.cmd install
```

### 2. Configure Environment Variables
Create `backend/.env` (copy `backend/.env.example`) and add your MongoDB Atlas connection string:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/smart_complaints?retryWrites=true&w=majority
```
*(Never commit `.env` or share your password. `.gitignore` already excludes `backend/.env`.)*

### 3. Start the Application (Backend + Frontend)
From the `backend/` folder:
```powershell
npm.cmd start
```
Then open in your browser:
- **User View:** `http://localhost:5000/`
- **Admin View:** `http://localhost:5000/admin.html`

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Check server and MongoDB connection status |
| `POST` | `/api/complaints` | Create a new complaint (auto-generates `complaintId`, status `Pending`) |
| `GET` | `/api/complaints` | List complaints (supports `?search=`, `?category=`, `?status=`) + dashboard counts |
| `GET` | `/api/complaints/:id` | Get a single complaint by `complaintId` (or MongoDB `_id`) |
| `PATCH` | `/api/complaints/:id/status` | Update status (`Pending`, `In Progress`, or `Resolved`) |

---

## Database Schema

**Database:** MongoDB Atlas  
**Collection:** complaints

Each complaint contains the following fields:

| Field | Data Type | Description |
|---|---|---|
| complaintId | String | Unique complaint ID |
| title | String | Complaint title |
| description | String | Complaint details |
| category | String | Technical, Maintenance, Billing or Other |
| status | String | Pending, In Progress or Resolved |
| createdAt | Date | Complaint creation timestamp |
| updatedAt | Date | Last update timestamp |

### Sample Complaint

```json
{
  "complaintId": "CMP-8F3K2A",
  "title": "Water Leakage in Laboratory",
  "description": "Water leakage near the college laboratory.",
  "category": "Maintenance",
  "status": "Pending"
}
```

---

## Bug Fixed

**Issue:** MongoDB Atlas connection failed with an authentication error.

**Cause:** Special angle brackets were mistakenly included around the database password in the MongoDB connection string.

**Solution:** Removed the unnecessary angle brackets and corrected the connection string.

**Result:** Successfully connected the Node.js backend to MongoDB Atlas.

---

## Deployment

The application is deployed using Render and MongoDB Atlas.

- **Live User Website:** https://smart-complaint-management-system-pczn.onrender.com
- **Admin Dashboard:** https://smart-complaint-management-system-pczn.onrender.com/admin.html
- **GitHub Repository:** https://github.com/kundannakshatra-prog/smart-complaint-management-system

---

## AI Usage Disclosure

AI tools were used to assist with understanding backend development, generating and improving code, debugging errors, and preparing project documentation.

The application was tested by submitting complaints, tracking complaint IDs, updating statuses, and verifying data persistence.
