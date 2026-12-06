const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", function() {
        navLinks.classList.toggle("show");

        if (navLinks.classList.contains("show")) {
            menuToggle.textContent = "✕";
        } else {
            menuToggle.textContent = "☰";
        }
    });
}

const accountName = document.getElementById("accountName");
const loginLink = document.getElementById("loginLink");
const logoutButton = document.getElementById("logoutButton");

if (accountName && loginLink && logoutButton) {
    const savedAccount = JSON.parse(
        localStorage.getItem("ccsjdmAccount") || "null"
    );
    const isLoggedIn = localStorage.getItem("ccsjdmLoggedIn") === "true";

    if (isLoggedIn && savedAccount && savedAccount.name) {
        accountName.textContent = "Account: " + savedAccount.name;
        accountName.classList.add("visible");
        loginLink.hidden = true;
        logoutButton.hidden = false;
    }

    logoutButton.addEventListener("click", function() {
        localStorage.removeItem("ccsjdmLoggedIn");
        window.location.href = "login.html";
    });
}

const registrationForm = document.getElementById("registrationForm");

if (registrationForm) {
    const turnstileSiteKey =
        (registrationForm.dataset.turnstileSiteKey || "").trim();
    let turnstileWidgetId = null;

    if (turnstileSiteKey) {
        window.onRegistrationTurnstileReady = function() {
            turnstileWidgetId = window.turnstile.render(
                "#registrationTurnstile",
                {
                    sitekey: turnstileSiteKey,
                    callback: function() {},
                    "error-callback": function() {
                        document.getElementById("registrationMessage").textContent =
                            "Anti-spam verification failed. Please refresh and try again.";
                    }
                }
            );
        };

        const turnstileScript = document.createElement("script");
        turnstileScript.src =
            "https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onRegistrationTurnstileReady&render=explicit";
        turnstileScript.async = true;
        turnstileScript.defer = true;
        document.head.appendChild(turnstileScript);
    }

    registrationForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        if (!registrationForm.checkValidity()) {
            registrationForm.reportValidity();
            return;
        }

        const apiUrl = registrationForm.dataset.apiUrl.trim();
        const message = document.getElementById("registrationMessage");
        const submitButton = registrationForm.querySelector('button[type="submit"]');

        if (!apiUrl || !turnstileSiteKey || turnstileWidgetId === null) {
            message.textContent =
                "Registration email is not configured yet. Please try again later.";
            message.className = "error";
            return;
        }

        const turnstileToken = window.turnstile.getResponse(turnstileWidgetId);

        if (!turnstileToken) {
            message.textContent = "Please complete the anti-spam verification.";
            message.className = "error";
            return;
        }

        const registration = {
            name: document.getElementById("fullName").value.trim(),
            email: document.getElementById("email").value.trim(),
            grade: document.getElementById("grade").value.trim(),
            strand: document.getElementById("strand").value.trim(),
            turnstileToken: turnstileToken
        };

        submitButton.disabled = true;
        message.textContent = "Submitting registration...";
        message.className = "";

        try {
            const response = await fetch(apiUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(registration)
            });
            let result;

            try {
                result = await response.json();
            } catch (error) {
                result = null;
            }

            if (!response.ok || !result || typeof result.message !== "string") {
                throw new Error(
                    result && typeof result.error === "string"
                        ? result.error
                        : "Unable to submit registration. Please try again."
                );
            }

            message.textContent = result.message;
            message.className = "success";
            registrationForm.reset();
        } catch (error) {
            message.textContent =
                error.message || "Unable to submit registration. Please try again.";
            message.className = "error";
        } finally {
            submitButton.disabled = false;
            if (window.turnstile && turnstileWidgetId !== null) {
                window.turnstile.reset(turnstileWidgetId);
            }
        }
    });
}

const contactForm = document.getElementById("contactForm");

if (contactForm) {
    contactForm.addEventListener("submit", function(event) {
        event.preventDefault();

        if (!contactForm.checkValidity()) {
            contactForm.reportValidity();
            return;
        }

        const message = document.getElementById("contactStatus");

        message.textContent =
            "Thank you! Your inquiry has been submitted successfully.";

        message.className = "success";

        contactForm.reset();
    });
}

const createAccountForm = document.getElementById("createAccountForm");

if (createAccountForm) {

    createAccountForm.addEventListener("submit", function(event) {

        event.preventDefault();

        const name = document.getElementById("regName").value.trim();
        const studentId = document.getElementById("regStudentId").value.trim();
        const email = document.getElementById("regEmail").value.trim();
        const password = document.getElementById("regPassword").value;
        const confirmPassword = document.getElementById("confirmPassword").value;

        const message = document.getElementById("registerMessage");

        if (password !== confirmPassword) {
            message.textContent = "Passwords do not match!";
            message.className = "error";
            return;
        }

        if (!createAccountForm.checkValidity()) {
            createAccountForm.reportValidity();
            return;
        }

        const existingAccount = JSON.parse(
            localStorage.getItem("ccsjdmAccount") || "null"
        );

        if (existingAccount && existingAccount.studentId === studentId) {
            message.textContent = "This Student ID is already registered.";
            message.className = "error";
            return;
        }

        const account = {
            name: name,
            studentId: studentId,
            email: email,
            password: password
        };

        localStorage.setItem(
            "ccsjdmAccount",
            JSON.stringify(account)
        );
        localStorage.setItem("ccsjdmLoggedIn", "true");

        message.textContent = "Registration successful! Logging you in...";
        message.className = "success";

        setTimeout(function() {
            window.location.href = "index.html";
        }, 1000);

    });
}

const loginForm = document.getElementById("loginForm");

if (loginForm) {
    const rememberMe = document.getElementById("rememberMe");
    const rememberedLogin = JSON.parse(
        localStorage.getItem("ccsjdmRememberedLogin") || "null"
    );

    if (rememberedLogin) {
        document.getElementById("loginFullName").value =
            rememberedLogin.fullName || "";
        rememberMe.checked = true;
    }

    loginForm.addEventListener("submit", function(event) {
        event.preventDefault();

        const fullName = document.getElementById("loginFullName").value.trim();
        const password = document.getElementById("loginPassword").value;
        const message = document.getElementById("loginMessage");

        const savedAccount = localStorage.getItem("ccsjdmAccount");

        if (!savedAccount) {
            message.style.color = "#ff6b6b";
            message.textContent = "Account not found. Please register first.";
            return;
        }

        const account = JSON.parse(savedAccount);

        if (
            fullName === account.name &&
            password === account.password
        ) {
            localStorage.setItem("ccsjdmLoggedIn", "true");

            if (rememberMe.checked) {
                localStorage.setItem(
                    "ccsjdmRememberedLogin",
                    JSON.stringify({ fullName: fullName })
                );
            } else {
                localStorage.removeItem("ccsjdmRememberedLogin");
            }

            message.style.color = "#7CFC98";
            message.textContent = "Login successful! Redirecting...";

            setTimeout(function() {
                window.location.href = "index.html";
            }, 1000);

        } else {
            message.style.color = "#ff6b6b";
            message.textContent = "Incorrect username or password.";
        }
    });
}
