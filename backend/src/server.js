
const express = require("express");
const cors = require("cors");
const Groq = require("groq-sdk");
const multer = require("multer");
const { PDFParse } = require("pdf-parse");
const dotenv = require("dotenv");

// Load environment variables
dotenv.config();

const app = express();

// Groq AI configuration
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});

// Middleware
app.use(cors());
app.use(express.json());

// Multer configuration
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

// ----------------------------------
// 1. HEALTH CHECK API
// ----------------------------------

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "DocuMind AI backend is running!"
  });
});

// ----------------------------------
// 2. DOCUMENT UPLOAD API
// ----------------------------------

app.post("/api/documents/upload", (req, res) => {

  upload.single("document")(req, res, async (error) => {

    let parser;

    try {

      // Handle Multer errors
      if (error) {

        if (error instanceof multer.MulterError) {
          return res.status(400).json({
            success: false,
            message:
              error.code === "LIMIT_FILE_SIZE"
                ? "File size must be less than 10 MB."
                : error.message
          });
        }

        return res.status(400).json({
          success: false,
          message: error.message
        });
      }

      // Check uploaded file
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please upload a PDF or TXT file using the document field."
        });
      }

      const fileName = req.file.originalname;

      const fileExtension = fileName
        .split(".")
        .pop()
        .toLowerCase();

      let extractedText = "";

      // PDF text extraction
      if (fileExtension === "pdf") {

        parser = new PDFParse({
          data: req.file.buffer
        });

        const result = await parser.getText();

        extractedText = result.text;
      }

      // TXT text extraction
      else if (fileExtension === "txt") {

        extractedText = req.file.buffer.toString("utf-8");

      }

      // Unsupported file
      else {

        return res.status(400).json({
          success: false,
          message: "Only PDF and TXT files are allowed."
        });

      }

      // Check extracted text
      if (!extractedText || !extractedText.trim()) {

        return res.status(400).json({
          success: false,
          message: "No readable text found in this document."
        });

      }

      // Successful response
      return res.status(200).json({
        success: true,
        message: "Document uploaded and text extracted successfully.",
        fileName: fileName,
        text: extractedText
      });

    } catch (error) {

      console.error("Document Upload Error:", error);

      return res.status(500).json({
        success: false,
        message: "Document processing failed."
      });

    } finally {

      if (parser) {
        await parser.destroy();
      }

    }

  });

});

// ----------------------------------
// 3. AI CHAT API
// ----------------------------------

app.post("/api/chat", async (req, res) => {

  try {

    const { question, documentText } = req.body;

    // Validate question
    if (!question || !question.trim()) {

      return res.status(400).json({
        success: false,
        message: "Question is required."
      });

    }

    // Validate document
    if (!documentText || !documentText.trim()) {

      return res.status(400).json({
        success: false,
        message: "Please upload a document first."
      });

    }

    // Groq AI request
    const completion = await groq.chat.completions.create({

      model: "openai/gpt-oss-120b",

      messages: [

        {
          role: "system",

          content: `You are DocuMind AI, an intelligent document assistant.

Your job is to answer questions using only the provided document.

Rules:
1. Never invent information.
2. If information is unavailable, say it is not mentioned in the document.
3. Give clear and simple answers.
4. Use bullet points when helpful.
5. Understand the user's question in the language they use.
6. Reply in the same language as the user's question.`
        },

        {
          role: "user",

          content: `DOCUMENT CONTENT:

${documentText}

USER QUESTION:

${question}`
        }

      ],

      temperature: 0.3

    });

    const answer = completion.choices[0].message.content;

    return res.status(200).json({

      success: true,
      question: question,
      answer: answer

    });

  } catch (error) {

    console.error("Groq API Error:", error.message);

    return res.status(500).json({

      success: false,
      message: "AI response failed. Please try again."

    });

  }

});

// ----------------------------------
// 4. GLOBAL ERROR HANDLER
// ----------------------------------

app.use((error, req, res, next) => {

  console.error("Server Error:", error);

  return res.status(500).json({

    success: false,
    message: "Internal server error."

  });

});

// ----------------------------------
// 5. START SERVER
// ----------------------------------

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {

  console.log(
    `DocuMind AI server running on port ${PORT}`
  );

});




