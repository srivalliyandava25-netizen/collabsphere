# 🤝 CollabSphere

### A Collaborative Project Management Platform

CollabSphere is a full-stack web application designed to make project collaboration and task management easier. It provides a shared workspace where users can organize projects, manage tasks, handle invitations, and collaborate efficiently.

The goal of CollabSphere is to bring project-related activities together in one place and make teamwork more organized.

---

## ✨ Key Features

- **User Authentication:** User registration and login.
- **Project Management:** Create, organize, and manage projects.
- **Task Management:** Create tasks and track project progress.
- **Team Collaboration:** Collaborate through shared project workspaces.
- **Invitations:** Invite users to collaborate on projects.
- **Markdown Notes:** Create and manage project-related notes.
- **Dashboard:** View project information and activities in one place.

---

## 🛠️ Tech Stack

**Frontend**
- React.js
- JavaScript
- React Router
- Vite
- React Markdown

**Backend**
- Node.js
- Express.js

**Database**
- MongoDB
- Mongoose

**Authentication & Security**
- JSON Web Token (JWT)
- bcrypt

**Tools**
- Git and GitHub
- Postman
- Visual Studio Code

---

## 📸 Screenshots

### Landing Page

![CollabSphere Landing Page](PASTE_GITHUB_IMAGE_URL_HERE)

---

## ⚙️ Installation & Setup

Follow these steps to run CollabSphere locally.

### Prerequisites

- Node.js (v20.19.0 or later)
- npm
- MongoDB database

### 1. Clone the Repository

```bash
git clone https://github.com/srivalliyandava25-netizen/collabsphere.git
cd collabsphere
```

### 2. Install Frontend Dependencies

From the project root directory:

```bash
npm install
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the `backend` directory.

Add the environment variables required by your backend configuration. For example:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Replace the placeholder values with your own credentials. Check your backend source code for the exact environment variable names.

**Never commit your actual database credentials or secret keys.**

### 5. Start the Backend

From the `backend` directory:

```bash
npm run dev
```

### 6. Start the Frontend

Open another terminal and navigate to the project root:

```bash
npm run dev
```

Open the local URL displayed by Vite in your terminal.

---

## 📁 Project Structure

```text
CollabSphere/
│
├── backend/
│   ├── src/
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── src/
│   ├── public/
│   └── vite.config.js
│
├── package.json
└── README.md
```

The application separates frontend and backend code to keep development organized and maintainable. The folder structure above is a simplified overview.

---

## 🌐 Live Demo

Explore the deployed application:

**[Visit CollabSphere](https://collabsphere-amber.vercel.app/)**

---

## 🎯 Project Goals

- Make project organization easier.
- Improve team collaboration.
- Provide a shared space for managing tasks and notes.
- Build practical experience in full-stack application development.

---

## 👩‍💻 Developer

**Srivalli Yandava**

- GitHub: [srivalliyandava25-netizen](https://github.com/srivalliyandava25-netizen)
- LinkedIn: [Connect with me](https://www.linkedin.com/in/srivalli-yandava-b1a383377/)

---

<p align="center">
  <b>Built with dedication to make collaboration easier. 🚀</b>
</p>
