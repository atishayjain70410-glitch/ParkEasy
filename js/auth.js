// js/auth.js

const API_BASE_URL = "http://localhost:5000/api";

function showAuthMessage(message, type = "error") {
    let messageBox = document.getElementById("authMessage");

    if (!messageBox) {
        messageBox = document.createElement("div");
        messageBox.id = "authMessage";
        messageBox.style.padding = "12px";
        messageBox.style.marginTop = "12px";
        messageBox.style.borderRadius = "8px";
        messageBox.style.fontSize = "14px";

        const form = document.querySelector("form");
        if (form) form.prepend(messageBox);
    }

    messageBox.textContent = message;
    messageBox.style.background = type === "success" ? "#d1fae5" : "#fee2e2";
    messageBox.style.color = type === "success" ? "#065f46" : "#991b1b";
}

function getInputValue(form, selectors) {
    for (const selector of selectors) {
        const element = form.querySelector(selector);
        if (element && element.value.trim() !== "") {
            return element.value.trim();
        }
    }
    return "";
}

document.addEventListener("DOMContentLoaded", () => {
    const form = document.querySelector("form");

    if (!form) return;

    const currentPage = window.location.pathname.toLowerCase();
    const isRegisterPage = currentPage.includes("register");

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const email = getInputValue(form, [
            '[name="email"]',
            '#email',
            'input[type="email"]'
        ]);

        const password = getInputValue(form, [
            '[name="password"]',
            '#password',
            'input[type="password"]'
        ]);

        const fullName = getInputValue(form, [
            '[name="fullName"]',
            '[name="name"]',
            '#fullName',
            '#name',
            'input[placeholder*="name" i]'
        ]);

        const phone = getInputValue(form, [
            '[name="phone"]',
            '#phone',
            'input[type="tel"]'
        ]);

        if (!email || !password) {
            showAuthMessage("Please enter your email and password.");
            return;
        }

        if (isRegisterPage && !fullName) {
            showAuthMessage("Please enter your full name.");
            return;
        }

        const submitButton = form.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        const originalButtonText = submitButton
            ? submitButton.textContent
            : "";

        if (submitButton) {
            submitButton.disabled = true;
            submitButton.textContent = "Please wait...";
        }

        try {
            const endpoint = isRegisterPage
                ? `${API_BASE_URL}/auth/register`
                : `${API_BASE_URL}/auth/login`;

            const payload = isRegisterPage
                ? { fullName, email, password, phone }
                : { email, password };

            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Authentication failed.");
            }

            if (result.token) {
                localStorage.setItem("parkeasyToken", result.token);
            }

            if (result.user) {
                localStorage.setItem(
                    "parkeasyUser",
                    JSON.stringify(result.user)
                );
            }

            showAuthMessage(
                isRegisterPage
                    ? "Registration successful! Redirecting..."
                    : "Login successful! Redirecting...",
                "success"
            );

            setTimeout(() => {
                window.location.href = "index.html";
            }, 800);

        } catch (error) {
            showAuthMessage(error.message || "Unable to connect to server.");
        } finally {
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent = originalButtonText || "Submit";
            }
        }
    });
});