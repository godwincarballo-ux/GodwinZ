const nodemailer = require("nodemailer");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegistration(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return { error: "Invalid registration details." };
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim() : "";
    const grade = typeof body.grade === "string" ? body.grade.trim() : "";
    const strand = typeof body.strand === "string" ? body.strand.trim() : "";

    if (
        !name || name.length > 120 ||
        !email || email.length > 254 || !EMAIL_PATTERN.test(email) ||
        !grade || grade.length > 30 ||
        !strand || strand.length > 120
    ) {
        return { error: "Please provide valid registration details." };
    }

    return { value: { name, email, grade, strand } };
}

function escapeHtml(value) {
    return value.replace(/[&<>"']/g, function(character) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[character];
    });
}

function sendJson(response, statusCode, body, origin) {
    response.statusCode = statusCode;
    response.setHeader("Content-Type", "application/json; charset=utf-8");
    response.setHeader("Vary", "Origin");

    if (origin) {
        response.setHeader("Access-Control-Allow-Origin", origin);
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    }

    response.end(JSON.stringify(body));
}

module.exports = async function registrationHandler(request, response) {
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || "")
        .split(",")
        .map(function(origin) { return origin.trim(); })
        .filter(Boolean);
    const requestOrigin = request.headers.origin;

    if (!allowedOrigins.length) {
        sendJson(response, 500, { error: "Registration email is not configured." });
        return;
    }

    if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
        sendJson(response, 403, { error: "This site is not allowed to submit registrations." });
        return;
    }

    if (request.method === "OPTIONS") {
        response.statusCode = 204;
        response.setHeader("Vary", "Origin");
        response.setHeader("Access-Control-Allow-Origin", requestOrigin);
        response.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
        response.setHeader("Access-Control-Allow-Headers", "Content-Type");
        response.end();
        return;
    }

    if (request.method !== "POST") {
        sendJson(response, 405, { error: "Method not allowed." }, requestOrigin);
        return;
    }

    const body = typeof request.body === "string"
        ? (() => {
            try {
                return JSON.parse(request.body);
            } catch {
                return null;
            }
        })()
        : request.body;
    const validation = validateRegistration(body);

    if (validation.error) {
        sendJson(response, 400, { error: validation.error }, requestOrigin);
        return;
    }

    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
    const turnstileToken = typeof body.turnstileToken === "string"
        ? body.turnstileToken.trim()
        : "";

    if (!turnstileSecret) {
        sendJson(response, 500, { error: "Registration email is not configured." }, requestOrigin);
        return;
    }

    if (!turnstileToken || turnstileToken.length > 2048) {
        sendJson(response, 400, { error: "Please complete the anti-spam verification." }, requestOrigin);
        return;
    }

    let turnstileResponse;
    try {
        const verification = await fetch(
            "https://challenges.cloudflare.com/turnstile/v0/siteverify",
            {
                method: "POST",
                headers: { "Content-Type": "application/x-www-form-urlencoded" },
                body: new URLSearchParams({
                    secret: turnstileSecret,
                    response: turnstileToken
                })
            }
        );
        turnstileResponse = await verification.json();
    } catch (error) {
        console.error("Anti-spam verification failed:", error && error.code || "unknown error");
        sendJson(response, 502, { error: "Unable to verify this submission. Please try again." }, requestOrigin);
        return;
    }

    if (!turnstileResponse.success) {
        sendJson(response, 400, { error: "Anti-spam verification failed. Please try again." }, requestOrigin);
        return;
    }

    const gmailUser = process.env.GMAIL_USER;
    const gmailAppPassword = process.env.GMAIL_APP_PASSWORD;
    const recipient = process.env.REGISTRATION_EMAIL_TO;

    if (!gmailUser || !gmailAppPassword || !recipient) {
        sendJson(response, 500, { error: "Registration email is not configured." }, requestOrigin);
        return;
    }

    const { name, email, grade, strand } = validation.value;
    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeGrade = escapeHtml(grade);
    const safeStrand = escapeHtml(strand);
    const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: gmailUser,
            pass: gmailAppPassword
        }
    });

    try {
        await transporter.sendMail({
            from: gmailUser,
            to: recipient,
            replyTo: email,
            subject: "New student registration",
            text: [
                "A new student registration was submitted.",
                "",
                "Full Name: " + name,
                "Email Address: " + email,
                "Grade Level: " + grade,
                "Preferred Strand / Program: " + strand
            ].join("\n"),
            html: [
                "<p>A new student registration was submitted.</p>",
                "<ul>",
                "<li><strong>Full Name:</strong> " + safeName + "</li>",
                "<li><strong>Email Address:</strong> " + safeEmail + "</li>",
                "<li><strong>Grade Level:</strong> " + safeGrade + "</li>",
                "<li><strong>Preferred Strand / Program:</strong> " + safeStrand + "</li>",
                "</ul>"
            ].join("")
        });
    } catch (error) {
        console.error("Registration email delivery failed:", error && error.code || "unknown error");
        sendJson(response, 502, { error: "Email delivery failed. Please try again later." }, requestOrigin);
        return;
    }

    sendJson(response, 200, { message: "Registration submitted successfully." }, requestOrigin);
};

module.exports.validateRegistration = validateRegistration;
