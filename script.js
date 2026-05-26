// ============================================
//   PHARMER — script.js (Complete Version)
// ============================================

// Groq — for medicine search and symptom checker (text)
const GROQ_KEY   = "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";
const GROQ_URL   = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "llama-3.3-70b-versatile";

// Gemini — for image scanning only
const GEMINI_KEY = "AIzaSyCPjLpNDqP0oSPXyEye3gWFg8SqHSSZ4jk";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`;

const SERVER = "https://pharmer.onrender.com";


// ============================================
//   CHECK LOGIN
//   If user is not logged in, send them
//   to the login page automatically
// ============================================

function checkAuth() {
  const token = localStorage.getItem("pharmer_token");
  const user  = JSON.parse(localStorage.getItem("pharmer_user") || "null");

  if (!token || !user) {
    window.location.href = "auth.html";
    return;
  }

  // Show user name in navbar + logout button
  const navRight = document.querySelector(".nav-right");
  navRight.innerHTML = `
    <div class="nav-user">
      <span class="nav-user-name">Hi, ${user.name.split(" ")[0]}!</span>
      <button class="logout-btn" onclick="logout()">Logout</button>
    </div>
  `;
}

function logout() {
  localStorage.removeItem("pharmer_token");
  localStorage.removeItem("pharmer_user");
  window.location.href = "auth.html";
}

// Run check immediately when page loads
checkAuth();


// ============================================
//   FUNCTION: callAI (Groq — text only)
//   Sends a text question to Groq AI
//   and returns the answer
// ============================================

async function callAI(prompt) {
  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${GROQ_KEY}`
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1024,
      temperature: 0.7
    })
  });

  const data = await response.json();

  if (data.error) throw new Error(data.error.message);

  return data.choices[0].message.content;
}


// ============================================
//   FUNCTION: showLoading
//   Shows a spinning loader while AI thinks
// ============================================

function showLoading(boxId) {
  const box = document.getElementById(boxId);
  box.className = "result-box";
  box.innerHTML = `<div class="loading">Getting information...</div>`;
}


// ============================================
//   FUNCTION: showResult
//   Shows the AI answer nicely formatted
// ============================================

function showResult(boxId, text) {
  const box = document.getElementById(boxId);
  box.className = "result-box has-result";

  // **bold text** → <strong>bold text</strong>
  // new lines → <br>
  const formatted = text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br>");

  box.innerHTML = formatted;
}


// ============================================
//   FUNCTION: searchMedicine
//   Runs when user clicks Search button
//   on Medicine Search card or Scan card
// ============================================

async function searchMedicine(source) {
  const inputId  = source === "scan" ? "scanMedicineInput" : "medicineInput";
  const resultId = source === "scan" ? "scanResult"        : "medicineResult";

  const medicine = document.getElementById(inputId).value.trim();

  if (!medicine) {
    alert("Please enter a medicine name first!");
    return;
  }

  showLoading(resultId);

  const prompt = `
You are a professional pharmacist assistant.
The user wants information about the medicine: "${medicine}"

Please provide the following in a clear format:

**Medicine Name:** ${medicine}

**What it is used for (Advantages):**
List the main medical uses and benefits.

**Disadvantages / Precautions:**
List important warnings and who should avoid it.

**Side Effects:**
List common and serious side effects.

**Dosage (General):**
Typical dosage information for adults.

**Important Warning:**
One key safety reminder.

Keep it clear, simple, and easy to understand for a general user.
End with: "Always consult a doctor before taking any medicine."
`;

  try {
    const reply = await callAI(prompt);
    showResult(resultId, reply);
  } catch (error) {
    const box = document.getElementById(resultId);
    box.className = "result-box has-result";
    box.innerHTML = `❌ Error: ${error.message}`;
  }
}


// ============================================
//   FUNCTION: checkSymptom
//   Runs when user clicks Check button
//   on Symptom Checker card
// ============================================

async function checkSymptom() {
  const symptom = document.getElementById("symptomInput").value.trim();

  if (!symptom) {
    alert("Please describe your symptoms first!");
    return;
  }

  showLoading("symptomResult");

  const prompt = `
You are a helpful medical information assistant.
The user is experiencing these symptoms: "${symptom}"

Please provide the following:

**Possible Conditions:**
List 3-5 possible health conditions that match these symptoms, from most likely to least likely.

**For each condition explain:**
- What it is (1 line)
- Other symptoms to watch for

**General Advice:**
What the person can do at home to feel better.

**When to See a Doctor Immediately:**
List warning signs that need urgent medical attention.

Keep the language simple and easy to understand.
End with: "This is not a medical diagnosis. Please consult a doctor for proper evaluation."
`;

  try {
    const reply = await callAI(prompt);
    showResult("symptomResult", reply);
  } catch (error) {
    const box = document.getElementById("symptomResult");
    box.className = "result-box has-result";
    box.innerHTML = `❌ Error: ${error.message}`;
  }
}


// ============================================
//   FUNCTION: scanMedicine
//   Runs when user uploads a photo
//   Uses Gemini AI which supports images!
// ============================================

async function scanMedicine(event) {
  const file = event.target.files[0];
  if (!file) return;

  showLoading("scanResult");

  // Convert image to base64 text
  const base64   = await toBase64(file);
  const mimeType = file.type; // "image/jpeg" or "image/png"

  const prompt = `You are a professional pharmacist assistant.
Look at this medicine image carefully.
Identify the medicine name from the packaging, label, or strip.

Then provide:

**Medicine Identified:** (name you found)

**What it is used for (Advantages):**
Main uses and benefits.

**Disadvantages / Precautions:**
Important warnings.

**Side Effects:**
Common and serious side effects.

**Dosage (General):**
Typical adult dosage.

If you cannot identify the medicine clearly, say so honestly.
End with: "Always consult a doctor before taking any medicine."`;

  try {
    // Gemini supports images — send image + question together
    const response = await fetch(GEMINI_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
          parts: [
            {
              inline_data: {
                mime_type: mimeType,
                data: base64
              }
            },
            { text: prompt }
          ]
        }]
      })
    });

    const data = await response.json();

    if (data.error) throw new Error(data.error.message);

    showResult("scanResult", data.candidates[0].content.parts[0].text);

  } catch (error) {
    const box = document.getElementById("scanResult");
    box.className = "result-box has-result";
    box.innerHTML = `❌ Could not scan image. Error: ${error.message}`;
  }
}


// ============================================
//   FUNCTION: loadNews
//   Fetches real health news daily
//   using NewsAPI (free)
// ============================================

async function loadNews() {
  const newsGrid = document.querySelector(".news-grid");
  if (!newsGrid) return;

  // Show loading in news section
  newsGrid.innerHTML = `
    <div style="grid-column:1/-1; text-align:center; color:#0a7c6a; padding:20px;">
      Loading latest health news...
    </div>
  `;

  try {
    // NewsAPI — get health news
    // Sign up free at newsapi.org to get your key
    const NEWS_KEY = "c17715c66e3f46cd9fd1665df5cd3aaa";
    const url = `https://newsapi.org/v2/top-headlines?category=health&language=en&pageSize=3&apiKey=${NEWS_KEY}`;

    const response = await fetch(url);
    const data     = await response.json();

    if (data.status !== "ok" || !data.articles.length) {
      throw new Error("No news found");
    }

    // Build news cards from real articles
    newsGrid.innerHTML = data.articles.slice(0, 3).map(article => `
      <div class="news-card">
        <div class="news-img" style="
          background: linear-gradient(135deg, #d0ece8, #b0d8d0);
          ${article.urlToImage ? `background-image: url('${article.urlToImage}'); background-size: cover; background-position: center;` : ''}
        "></div>
        <div class="news-body">
          <p class="news-cat">${article.source.name || "Health"}</p>
          <h4>${article.title}</h4>
          <p class="news-date">${new Date(article.publishedAt).toDateString()}</p>
          <a href="${article.url}" target="_blank" style="font-size:12px; color:#0a7c6a;">Read more →</a>
        </div>
      </div>
    `).join("");

  } catch (error) {
    // If news fails show fallback cards
    newsGrid.innerHTML = `
      <div class="news-card">
        <div class="news-img"></div>
        <div class="news-body">
          <p class="news-cat">Nutrition</p>
          <h4>Intermittent Fasting and Its Possible Health Benefits</h4>
          <p class="news-date">Latest</p>
        </div>
      </div>
      <div class="news-card">
        <div class="news-img"></div>
        <div class="news-body">
          <p class="news-cat">Wellness</p>
          <h4>Best Foods to Support a Healthy Lifestyle</h4>
          <p class="news-date">Latest</p>
        </div>
      </div>
      <div class="news-card">
        <div class="news-img"></div>
        <div class="news-body">
          <p class="news-cat">Health</p>
          <h4>Understanding Common Health Tests and What They Mean</h4>
          <p class="news-date">Latest</p>
        </div>
      </div>
    `;
  }
}

// Load news when page opens
loadNews();


// ============================================
//   HELPER: toBase64
//   Converts image file to base64 text
//   so we can send it to Gemini API
// ============================================

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload  = () => resolve(reader.result.split(",")[1]);
    reader.onerror = reject;
  });
}


// ============================================
//   EVENT LISTENERS
//   Enter key support for all inputs
// ============================================

document.getElementById("medicineInput").addEventListener("keydown", function(e) {
  if (e.key === "Enter") searchMedicine();
});

document.getElementById("scanMedicineInput").addEventListener("keydown", function(e) {
  if (e.key === "Enter") searchMedicine("scan");
});

document.getElementById("symptomInput").addEventListener("keydown", function(e) {
  if (e.key === "Enter") checkSymptom();
});