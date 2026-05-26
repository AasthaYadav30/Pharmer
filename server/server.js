// ============================================
//   PHARMER — server.js
//   This is our backend server!
//   It handles Login and Signup
// ============================================

const express = require("express");
const cors    = require("cors");
const bcrypt  = require("bcryptjs");
const jwt     = require("jsonwebtoken");
const fs      = require("fs");
const path    = require("path");

const app    = express();
const PORT = process.env.PORT || 3000;

// This is our secret key for making tokens
// In a real project keep this very secret!
const JWT_SECRET = "pharmer_secret_key_2025";

// Path to our users database file
const USERS_FILE = path.join(__dirname, "users.json");


// ============================================
//   MIDDLEWARE
//   These run on every request automatically
// ============================================

// Allows our HTML frontend to talk to server
app.use(cors());

// Allows server to read JSON data sent to it
app.use(express.json());

// Serve our frontend files (HTML, CSS, JS)
// This means our server also hosts the website!
app.use(express.static(path.join(__dirname, "..")));


// ============================================
//   HELPER: Read users from file
// ============================================

function getUsers() {
  try {
    const data = fs.readFileSync(USERS_FILE, "utf8");
    return JSON.parse(data);
  } catch {
    return [];
  }
}


// ============================================
//   HELPER: Save users to file
// ============================================

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}


// ============================================
//   ROUTE: POST /api/signup
//   When user fills signup form and clicks
//   Sign Up — this runs
// ============================================

app.post("/api/signup", async (req, res) => {
  // req.body = data sent from the form
  const { name, email, password } = req.body;

  // Check all fields are filled
  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: "All fields are required!"
    });
  }

  // Check password length
  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 6 characters!"
    });
  }

  // Load existing users
  const users = getUsers();

  // Check if email already exists
  const existing = users.find(u => u.email === email);
  if (existing) {
    return res.status(400).json({
      success: false,
      message: "This email is already registered!"
    });
  }

  // Encrypt the password before saving
  // "10" = how many times to scramble it
  const hashedPassword = await bcrypt.hash(password, 10);

  // Create new user object
  const newUser = {
    id: Date.now().toString(),  // unique ID using timestamp
    name,
    email,
    password: hashedPassword,   // never save plain password!
    createdAt: new Date().toISOString()
  };

  // Add to users array and save
  users.push(newUser);
  saveUsers(users);

  // Create a login token for this user
  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, name: newUser.name },
    JWT_SECRET,
    { expiresIn: "7d" }  // token expires in 7 days
  );

  // Send success response back to frontend
  res.json({
    success: true,
    message: "Account created successfully!",
    token,
    user: { id: newUser.id, name: newUser.name, email: newUser.email }
  });
});


// ============================================
//   ROUTE: POST /api/login
//   When user fills login form and clicks
//   Login — this runs
// ============================================

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required!"
    });
  }

  // Load users and find matching email
  const users  = getUsers();
  const user   = users.find(u => u.email === email);

  // If no user found
  if (!user) {
    return res.status(400).json({
      success: false,
      message: "No account found with this email!"
    });
  }

  // Compare entered password with stored hash
  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    return res.status(400).json({
      success: false,
      message: "Incorrect password!"
    });
  }

  // Create token
  const token = jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.json({
    success: true,
    message: "Login successful!",
    token,
    user: { id: user.id, name: user.name, email: user.email }
  });
});


// ============================================
//   ROUTE: GET /api/me
//   Checks if user is still logged in
//   using their token
// ============================================

app.get("/api/me", (req, res) => {
  // Token comes in the Authorization header
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Not logged in!"
    });
  }

  try {
    // Verify the token is valid
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ success: true, user: decoded });
  } catch {
    res.status(401).json({
      success: false,
      message: "Session expired, please login again!"
    });
  }
});


// ============================================
//   START THE SERVER
// ============================================

app.listen(PORT, () => {
  console.log(`✅ Pharmer server running at http://localhost:${PORT}`);
  console.log(`📂 Serving files from: ${path.join(__dirname, "..")}`);
});