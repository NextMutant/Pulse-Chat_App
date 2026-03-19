# Chat App

![PULSE](./backend/uploads/Chat.png)

## Introduction

Chat App is a real-time messaging application that allows users to communicate instantly through private and group chats. Built with modern web technologies, it features rich messaging capabilities including text, images, emojis, GIFs, and reactions, along with push notifications and link previews.

## Tech Stack

### Backend
- 🚀 **Node.js** - Runtime environment
- 🌐 **Express.js** - Web framework
- 🍃 **MongoDB** - Database
- 🔌 **Socket.io** - Real-time communication
- 🔐 **Passport.js** - Authentication
- ☁️ **Cloudinary** - Image storage
- 🔔 **Web Push** - Push notifications
- 📡 **JWT** - Token-based authentication

### Frontend
- ⚛️ **React** - UI library
- 📘 **TypeScript** - Type safety
- ⚡ **Vite** - Build tool
- 🎨 **Tailwind CSS** - Styling
- 🔌 **Socket.io-client** - Real-time client
- 📡 **Axios** - HTTP client
- 😊 **Emoji Mart** - Emoji picker
- 🎯 **Lucide React** - Icons

## Features

- 🔐 **Authentication**: Google OAuth login with secure JWT tokens
- 💬 **Real-time Messaging**: Instant message delivery with Socket.io
- 👥 **Group Chats**: Create and manage group conversations
- 📸 **Media Sharing**: Upload and share images in chats
- 😄 **Emoji Support**: Rich emoji picker for expressive messaging
- 🎥 **GIF Integration**: Send animated GIFs in conversations
- ❤️ **Message Reactions**: React to messages with emojis
- 🔗 **Link Previews**: Automatic preview of shared links
- 🔔 **Push Notifications**: Browser push notifications for new messages
- ⌨️ **Typing Indicators**: See when others are typing
- 🔍 **User Search**: Find and connect with other users
- 👤 **Profile Management**: Update avatar and profile information
- 🎨 **Themes**: Light and dark theme support
- ✅ **Read Receipts**: Mark messages as read
- ✏️ **Message Editing**: Edit sent messages
- 🗑️ **Message Deletion**: Delete messages
- 📱 **Shared Media**: View all shared images in a conversation
- 📱 **Responsive Design**: Works on desktop and mobile devices

## How to Setup and Start the Project

### Prerequisites

- Node.js (v16 or higher)
- MongoDB (local or cloud instance like MongoDB Atlas)
- Google OAuth credentials (for authentication)

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the backend directory with the following variables:
   ```
   MONGODB_URI=your_mongodb_connection_string
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   JWT_SECRET=your_jwt_secret
   CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
   CLOUDINARY_API_KEY=your_cloudinary_api_key
   CLOUDINARY_API_SECRET=your_cloudinary_api_secret
   VAPID_PUBLIC_KEY=your_vapid_public_key
   VAPID_PRIVATE_KEY=your_vapid_private_key
   FRONTEND_URL=http://localhost:5173
   ```

4. Start the backend server:
   ```bash
   npm run dev
   ```

   The backend will run on `http://localhost:3000`

### Frontend Setup

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

   The frontend will run on `http://localhost:5173`

### Usage

1. Open your browser and go to `http://localhost:5173`
2. Click "Login with Google" to authenticate
3. Start chatting with other users or create group chats
4. Enjoy real-time messaging with all the features!

### Building for Production

To build the frontend for production:

```bash
cd frontend
npm run build
```

The built files will be in the `dist` directory.</content>
<parameter name="filePath">d:\WorkingProject\Chat App\README.md