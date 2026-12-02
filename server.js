
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const Joi = require("joi");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Create the image upload folder
const uploadFolder = path.join(__dirname, "public", "uploads");

fs.mkdirSync(uploadFolder, { recursive: true });

// Configure Multer for book cover uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadFolder);
    },
    filename: (req, file, cb) => {
        const extensions = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/webp": ".webp"
        };

        cb(null, randomUUID() + extensions[file.mimetype]);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1
    },
    fileFilter: (req, file, cb) => {
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error("Please upload a JPG, PNG, or WEBP image."));
        }
    }
});

// MongoDB book schema
const mongooseBookSchema = new mongoose.Schema({
    _id: Number,
    title: {
        type: String,
        required: true
    },
    author: {
        type: String,
        required: true
    },
    genre: {
        type: String,
        required: true
    },
    rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5
    },
    pages: {
        type: Number,
        required: true,
        min: 1,
        max: 5000
    },
    img_name: {
        type: String,
        required: true
    }
});

const Book = mongoose.model("Book", mongooseBookSchema);

// Track IDs and initial database setup
const counterSchema = new mongoose.Schema({
    _id: String,
    sequence: Number,
    initialized: Boolean
});

const Counter = mongoose.model("Counter", counterSchema);

// Original Dog-Eared books
const originalBooks = [
    {
        _id: 1,
        title: "The Seven Husbands of Evelyn Hugo",
        author: "Taylor Jenkins Reid",
        genre: "Historical Fiction",
        rating: 5,
        pages: 400,
        img_name: "evelyn-hugo.jpg"
    },
    {
        _id: 2,
        title: "The Hawthorne Legacy",
        author: "Jennifer Lynn Barnes",
        genre: "Mystery",
        rating: 5,
        pages: 358,
        img_name: "hawthorne-legacy.jpg"
    },
    {
        _id: 3,
        title: "Love & Olives",
        author: "Jenna Evans Welch",
        genre: "Romance",
        rating: 5,
        pages: 512,
        img_name: "love-olives.jpg"
    },
    {
        _id: 4,
        title: "People We Meet on Vacation",
        author: "Emily Henry",
        genre: "Romance",
        rating: 5,
        pages: 364,
        img_name: "people-vacation.jpg"
    },
    {
        _id: 5,
        title: "Heart Bones",
        author: "Colleen Hoover",
        genre: "Romance",
        rating: 5,
        pages: 336,
        img_name: "heart-bones.jpg"
    },
    {
        _id: 6,
        title: "The Summer of Broken Rules",
        author: "K. L. Walther",
        genre: "Romance",
        rating: 5,
        pages: 384,
        img_name: "summer-broken-rules.jpg"
    },
    {
        _id: 7,
        title: "The Messy Lives of Book People",
        author: "Phaedra Patrick",
        genre: "Contemporary Fiction",
        rating: 5,
        pages: 352,
        img_name: "messy-lives.jpg"
    },
    {
        _id: 8,
        title: "The Graham Effect",
        author: "Elle Kennedy",
        genre: "Romance",
        rating: 5,
        pages: 496,
        img_name: "graham-effect.jpg"
    },
    {
        _id: 9,
        title: "The Personal Librarian",
        author: "Marie Benedict & Victoria Christopher Murray",
        genre: "Historical Fiction",
        rating: 5,
        pages: 352,
        img_name: "personal-librarian.jpg"
    },
    {
        _id: 10,
        title: "The Seven Year Slip",
        author: "Ashley Poston",
        genre: "Romance",
        rating: 5,
        pages: 352,
        img_name: "seven-year-slip.jpg"
    },
    {
        _id: 11,
        title: "Everything I Know About Love",
        author: "Dolly Alderton",
        genre: "Memoir",
        rating: 5,
        pages: 368,
        img_name: "everything-love.jpg"
    },
    {
        _id: 12,
        title: "Welcome to Beach Town",
        author: "Susan Wiggs",
        genre: "Contemporary Fiction",
        rating: 5,
        pages: 368,
        img_name: "beach-town.jpg"
    }
];

// Joi validation
const bookSchema = Joi.object({
    title: Joi.string().trim().min(2).max(150).required(),
    author: Joi.string().trim().min(2).max(100).required(),
    genre: Joi.string().trim().min(2).max(50).required(),
    rating: Joi.number().integer().min(1).max(5).required(),
    pages: Joi.number().integer().min(1).max(5000).required()
}).required();

const idSchema = Joi.number().integer().positive().required();

// Remove an uploaded file when a request fails
function removeUpload(file) {
    if (file) {
        fs.unlink(file.path, () => {});
    }
}


 // GET all books
app.get("/api/books", async (req, res) => {
    try {
        const books = await Book.find().sort({ _id: 1 });
        res.json(books);
    } catch (err) {
        console.error("Database error:", err);

        res.status(500).json({
            success: false,
            message: "Unable to retrieve books."
        });
    }
});


// GET one book
app.get("/api/books/:id", async (req, res) => {
    const { error, value: id } = idSchema.validate(req.params.id);

    if (error) {
        return res.status(400).json({
            success: false,
            message: "Invalid book ID."
        });
    }

    try {
        const book = await Book.findById(id);

        if (!book) {
            return res.status(404).json({
                success: false,
                message: "Book not found."
            });
        }

        res.json(book);
    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Unable to retrieve book."
        });
    }
});

// POST - Add a new book
app.post("/api/books", upload.single("image"), async (req, res) => {
    const { error, value } = bookSchema.validate(req.body, {
        abortEarly: false
    });

    if (error) {
        removeUpload(req.file);

        return res.status(400).json({
            success: false,
            errors: error.details.map((detail) => detail.message)
        });
    }

    if (!req.file) {
        return res.status(400).json({
            success: false,
            errors: ["A book cover image is required."]
        });
    }

    try {
        const counter = await Counter.findByIdAndUpdate(
            "books",
            { $inc: { sequence: 1 } },
            { new: true }
        );

        const newBook = new Book({
            _id: counter.sequence,
            ...value,
            img_name: `uploads/${req.file.filename}`
        });

        const savedBook = await newBook.save();

        res.status(201).json({
            success: true,
            message: "Book added successfully!",
            book: savedBook
        });
    } catch (err) {
        removeUpload(req.file);

        res.status(500).json({
            success: false,
            message: "Unable to add book."
        });
    }
});

// PUT - Edit an existing book
app.put("/api/books/:id", upload.single("image"), async (req, res) => {
    const idResult = idSchema.validate(req.params.id);

    if (idResult.error) {
        removeUpload(req.file);

        return res.status(400).json({
            success: false,
            message: "Invalid book ID."
        });
    }

    const { error, value } = bookSchema.validate(req.body, {
        abortEarly: false
    });

    if (error) {
        removeUpload(req.file);

        return res.status(400).json({
            success: false,
            errors: error.details.map((detail) => detail.message)
        });
    }

    try {
        const book = await Book.findById(idResult.value);

        if (!book) {
            removeUpload(req.file);

            return res.status(404).json({
                success: false,
                message: "Book not found."
            });
        }

        const updatedData = {
            ...value,
            img_name: req.file
                ? `uploads/${req.file.filename}`
                : book.img_name
        };

        const updatedBook = await Book.findByIdAndUpdate(
            idResult.value,
            updatedData,
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedBook) {
            removeUpload(req.file);

            return res.status(404).json({
                success: false,
                message: "Book not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Book updated successfully!",
            book: updatedBook
        });
    } catch (err) {
        removeUpload(req.file);

        res.status(500).json({
            success: false,
            message: "Unable to update book."
        });
    }
});

// DELETE - Remove a book
app.delete("/api/books/:id", async (req, res) => {
    const { error, value: id } = idSchema.validate(req.params.id);

    if (error) {
        return res.status(400).json({
            success: false,
            message: "Invalid book ID."
        });
    }

    try {
        const deletedBook = await Book.findByIdAndDelete(id);

        if (!deletedBook) {
            return res.status(404).json({
                success: false,
                message: "Book not found."
            });
        }

        res.status(200).json({
            success: true,
            message: "Book deleted successfully!",
            book: deletedBook
        });
    } catch (err) {
        res.status(500).json({
            success: false,
            message: "Unable to delete book."
        });
    }
});

// Handle upload errors
app.use((err, req, res, next) => {
    removeUpload(req.file);

    res.status(400).json({
        success: false,
        errors: [err.message]
    });
});

// Connect to MongoDB and initialize original books
async function startServer() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected successfully!");

        const setup = await Counter.findById("books");

        if (!setup || !setup.initialized) {
            for (const book of originalBooks) {
                await Book.updateOne(
                    { _id: book._id },
                    { $setOnInsert: book },
                    { upsert: true }
                );
            }

            const highestBook = await Book.findOne().sort({ _id: -1 });

            await Counter.findByIdAndUpdate(
                "books",
                {
                    $max: {
                        sequence: Math.max(12, highestBook?._id || 0)
                    },
                    $set: { initialized: true }
                },
                { upsert: true }
            );

            console.log("Original books initialized in MongoDB!");
        }

        app.listen(PORT, () => {
            console.log(`Dog-Eared server running on port ${PORT}`);
        });
    } catch (err) {
        console.error("Could not start server:", err.message);
        process.exit(1);
    }
}

startServer();
