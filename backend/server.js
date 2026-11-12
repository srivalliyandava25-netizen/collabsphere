
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Project = require("./models/Project");
const Note = require("./models/Note");

require("dotenv").config();

function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication token is required.",
    });
  }
  
  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token. Please log in again",
    });
  }
}

const app = express();
const PORT = process.env.PORT || 5000;


app.use(cors());
app.use(express.json());


app.get("/", (req, res) => {
  res.json({
    message: "Welcome to CollabSphere API!",
    status: "Server is running",
  });
});


app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "CollabSphere backend is healthy",
  });
});


app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long.",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address.",
      });
    }

    
    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    
    const hashedPassword = await bcrypt.hash(password, 12);

  
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      success: true,
      message: "Account created successfully!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create account. Please try again.",
    });
  }
});

// Create a note inside a project
app.post("/api/projects/:projectId/notes", authenticateToken, async (req, res) => {
  try {
    const { title, content } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Note title is required.",
      });
    }

    const project = await Project.findById(req.params.projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const isMember = project.members.some(
          (member) => member.user.toString() === req.userId.toString()
        );

        const isOwner =
          project.createdBy.toString() === req.userId.toString();

          console.log("Logged-in user:", req.userId);
          console.log("Project owner:", project.createdBy);
          console.log(
            "Project members:",
            project.members.map((member) => member.user.toString())
          );
          console.log("Is owner:", isOwner);
          console.log("Is member:", isMember);

        if (!isMember && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this project.",
      });
    }

    const note = await Note.create({
      project: project._id,
      title,
      content: content || "",
      createdBy: req.userId,
    });

    return res.status(201).json({
      success: true,
      message: "Note created successfully.",
      note,
    });
  } catch (error) {
    console.error("Create note error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to create note.",
    });
  }
});

// Get all notes of a project
app.get("/api/projects/:projectId/notes", authenticateToken, async (req, res) => {
  try {
    const project = await Project.findById(req.params.projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const isMember = project.members.some(
    (member) => member.user.toString() === req.userId.toString()
  );

  const isOwner =
    project.createdBy.toString() === req.userId.toString();

  if (!isMember && !isOwner) {
    return res.status(403).json({
      success: false,
      message: "You are not a member of this project.",
    });
  }

    const notes = await Note.find({
      project: project._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: notes.length,
      notes,
    });
  } catch (error) {
    console.error("Get notes error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to retrieve notes.",
    });
  }
});

// Update a note
app.put("/api/notes/:noteId", authenticateToken, async (req, res) => {
  try {
    const { title, content } = req.body;

    const note = await Note.findById(req.params.noteId);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    const project = await Project.findById(note.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const isMember = project.members.some(
      (member) => member.user.toString() === req.userId.toString()
    );

    const isOwner =
      project.createdBy.toString() === req.userId.toString();

    const isCreator =
      note.createdBy.toString() === req.userId.toString();

    if (!isOwner && !isMember) {
  return res.status(403).json({
    success: false,
    message: "You are not allowed to delete this note.",
  });
}

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Note title cannot be empty.",
        });
      }

      note.title = title;
    }

    if (content !== undefined) {
      note.content = content;
    }

    await note.save();

    return res.status(200).json({
      success: true,
      message: "Note updated successfully.",
      note,
    });
  } catch (error) {
    console.error("Update note error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to update note.",
    });
  }
});

// Delete a note
app.delete("/api/notes/:noteId", authenticateToken, async (req, res) => {
  try {
    const note = await Note.findById(req.params.noteId);

    if (!note) {
      return res.status(404).json({
        success: false,
        message: "Note not found.",
      });
    }

    const project = await Project.findById(note.project);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found.",
      });
    }

    const isMember = project.members.some(
      (member) => member.user.toString() === req.userId.toString()
    );

    const isOwner =
      project.createdBy.toString() === req.userId.toString();

    const isCreator =
      note.createdBy.toString() === req.userId.toString();

    if (!isOwner && !isMember) {
  return res.status(403).json({
    success: false,
    message: "You are not allowed to update this note.",
  });
}

    await Note.findByIdAndDelete(req.params.noteId);

    return res.status(200).json({
      success: true,
      message: "Note deleted successfully.",
    });
  } catch (error) {
    console.error("Delete note error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to delete note.",
    });
  }
});


async function startServer() {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is missing from the .env file");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB Atlas connected successfully!");

    app.listen(PORT, () => {
      console.log(`CollabSphere server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start CollabSphere:", error.message);
    process.exit(1);
  }
}


app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    console.log("Token generated:", Boolean(token));
    console.log("User ID:", user._id.toString());

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
});


app.get('/api/auth/profile', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if(!authHeader || !authHeader.startsWith("Bearer")) {
      return res.status(401).json({
        success: false,
        message: "Authentication token is required",
      });
    }

    const token = authHeader.split(" ")[1];
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    if (error.name === "JsonwebTokenError" || 
      error.name === "TokenExpiredError" ) {
        return res.status(401).json({
          success: false,
          message: "Invalid or expired token. Please log in again.",
        });
      }

      console.log("Profile error: ", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to load profile",
      });
  }
});



app.post("/api/projects", authenticateToken, async (req, res) => {
  try {
    const { name, description, status } = req.body;

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project name is required.",
      });
    }

    const allowedStatuses = ["Planning", "In Progress", "Completed"];

    if (status !== undefined && !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project status.",
      });
    }

    const project = await Project.create({
      name: name.trim(),
      description:
        typeof description === "string" ? description.trim() : "",
      status: status || "Planning",
      createdBy: req.userId,
    });
    console.log("Project found with owner filter:", !!project);

    return res.status(201).json({
      success: true,
      message: "Project created successfully.",
      project,
    });
  } catch (error) {
    console.error("Create project error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create project.",
    });
  }
});

app.get("/api/projects", authenticateToken, async (req, res) => {
  try {
    const projects = await Project.find({
      $or: [
        { createdBy: req.userId },
        { "members.user": req.userId },
      ],
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      projects,
    });
  } catch (error) {
    console.error("Fetch projects error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch projects.",
    });
  }
});


app.post(
  "/api/projects/:projectId/invite",
  authenticateToken,
  async (req, res) => {
    try {
      const { email } = req.body;

      

      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: "User email is required.",
        });
      }

      // Find the project and verify its owner
        const project = await Project.findById(req.params.projectId);

        if (
          !project ||
          project.createdBy.toString() !== req.userId.toString()
        ) {
          return res.status(404).json({
            success: false,
            message: "Project not found or you are not the owner.",
          });
        }

      // Find the registered user
      const invitedUser = await User.findOne({
        email: email.trim().toLowerCase(),
      });

      if (!invitedUser) {
        return res.status(404).json({
          success: false,
          message: "No registered user found with this email.",
        });
      }

      // Prevent inviting yourself
      if (invitedUser._id.toString() === req.userId) {
        return res.status(400).json({
          success: false,
          message: "You cannot invite yourself.",
        });
      }

      // Prevent duplicate invitations
      const alreadyMember = project.members.some(
        (member) => member.user.toString() === invitedUser._id.toString()
      );

      if (alreadyMember) {
        return res.status(409).json({
          success: false,
          message: "This user is already a project member.",
        });
      }

      // Add the user to the project
      project.members.push({
        user: invitedUser._id,
        role: "Member",
      });

      await project.save();

      return res.status(200).json({
        success: true,
        message: "Member added to the project successfully.",
        project,
      });
    } catch (error) {
      console.error("Invite member error:", error.message);

      return res.status(500).json({
        success: false,
        message: "Unable to invite member.",
      });
    }
  }
);


app.put("/api/projects/:projectId", authenticateToken, async (req, res) => {
  try {
    const { name, description, status } = req.body;
    const project = await Project.findOneAndUpdate(
      { _id: req.params.projectId, createdBy: req.userId },
      { name, description, status },
      { new: true, runValidators: true }
    );

    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    return res.status(200).json({ success: true, project });
  } catch (error) {
    console.error("Update project error:", error.message);
    return res.status(500).json({ message: "Unable to update project." });
  }
});

app.delete("/api/projects/:projectId", authenticateToken, async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({
      _id: req.params.projectId,
      createdBy: req.userId,
    });


    console.log("Deleting project ID:", req.params.projectId);
    console.log("Logged-in user ID:", req.userId);
    if (!project) {
      return res.status(404).json({ message: "Project not found." });
    }

    return res.status(200).json({ success: true, project });
  } catch (error) {
    console.error("Delete project error:", error.message);
    return res.status(500).json({ message: "Unable to delete project." });
  }
});

startServer();
