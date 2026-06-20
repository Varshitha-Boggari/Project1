# Farm2Home Backend API

Farm2Home is a platform connecting farmers directly to consumers, enabling fresh farm produce to reach homes without intermediaries.

## 🚀 Features

- **User Authentication**: Email-based signup/login with JWT tokens
- **Email OTP Verification**: OTP-based signup, login, and password reset
- **Profile Management**: User profiles with customizable settings
- **Role-based Access**: Customer, Farmer, and Admin roles
- **Cloudinary Integration**: Profile image uploads with UUID naming
- **Supabase Integration**: PostgreSQL database with Row Level Security

## 📁 Project Structure

```
Farm2Home Backend/
├── package.json          # Dependencies
├── tsconfig.json         # TypeScript config
├── Tables.sql            # Database schema
├── .env.example          # Environment variables template
└── src/
    ├── server.ts         # Express app entry point
    ├── config/
    │   ├── supabase.ts   # Supabase client configuration
    │   ├── cloudinary.ts # Cloudinary image upload
    │   └── email.ts      # Nodemailer SMTP service
    ├── services/
    │   └── otp.ts        # OTP generation & verification
    ├── controllers/
    │   ├── auth.ts       # Authentication logic
    │   ├── otp.ts        # OTP controller
    │   └── upload.ts     # Image upload controller
    ├── routes/
    │   ├── auth.ts       # Auth route definitions
    │   ├── otp.ts        # OTP route definitions
    │   └── upload.ts     # Upload route definitions
    ├── middleware/
    │   └── auth.ts       # JWT verification middleware
    ├── utils/
    │   ├── jwt.ts        # Token utilities
    │   └── validation.ts # Joi validation schemas
    └── types/
        └── auth.ts       # TypeScript interfaces
```

## 🛠️ Setup Instructions

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

### 1. Install Dependencies

```bash
cd "Farm2Home Backend"
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required variables:
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Service role key (from Supabase settings)
- `JWT_SECRET` - A secure random string for JWT signing

Email OTP variables (optional but recommended):
- `SMTP_HOST` - Gmail: `smtp.gmail.com`
- `SMTP_PORT` - TLS: `587`
- `SMTP_USER` - Your Gmail address
- `SMTP_PASSWORD` - Gmail App Password (16 characters)
- `OTP_LENGTH` - OTP digits (default: 6)
- `OTP_EXPIRY_MINUTES` - Expiry time (default: 5)

### 3. Setup Database

Run the `Tables.sql` file in your Supabase SQL Editor to create all tables.

### 4. Start Development Server

```bash
npm run dev
```

Server runs at `http://localhost:5000`

## 📡 API Endpoints

### Authentication (Password-based)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/auth/signup` | Register new user | No |
| POST | `/api/auth/login` | Login user | No |
| GET | `/api/auth/me` | Get current user | Yes |
| PUT | `/api/auth/profile` | Update profile | Yes |
| POST | `/api/auth/logout` | Logout user | Yes |
| POST | `/api/auth/check-email` | Check if email exists | No |
| POST | `/api/auth/check-phone` | Check if phone exists | No |

### OTP Authentication (Email-based)

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/otp/signup/send` | Send signup OTP | No |
| POST | `/api/otp/signup/verify` | Verify OTP & create account | No |
| POST | `/api/otp/login/send` | Send login OTP | No |
| POST | `/api/otp/login/verify` | Verify OTP & login | No |
| POST | `/api/otp/forgot-password/send` | Send reset OTP | No |
| POST | `/api/otp/forgot-password/verify` | Verify reset OTP | No |
| POST | `/api/otp/forgot-password/reset` | Reset password | No |
| POST | `/api/otp/resend` | Resend OTP | No |
| GET | `/api/otp/status/:email/:purpose` | Check OTP status | No |

### Upload

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/upload/profile-image` | Upload profile image | Yes |
| GET | `/api/upload/profile-image` | Get profile image URL | Yes |
| DELETE | `/api/upload/profile-image` | Delete profile image | Yes |

### Signup Request

```json
POST /api/auth/signup
{
  "email": "user@example.com",
  "password": "Password123",
  "phone": "9876543210",
  "username": "johndoe"
}
```

### Login Request

```json
POST /api/auth/login
{
  "email": "user@example.com",
  "password": "Password123"
}
```

### Response Format

```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "username": "johndoe",
    "role": "customer",
    "is_verified": false
  }
}
```

## 🔒 Authentication

Use Bearer token in Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

## 📊 Database Schema

The `Tables.sql` file creates the following tables:

- **profiles** - User profile information
- **user_addresses** - Delivery addresses
- **categories** - Product categories
- **farmers** - Farmer-specific data
- **products** - Farm products
- **product_images** - Product photos
- **orders** - Customer orders
- **order_items** - Items in orders
- **reviews** - Product reviews
- **wishlists** - User favorites
- **otp_verifications** - Email OTP for signup/login/password reset

All tables have Row Level Security (RLS) enabled.

## 📧 Email OTP Flow

### Signup with OTP

1. User submits signup form → `POST /api/otp/signup/send`
2. Backend validates data, stores temporarily, sends OTP via email
3. User enters OTP → `POST /api/otp/signup/verify`
4. Account created, user logged in automatically

### Login with OTP (Alternative to Password)

1. User enters email → `POST /api/otp/login/send`
2. OTP sent to email
3. User enters OTP → `POST /api/otp/login/verify`
4. User logged in

### Forgot Password

1. User enters email → `POST /api/otp/forgot-password/send`
2. OTP sent to email
3. User verifies → `POST /api/otp/forgot-password/verify`
4. User sets new password → `POST /api/otp/forgot-password/reset`

## 🏃 Scripts

```bash
npm run dev      # Start development server with hot reload
npm run build    # Build TypeScript to JavaScript
npm run start    # Start production server
npm run lint     # Run ESLint
```

## 📝 License

ISC
