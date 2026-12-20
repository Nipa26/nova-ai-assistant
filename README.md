# Nova AI – AI Chat Assistant

Nova AI is a full-stack AI chat application built with Laravel 12 and React. It integrates the Groq API to generate AI-powered responses and provides a modern, responsive chat interface with conversation history and streaming responses.

## Features

- User Registration and Login
- Secure API Authentication using Laravel Sanctum
- AI Chat powered by Groq API
- Real-time Streaming AI Responses (Server-Sent Events)
- Conversation History
- Create and Manage Conversations
- Rename Conversations
- Delete Conversations
- Context-aware AI Conversations
- Structured AI Responses
- Input Validation and Error Handling
- Responsive Dashboard UI
- Secure Logout

## Technologies Used

### Backend

- PHP 8.2+
- Laravel 12
- Laravel Sanctum
- MySQL
- OpenAI PHP Laravel Client
- Groq API

### Frontend

- React
- Vite
- JavaScript
- Tailwind CSS
- Axios
- React Router
- Lucide React
- React Hot Toast

## Project Structure

```text
nova-api/
│
├── backend/
│   ├── app/
│   ├── bootstrap/
│   ├── config/
│   ├── database/
│   ├── routes/
│   ├── .env.example
│   └── artisan
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── services/
│   │   └── ...
│   ├── .env.example
│   └── package.json
│
└── README.md
```

## Requirements

Before running this project, make sure you have:

- PHP 8.2 or higher
- Composer
- Node.js and npm
- MySQL
- Git
- Groq API Key

## Installation

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd nova-api
```

### 2. Backend Setup

```bash
cd backend
composer install
```

Create your environment file:

```bash
cp .env.example .env
```

Generate the application key:

```bash
php artisan key:generate
```

Configure your database in `backend/.env`:

```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=nova_ai
DB_USERNAME=root
DB_PASSWORD=
```

Configure Groq API:

```env
OPENAI_API_KEY=YOUR_GROQ_API_KEY
OPENAI_BASE_URL=https://api.groq.com/openai/v1
```

Set the model according to your backend configuration.

Run migrations:

```bash
php artisan migrate
```

Start the Laravel development server:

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
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000/api
```

Start the React development server:

```bash
npm run dev
```

Frontend will run at the URL displayed by Vite, usually:

```text
http://localhost:5173
```

## API Endpoints

All protected endpoints require a valid Sanctum Bearer Token.

### Authentication

| Method | Endpoint        | Description            |
| ------ | --------------- | ---------------------- |
| POST   | `/api/register` | Register a new user    |
| POST   | `/api/login`    | Login                  |
| POST   | `/api/logout`   | Logout                 |
| GET    | `/api/user`     | Get authenticated user |

### AI Chat

| Method | Endpoint           | Description                               |
| ------ | ------------------ | ----------------------------------------- |
| POST   | `/api/chat`        | Send a message and receive an AI response |
| POST   | `/api/chat/stream` | Receive a streamed AI response            |

### Conversations

| Method | Endpoint                  | Description              |
| ------ | ------------------------- | ------------------------ |
| GET    | `/api/conversations`      | Get conversation history |
| GET    | `/api/conversations/{id}` | Get conversation details |
| PUT    | `/api/conversations/{id}` | Rename a conversation    |
| DELETE | `/api/conversations/{id}` | Delete a conversation    |

## Environment Variables

Never commit actual `.env` files or API keys to GitHub.

Keep your API credentials private and use environment variables for configuration.

## Development

Run the backend and frontend in separate terminals:

**Backend:**

```bash
cd backend
php artisan serve
```

**Frontend:**

```bash
cd frontend
npm run dev
```

## Future Improvements

- Markdown response rendering
- Code syntax highlighting
- Copy AI response
- Regenerate AI response
- Export conversations
- User profile management
- Production deployment

## License

This project is currently developed as a personal portfolio project.
