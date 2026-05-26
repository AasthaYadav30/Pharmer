// ============================================
//   PHARMER — auth.js
//   Handles Login and Signup from frontend
// ============================================

const SERVER = "https://pharmer.onrender.com";


// ============================================
//   FUNCTION: showTab
//   Switches between Login and Signup forms
// ============================================

function showTab(tab) {
  // Hide both forms first
  document.getElementById("loginForm").classList.add("hidden");
  document.getElementById("signupForm").classList.add("hidden");

  // Remove active from both tabs
  document.querySelectorAll(".auth-tab").forEach(t => t.classList.remove("active"));

  // Show the right form and activate tab
  if (tab === "login") {
    document.getElementById("loginForm").classList.remove("hidden");
    document.querySelectorAll(".auth-tab")[0].classList.add("active");
  } else {
    document.getElementById("signupForm").classList.remove("hidden");
    document.querySelectorAll(".auth-tab")[1].classList.add("active");
  }
}


// ============================================
//   FUNCTION: handleSignup
//   Sends signup data to our server
// ============================================

async function handleSignup() {
  // Get values from form
  const name     = document.getElementById("signupName").value.trim();
  const email    = document.getElementById("signupEmail").value.trim();
  const password = document.getElementById("signupPassword").value.trim();
  const errorBox = document.getElementById("signupError");

  // Clear old errors
  errorBox.textContent = "";

  // Basic check
  if (!name || !email || !password) {
    errorBox.textContent = "Please fill all fields!";
    return;
  }

  try {
    // Send data to our server
    const response = await fetch(`${SERVER}/api/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password })
    });

    const data = await response.json();

    if (data.success) {
      // Save token and user info in browser
      localStorage.setItem("pharmer_token", data.token);
      localStorage.setItem("pharmer_user",  JSON.stringify(data.user));

      // Go to main website
      window.location.href = "index.html";
    } else {
      errorBox.textContent = data.message;
    }

  } catch (error) {
    errorBox.textContent = "Server error! Make sure server is running.";
  }
}


// ============================================
//   FUNCTION: handleLogin
//   Sends login data to our server
// ============================================

async function handleLogin() {
  const email    = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  const errorBox = document.getElementById("loginError");

  errorBox.textContent = "";

  if (!email || !password) {
    errorBox.textContent = "Please fill all fields!";
    return;
  }

  try {
    const response = await fetch(`${SERVER}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await response.json();

    if (data.success) {
      localStorage.setItem("pharmer_token", data.token);
      localStorage.setItem("pharmer_user",  JSON.stringify(data.user));
      window.location.href = "index.html";
    } else {
      errorBox.textContent = data.message;
    }

  } catch (error) {
    errorBox.textContent = "Server error! Make sure server is running.";
  }
}


// ============================================
//   AUTO CHECK: If already logged in
//   redirect straight to index.html
// ============================================

const token = localStorage.getItem("pharmer_token");
if (token) {
  window.location.href = "index.html";
}