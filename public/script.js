const addBtn = document.getElementById("addBtn");
const tableBody = document.querySelector("#studentTable tbody");
const nameInput = document.getElementById("name");
const ageInput = document.getElementById("age");
const courseInput = document.getElementById("course");
const emailInput = document.getElementById("email");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const loginMessage = document.getElementById("loginMessage");
const appContent = document.getElementById("appContent");
const userBadge = document.getElementById("userBadge");
const totalStudentsElement = document.getElementById("totalStudents");
const accessStatusElement = document.getElementById("accessStatus");
const searchInput = document.getElementById("searchInput");
const themeToggle = document.getElementById("themeToggle");
const profileName = document.getElementById("profileName");
const profileRole = document.getElementById("profileRole");
const pagination = document.getElementById("pagination");
const errorElements = {
    name: document.getElementById("nameError"),
    age: document.getElementById("ageError"),
    course: document.getElementById("courseError"),
    email: document.getElementById("emailError")
};

let editId = null;
let currentUser = null;
let allStudents = [];
let currentPage = 1;
const pageSize = 5;

function clearValidationErrors() {
    Object.values(errorElements).forEach(errorElement => {
        errorElement.textContent = "";
    });
}

function showValidationError(input, message) {
    const errorElement = errorElements[input.id.replace(/Input$/, "")];
    if (errorElement) {
        errorElement.textContent = message;
    }
    input.focus();
}

function clearInputError(input) {
    const errorElement = errorElements[input.id.replace(/Input$/, "")];
    if (errorElement) {
        errorElement.textContent = "";
    }
}

function validateStudentData(student) {
    clearValidationErrors();

    if (!student.name) {
        showValidationError(nameInput, "Name is required");
        return false;
    }

    if (!student.age) {
        showValidationError(ageInput, "Age is required");
        return false;
    }

    const ageNumber = Number(student.age);
    if (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) {
        showValidationError(ageInput, "Age must be a whole number between 1 and 120");
        return false;
    }

    if (!student.course) {
        showValidationError(courseInput, "Course is required");
        return false;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(student.email)) {
        showValidationError(emailInput, "Please enter a valid email address");
        return false;
    }

    return true;
}

[nameInput, ageInput, courseInput, emailInput].forEach(input => {
    input.addEventListener("input", () => clearInputError(input));
});

function updateProfileCard() {
    if (currentUser) {
        profileName.textContent = currentUser.username;
        profileRole.textContent = currentUser.role;
    } else {
        profileName.textContent = "Guest";
        profileRole.textContent = "Guest";
    }
}

function applyAccessControl() {
    const isAdmin = currentUser && currentUser.role === "admin";

    [nameInput, ageInput, courseInput, emailInput, addBtn].forEach(element => {
        element.disabled = !isAdmin;
    });

    if (!isAdmin) {
        addBtn.textContent = "Admin Only";
    } else {
        addBtn.textContent = editId === null ? "Add Student" : "Update Student";
    }

    if (currentUser) {
        logoutBtn.style.display = "inline-block";
        userBadge.textContent = `${currentUser.username} (${currentUser.role})`;
        accessStatusElement.textContent = isAdmin ? "Admin" : "Student";
    } else {
        logoutBtn.style.display = "none";
        userBadge.textContent = "Guest";
        accessStatusElement.textContent = "Guest";
    }

    updateProfileCard();
}

async function loginUser() {
    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
        loginMessage.textContent = "Please enter both username and password.";
        loginMessage.style.color = "#dc2626";
        return;
    }

    try {
        const response = await fetch("/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ username, password })
        });

        const responseText = await response.text();
        let data = null;

        try {
            data = responseText ? JSON.parse(responseText) : null;
        } catch (error) {
            console.error("Invalid login response", error);
        }

        if (!response.ok) {
            throw new Error(data?.message || "Login failed. Please try again.");
        }

        if (!data || !data.user) {
            throw new Error("Login response was invalid.");
        }

        currentUser = data.user;
        document.querySelector(".login-box").style.display = "none";
        appContent.style.display = "block";
        searchInput.value = "";
        loginMessage.textContent = `Welcome, ${currentUser.username} (${currentUser.role})`;
        loginMessage.style.color = "#16a34a";
        usernameInput.value = "";
        passwordInput.value = "";
        applyAccessControl();
        await loadStudents();
    } catch (error) {
        loginMessage.textContent = error.message;
        loginMessage.style.color = "#dc2626";
    }
}

loginBtn.addEventListener("click", loginUser);
themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    themeToggle.textContent = document.body.classList.contains("dark-mode") ? "☀️ Light Mode" : "🌙 Dark Mode";
});

logoutBtn.addEventListener("click", () => {
    currentUser = null;
    editId = null;
    allStudents = [];
    document.querySelector(".login-box").style.display = "block";
    appContent.style.display = "none";
    loginMessage.textContent = "You have been logged out";
    loginMessage.style.color = "#2563eb";
    clearValidationErrors();
    nameInput.value = "";
    ageInput.value = "";
    courseInput.value = "";
    emailInput.value = "";
    usernameInput.value = "";
    passwordInput.value = "";
    currentPage = 1;
    applyAccessControl();
    tableBody.innerHTML = "";
    totalStudentsElement.textContent = "0";
    pagination.innerHTML = "";
});
[usernameInput, passwordInput].forEach(input => {
    input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            loginUser();
        }
    });
});

// =======================
// Load Students
// =======================
async function loadStudents() {
    try {
        const response = await fetch("/api/students");

        if (!response.ok) {
            throw new Error("Failed to load students");
        }

        const students = await response.json();
        allStudents = students;
        renderStudents(students);

    } catch (error) {
        console.error(error);
    }
}

function renderStudents(students) {
    tableBody.innerHTML = "";
    totalStudentsElement.textContent = students.length;

    const searchTerm = searchInput.value.trim().toLowerCase();
    const filteredStudents = students.filter(student => {
        const searchableText = `${student.name} ${student.course} ${student.email}`.toLowerCase();
        return searchableText.includes(searchTerm);
    });

    const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
    if (currentPage > totalPages) {
        currentPage = totalPages;
    }

    const start = (currentPage - 1) * pageSize;
    const paginatedStudents = filteredStudents.slice(start, start + pageSize);

    paginatedStudents.forEach(student => {
        const row = document.createElement("tr");

        const isAdmin = currentUser && currentUser.role === "admin";
        const actionCell = isAdmin
            ? `<button onclick="editStudent('${student._id}')">Edit</button>
               <button onclick="deleteStudent('${student._id}')">Delete</button>`
            : `<span class="view-only">View Only</span>`;

        row.innerHTML = `
            <td>${student.name}</td>
            <td>${student.age}</td>
            <td>${student.course}</td>
            <td>${student.email}</td>
            <td>${actionCell}</td>
        `;

        tableBody.appendChild(row);
    });

    pagination.innerHTML = "";
    for (let i = 1; i <= totalPages; i += 1) {
        const pageButton = document.createElement("button");
        pageButton.textContent = i;
        pageButton.className = i === currentPage ? "active" : "";
        pageButton.addEventListener("click", () => {
            currentPage = i;
            renderStudents(students);
        });
        pagination.appendChild(pageButton);
    }
}

searchInput.addEventListener("input", () => {
    currentPage = 1;
    renderStudents(allStudents);
});

// =======================
// Add / Update Student
// =======================
addBtn.addEventListener("click", async () => {

    if (!currentUser || currentUser.role !== "admin") {
        alert("Only admin can add or edit students");
        return;
    }

    const name = nameInput.value.trim();
    const age = ageInput.value;
    const course = courseInput.value.trim();
    const email = emailInput.value.trim();

    const student = {
        name,
        age,
        course,
        email
    };

    if (!validateStudentData(student)) {
        return;
    }

    try {

        if (editId === null) {

            const response = await fetch("/api/students", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-user-role": currentUser.role
                },
                body: JSON.stringify(student)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || errorData.error || "Failed to add student");
            }

        } else {

            const response = await fetch(`/api/students/${editId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    "x-user-role": currentUser.role
                },
                body: JSON.stringify(student)
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || errorData.error || "Failed to update student");
            }

            editId = null;
            addBtn.textContent = "Add Student";
        }

        nameInput.value = "";
        ageInput.value = "";
        courseInput.value = "";
        emailInput.value = "";
        clearValidationErrors();

        await loadStudents();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }

});

// Delete Student
// =======================
// Delete Student
// =======================
async function deleteStudent(id) {

    if (!currentUser || currentUser.role !== "admin") {
        alert("Only admin can delete students");
        return;
    }

    if (!confirm("Are you sure you want to delete this student?")) {
        return;
    }

    try {

        const response = await fetch(`/api/students/${id}`, {
            method: "DELETE",
            headers: {
                "x-user-role": currentUser.role
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || errorData.error || "Failed to delete student");
        }

        await loadStudents();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }

}

// =======================
// Edit Student
// =======================
async function editStudent(id) {

    if (!currentUser || currentUser.role !== "admin") {
        alert("Only admin can edit students");
        return;
    }

    try {

        const response = await fetch("/api/students");

        if (!response.ok) {
            throw new Error("Failed to fetch students");
        }

        const students = await response.json();

        const student = students.find(s => s._id === id);

        if (!student) return;

        nameInput.value = student.name;
        ageInput.value = student.age;
        courseInput.value = student.course;
        emailInput.value = student.email;

        editId = student._id;
        addBtn.textContent = "Update Student";

    } catch (error) {
        console.error(error);
        alert(error.message);
    }

}

// =======================
// Initial Load
// =======================
applyAccessControl();
loadStudents();