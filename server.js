require("dotenv").config();

const express = require("express");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Student = require("./models/Student");
const { loginUser } = require("./auth");

const app = express();
const PORT = 3000;

const DATA_FILE = path.join(__dirname, "student.json");
let useMongoDb = false;

// Middleware
app.use(express.json());

// Read Students
function readStudents() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, "[]");
  }

  const data = fs.readFileSync(DATA_FILE);
  return JSON.parse(data);
}

// Save Students
function saveStudents(students) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(students, null, 2));
}

async function getStudentsFromStorage() {
  if (useMongoDb) {
    return Student.find();
  }

  const students = readStudents();
  return students.map((student) => ({
    ...student,
    _id: student._id || student.id,
  }));
}

async function createStudentInStorage(studentData) {
  if (useMongoDb) {
    const student = new Student(studentData);
    return student.save();
  }

  const students = readStudents();
  const newStudent = {
    _id: `${Date.now()}`,
    ...studentData,
  };

  students.push(newStudent);
  saveStudents(students);
  return newStudent;
}

async function updateStudentInStorage(studentId, studentData) {
  if (useMongoDb) {
    return Student.findByIdAndUpdate(
      studentId,
      {
        name: studentData.name,
        age: studentData.age,
        course: studentData.course,
        email: studentData.email,
      },
      {
        new: true,
        runValidators: true,
      }
    );
  }

  const students = readStudents();
  const index = students.findIndex((student) => student._id === studentId || student.id === studentId);

  if (index === -1) {
    return null;
  }

  students[index] = {
    ...students[index],
    ...studentData,
    _id: students[index]._id || students[index].id,
  };

  saveStudents(students);
  return students[index];
}

async function deleteStudentInStorage(studentId) {
  if (useMongoDb) {
    return Student.findByIdAndDelete(studentId);
  }

  const students = readStudents();
  const filteredStudents = students.filter((student) => student._id !== studentId && student.id !== studentId);

  if (filteredStudents.length === students.length) {
    return null;
  }

  saveStudents(filteredStudents);
  return { deleted: true };
}

app.post("/api/login", (req, res) => {
  const { username, password } = req.body;
  const user = loginUser(username, password);

  if (!user) {
    return res.status(401).json({ message: "Invalid username or password" });
  }

  res.json({ user });
});

function requireAdmin(req, res, next) {
  const role = req.headers["x-user-role"];

  if (role !== "admin") {
    return res.status(403).json({ message: "Only admin can modify students" });
  }

  next();
}

// GET API
app.get("/api/students", async (req, res) => {
  try {
    const students = await getStudentsFromStorage();
    res.json(students);
  } catch (error) {
    res.status(500).json({
      message: "Error fetching students",
      error: error.message,
    });
  }
});

// POST API
app.post("/api/students", async (req, res, next) => {
  const role = req.headers["x-user-role"];
  if (role !== "admin") {
    return res.status(403).json({ message: "Only admin can modify students" });
  }
  next();
}, async (req, res) => {
  try {
    console.log("Body:", req.body);

    const savedStudent = await createStudentInStorage(req.body);

    res.status(201).json(savedStudent);

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: error.message,
      error: error,
    });
  }
});

// PUT API
app.put("/api/students/:id", requireAdmin, async (req, res) => {
  try {
    const updatedStudent = await updateStudentInStorage(req.params.id, req.body);

    if (!updatedStudent) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.json(updatedStudent);
  } catch (error) {
    res.status(500).json({
      message: "Error updating student",
      error: error.message,
    });
  }
});
// DELETE API
// DELETE API
app.delete("/api/students/:id", requireAdmin, async (req, res) => {
  try {
    const deletedStudent = await deleteStudentInStorage(req.params.id);

    if (!deletedStudent) {
      return res.status(404).json({
        message: "Student not found",
      });
    }

    res.json({
      message: "Student deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Error deleting student",
      error: error.message,
    });
  }
});

app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    return res.status(404).json({ message: "API endpoint not found" });
  }
  next();
});

app.use(express.static("public"));

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    useMongoDb = true;
    console.log("✅ MongoDB Connected");

    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.log("⚠️ MongoDB Connection Error, using file storage fallback:", err);

    app.listen(PORT, () => {
      console.log(`🚀 Server running at http://localhost:${PORT}`);
    });
  });