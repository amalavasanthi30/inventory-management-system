
const API_URL = "/api/ai/ask";

const token = sessionStorage.getItem("token");
const user = JSON.parse(sessionStorage.getItem("user") || "null");

const chatContainer = document.getElementById("chatContainer");
const aiForm = document.getElementById("aiForm");
const aiQuestion = document.getElementById("aiQuestion");
const sendButton = document.getElementById("sendButton");
const aiStatus = document.getElementById("aiStatus");

// CHECK LOGIN
if (!token || !user) {
    window.location.href = "login.html";
}

// LOGOUT
function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    window.location.href = "login.html";
}

// DISPLAY MESSAGE
function addMessage(message, type) {
    const messageDiv = document.createElement("div");
    messageDiv.className = type === "user" ? "user-message" : "ai-message";

    const heading = document.createElement("strong");
    heading.textContent = type === "user" ? "You" : "🤖 Inventory AI";

    const content = document.createElement("p");
    content.textContent = message;

    messageDiv.append(heading, content);
    chatContainer.appendChild(messageDiv);

    chatContainer.scrollTop = chatContainer.scrollHeight;
}

// ASK AI
async function askAI(question) {
    try {
        sendButton.disabled = true;
        sendButton.textContent = "Thinking...";
        aiStatus.textContent = "AI is analyzing your inventory...";

        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ question })
        });

        const data = await response.json();

        if (response.status === 401 || response.status === 403) {
            throw new Error(data.message || "You are not authorized.");
        }

        if (!response.ok) {
            throw new Error(data.message || "AI request failed.");
        }

        addMessage(data.answer || "No answer received.", "ai");

        aiStatus.textContent = "";

    } catch (error) {
        console.error("AI Error:", error);
        addMessage("Error: " + error.message, "ai");
        aiStatus.textContent = "Unable to get an AI response.";

    } finally {
        sendButton.disabled = false;
        sendButton.textContent = "Send";
        aiQuestion.focus();
    }
}

// FORM SUBMIT
aiForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const question = aiQuestion.value.trim();

    if (!question) {
        return;
    }

    addMessage(question, "user");

    aiQuestion.value = "";

    await askAI(question);
});
