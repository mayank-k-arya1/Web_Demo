# Portfolio Website with Multi-Factor Authentication

A secure portfolio website featuring user authentication with 2FA (TOTP) and master code backup.

## Features ✨

### Security
- **User Registration & Login** with bcrypt password hashing
- **Two-Factor Authentication (2FA)** using TOTP (Time-based One-Time Password)
- **Authenticator App Support** - Works with Google Authenticator, Authy, Microsoft Authenticator, etc.
- **Master Code Backup** - Emergency access if you lose your authenticator device
- **JWT Authentication** - Secure token-based sessions
- **Protected Routes** - Portfolio only accessible after authentication

### Portfolio Features
- Responsive design
- About section
- Projects showcase
- Skills display
- Contact form
- Clean, modern UI with dark theme

## Tech Stack 🛠️

### Frontend
- HTML5
- CSS3 (Modern CSS with gradients and animations)
- Vanilla JavaScript (ES6+)

### Backend
- Node.js
- Express.js
- MongoDB (Database)
- JWT for authentication
- Speakeasy (2FA TOTP generation)
- QRCode (QR code generation)
- Bcrypt (Password hashing)

## Prerequisites 📋

Before you begin, ensure you have installed:
- **Node.js** (v14 or higher) - [Download here](https://nodejs.org/)
- **MongoDB** (v4.4 or higher) - [Download here](https://www.mongodb.com/try/download/community)
- **Authenticator App** on your phone:
  - Google Authenticator (iOS/Android)
  - Authy (iOS/Android)
  - Microsoft Authenticator (iOS/Android)
  - Or any TOTP-compatible app

## Installation & Setup 🚀

### 1. Install MongoDB

**Windows:**
- Download MongoDB Community Server
- Install and run as a service
- MongoDB runs on `mongodb://localhost:27017` by default

**Mac:**
```bash
brew tap mongodb/brew
brew install mongodb-community
brew services start mongodb-community
```

**Linux:**
```bash
sudo apt-get install mongodb
sudo systemctl start mongodb
```

### 2. Install Project Dependencies

```bash
cd PortfolioWebsite
npm install
```

This will install:
- express (Web server)
- cors (Cross-origin resource sharing)
- bcryptjs (Password hashing)
- jsonwebtoken (JWT tokens)
- speakeasy (2FA TOTP)
- qrcode (QR code generation)
- mongoose (MongoDB ODM)

### 3. Start the Server

```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

You should see:
```
Server running on http://localhost:3000
Connected to MongoDB
```

### 4. Access the Website

Open your browser and go to:
```
http://localhost:3000
```

## How to Use 📖

### First Time Registration

1. **Open the website** at `http://localhost:3000`
2. **Click "Register"** on the login page
3. **Fill in the form:**
   - Username (unique)
   - Email
   - Password (choose a strong password)
4. **Click "Register"**
5. **Set up 2FA:**
   - A QR code will appear
   - Open your authenticator app
   - Scan the QR code
   - **IMPORTANT:** Save the Master Code shown (write it down securely!)
   - Enter the 6-digit code from your authenticator app
6. **Click "Verify"**
7. You're in! Browse your portfolio

### Logging In

1. **Enter username and password**
2. **Click "Login"**
3. **Enter 2FA code:**
   - Open your authenticator app
   - Enter the current 6-digit code
   - OR check "Use Master Code" and enter your master code
4. **Click "Verify"**
5. Access granted!

### Using the Portfolio

Once logged in, you can:
- View your About section
- Browse Projects
- Check Skills
- Send messages via Contact form
- **Logout** when done (top right)

## Project Structure 📁

```
PortfolioWebsite/
├── public/
│   ├── index.html          # Login/Register page
│   ├── portfolio.html      # Main portfolio page (protected)
│   ├── styles.css          # All CSS styles
│   ├── auth.js            # Authentication JavaScript
│   └── portfolio.js        # Portfolio page JavaScript
├── server.js               # Express server & API routes
├── package.json            # Dependencies
└── README.md              # This file
```

## API Endpoints 🔌

### Authentication Routes

**POST /api/auth/register**
- Body: `{ username, email, password }`
- Returns: QR code, master code, temp token

**POST /api/auth/login**
- Body: `{ username, password }`
- Returns: temp token for MFA

**POST /api/auth/verify-mfa**
- Body: `{ tempToken, code, useMasterCode }`
- Returns: JWT token

### Protected Routes

**POST /api/contact**
- Headers: `Authorization: Bearer <token>`
- Body: `{ name, email, message }`
- Saves contact message to database

**GET /api/user/profile**
- Headers: `Authorization: Bearer <token>`
- Returns: User profile data

## Database Schema 💾

### User Collection
```javascript
{
  username: String (unique),
  email: String (unique),
  password: String (hashed),
  mfaSecret: String (base32),
  masterCode: String (hashed),
  createdAt: Date
}
```

### Contact Collection
```javascript
{
  name: String,
  email: String,
  message: String,
  userId: ObjectId (ref: User),
  createdAt: Date
}
```

## Security Features 🔒

1. **Password Hashing**: Bcrypt with salt rounds
2. **JWT Tokens**: 7-day expiration
3. **TOTP 2FA**: 30-second time window, 2-period tolerance
4. **Master Code**: Hashed backup recovery method
5. **Session Management**: Token-based authentication
6. **Input Validation**: Server-side validation for all inputs

## Troubleshooting 🔧

### MongoDB Connection Failed
```
Error: Connection refused
```
**Solution:** Make sure MongoDB is running
```bash
# Check if MongoDB is running
mongosh

# If not, start it
# Mac: brew services start mongodb-community
# Linux: sudo systemctl start mongodb
# Windows: Check Services for MongoDB
```

### Port 3000 Already in Use
```
Error: listen EADDRINUSE :::3000
```
**Solution:** Change the port in `server.js` or kill the process using port 3000

### QR Code Not Showing
- Check browser console for errors
- Make sure QRCode library is installed: `npm install qrcode`

### Invalid 2FA Code
- Make sure your phone's time is synchronized
- TOTP codes are time-based, so time sync is crucial
- Try the master code as backup

### Lost Authenticator Access
- Use your master code to login
- The master code was shown during registration
- If lost, you'll need to create a new account

## Customization 🎨

### Change Colors
Edit `styles.css` CSS variables:
```css
:root {
    --primary-color: #6366f1;    /* Change primary color */
    --secondary-color: #8b5cf6;  /* Change secondary color */
    /* ... other colors */
}
```

### Add More Portfolio Sections
Edit `portfolio.html` and add new sections following the existing pattern.

### Change JWT Secret
In production, set environment variable:
```bash
export JWT_SECRET="your-super-secret-key"
```

Or change in `server.js`:
```javascript
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
```

## Production Deployment 🌐

### Important Security Steps:

1. **Change JWT Secret:**
   ```bash
   export JWT_SECRET="random-long-secure-string"
   ```

2. **Use Environment Variables:**
   ```bash
   export MONGODB_URI="mongodb://your-production-db"
   export PORT=3000
   ```

3. **Enable HTTPS** (required for production)

4. **Set up proper CORS:**
   ```javascript
   app.use(cors({
       origin: 'https://yourdomain.com'
   }));
   ```

5. **Use MongoDB Atlas** (cloud database) instead of local MongoDB

## Future Enhancements 🚀

Potential additions:
- Email verification during registration
- Password reset functionality
- User profile editing
- Project CRUD operations
- File upload for project images
- Admin panel
- Rate limiting for API endpoints
- Session timeout warnings
- Biometric authentication

## License 📄

This is a sample project for educational purposes. Feel free to use and modify as needed.

## Support 💬

For issues or questions:
1. Check this README
2. Review the code comments
3. Check MongoDB and Node.js are running
4. Verify all dependencies are installed

---

**Security Note:** This implementation uses iText for QR codes and Speakeasy for TOTP. Both are widely used and secure. Always keep your master code safe and never share it!
