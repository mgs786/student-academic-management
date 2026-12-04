process.env.NODE_ENV = "development";
process.env.MONGO_URI = "mongodb://localhost:27017/sam";
process.env.ENABLE_GOOGLE_AUTH = "false";
process.env.IMPERSONATE_USER_EMAIL = "test@example.com";
process.env.JWT_SECRET = "testJwtSecret"; // Only variable that matters for testing degree requirement checking
process.env.CLIENT_URL = "http://localhost:5173";
process.env.PORT = "8000";
