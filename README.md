# 🤖 Nova AI Assistant

An AI-powered conversational assistant built with **Laravel 12, React, and OpenAI API**.

Nova AI aims to provide an intelligent, modern, and user-friendly AI chat experience with real-time responses, conversation management, and AI-powered workflows.

## 🚀 Tech Stack

### Frontend

- React.js
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Lucide React
- React Hot Toast

### Backend

- Laravel 12
- PHP
- RESTful API

### Database

- MySQL

### AI Integration

- OpenAI API

## ✨ Features

### Implemented

- [x] Laravel 12 Backend Setup
- [x] React + Vite Frontend Setup
- [x] Frontend and Backend Project Structure

### Planned Features

- [ ] User Registration and Login
- [ ] AI-Powered Chat Assistant
- [ ] OpenAI API Integration
- [ ] Real-Time Streaming Responses
- [ ] Conversation History
- [ ] Create, Rename and Delete Chats
- [ ] System Prompt Management
- [ ] Structured JSON Responses
- [ ] AI Response Validation
- [ ] User Dashboard
- [ ] Admin Dashboard
- [ ] Dark and Light Mode
- [ ] Responsive Design

## 📁 Project Structure

```text
nova-ai-assistant/
│
├── backend/
│   ├── app/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   ├── routes/
│   └── ...
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── ...
│
└── README.md
```

## ⚙️ Installation

### 1. Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/nova-ai-assistant.git
```

### 2. Backend Setup

```bash
cd nova-ai-assistant/backend

composer install

copy .env.example .env

php artisan key:generate
```

Configure your database credentials in `.env`.

Run migrations:

```bash
php artisan migrate
```

Start Laravel server:

```bash
php artisan serve
```

Backend URL:

```text
http://127.0.0.1:8000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd nova-ai-assistant/frontend

npm install

npm run dev
```

Frontend URL:

```text
http://localhost:5173

```

## 🎯 Project Goals

Nova AI is being developed to demonstrate practical experience in:

- Full-stack application development
- AI and LLM API integration
- Prompt engineering and context management
- Structured AI outputs
- Streaming AI responses
- Backend API development
- Secure authentication and data management
