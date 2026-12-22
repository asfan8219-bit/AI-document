
import { useRef, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5000";

function App() {
  const [activeTab, setActiveTab] = useState("Overview");
  const [language, setLanguage] = useState("English");

  const [file, setFile] = useState(null);
  const [documentText, setDocumentText] = useState("");
  const [uploading, setUploading] = useState(false);

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  const [listening, setListening] = useState(false);

  const fileRef = useRef(null);
  const recognitionRef = useRef(null);

  const languages = [
    "English",
    "Hindi",
    "Urdu",
    "Telugu",
    "Kannada",
  ];

  const languageCodes = {
    English: "en-US",
    Hindi: "hi-IN",
    Urdu: "ur-PK",
    Telugu: "te-IN",
    Kannada: "kn-IN",
  };

  // Upload document to backend
  async function handleFile(event) {
    const selectedFile = event.target.files[0];

    if (!selectedFile) return;

    const validType =
      selectedFile.type === "application/pdf" ||
      selectedFile.type === "text/plain" ||
      selectedFile.name.toLowerCase().endsWith(".txt");

    if (!validType) {
      alert("Please select a PDF or TXT file.");
      event.target.value = "";
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      alert("File size must be less than 10 MB.");
      event.target.value = "";
      return;
    }

    const formData = new FormData();

    formData.append("document", selectedFile);

    setUploading(true);
    setDocumentText("");
    setMessages([]);
    setFile(null);

    try {
      const response = await fetch(
        `${API_URL}/api/documents/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Document upload failed.");
      }

      setFile(selectedFile);
      setDocumentText(data.text);

      alert("Document uploaded successfully!");

    } catch (error) {
      console.error("Upload Error:", error);
      alert(error.message || "Unable to upload document.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // Send question to Groq AI
  async function sendMessage() {
    const userQuestion = question.trim();

    if (!userQuestion || chatLoading) return;

    if (!documentText) {
      alert("Please upload a document first.");
      return;
    }

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text: userQuestion,
      },
    ]);

    setQuestion("");
    setChatLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question: `${userQuestion}\n\nPlease respond in ${language}.`,
            documentText,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "AI response failed.");
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: data.answer,
        },
      ]);

    } catch (error) {
      console.error("Chat Error:", error);

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          text: error.message || "Something went wrong.",
        },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  // Voice input
  function startVoice() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Voice input is not supported. Please use Chrome.");
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = languageCodes[language];
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      setQuestion(event.results[0][0].transcript);
      setListening(false);
    };

    recognition.onerror = () => {
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;

    setListening(true);
    recognition.start();
  }

  function stopVoice() {
    recognitionRef.current?.stop();
    setListening(false);
  }

  // Speak AI response
  function speak(text) {
    if (!("speechSynthesis" in window)) {
      alert("Voice output is not supported in this browser.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = languageCodes[language];

    window.speechSynthesis.speak(utterance);
  }

  const navItems = [
    { name: "Overview", icon: "◫" },
    { name: "My Documents", icon: "▤" },
    { name: "AI Assistant", icon: "✧" },
    { name: "Insights", icon: "◈" },
    { name: "History", icon: "◷" },
  ];

  return (
    <div className="app-shell">

      <aside className="sidebar">

        <div className="brand">
          <div className="brand-icon">✦</div>

          <div>
            <h2>DocuMind<span>AI</span></h2>
            <small>INTELLIGENT WORKSPACE</small>
          </div>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav className="navigation">
          {navItems.map((item) => (
            <button
              key={item.name}
              className={`nav-item ${
                activeTab === item.name ? "active" : ""
              }`}
              onClick={() => setActiveTab(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>

              {item.name}

              {item.name === "AI Assistant" && (
                <span className="new-label">AI</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">

          <div className="upgrade-card">
            <div className="upgrade-icon">✧</div>
            <h3>Unlock more with AI</h3>
            <p>Your intelligent document workspace.</p>

            <button onClick={() => setActiveTab("AI Assistant")}>
              Explore AI <span>→</span>
            </button>
          </div>

          <button
            className="nav-item settings-button"
            onClick={() => setActiveTab("Settings")}
          >
            <span className="nav-icon">⚙</span>
            Settings
          </button>

          <div className="profile">
            <div className="avatar">A</div>

            <div className="profile-info">
              <strong>My Workspace</strong>
              <small>Personal Account</small>
            </div>

            <span className="profile-menu">···</span>
          </div>

        </div>
      </aside>

      <main className="main-content">

        <header className="topbar">

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{activeTab}</strong>
          </div>

          <div className="topbar-actions">

            <label className="language-select">
              <span>◎</span>

              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                {languages.map((lang) => (
                  <option key={lang}>{lang}</option>
                ))}
              </select>
            </label>

            <button className="notification">♧</button>
            <div className="top-avatar">A</div>

          </div>
        </header>

        <div className="dashboard">

          <section className="welcome-section">

            <div>
              <div className="date-label">
                YOUR AI DOCUMENT WORKSPACE
              </div>

              <h1>Welcome back<span>.</span></h1>

              <p>
                Turn your documents into knowledge.
                Ask questions, discover insights and get things done.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => fileRef.current.click()}
              disabled={uploading}
            >
              <span>＋</span>
              {uploading ? "Uploading..." : "Upload document"}
            </button>

          </section>

          <section className="stats-grid">

            <div className="stat-card">
              <div className="stat-top">
                <span>Total Documents</span>
                <span className="stat-icon purple">▤</span>
              </div>

              <h2>{file ? "1" : "0"}</h2>
              <small>Your uploaded documents</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>AI Conversations</span>
                <span className="stat-icon blue">✧</span>
              </div>

              <h2>
                {messages.filter((m) => m.role === "user").length}
              </h2>

              <small>Questions in this session</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>Languages</span>
                <span className="stat-icon pink">◎</span>
              </div>

              <h2>05</h2>
              <small>Multilingual support</small>
            </div>

            <div className="stat-card">
              <div className="stat-top">
                <span>AI Status</span>
                <span className="status-dot"></span>
              </div>

              <h2 className="ready-text">
                {chatLoading ? "Busy" : "Ready"}
              </h2>

              <small>Workspace is available</small>
            </div>

          </section>

          <section className="content-grid">

            <div className="panel upload-panel">

              <div className="panel-heading">

                <div>
                  <h2>Upload your document</h2>
                  <p>Start by adding a PDF or TXT file.</p>
                </div>

                <span className="heading-icon">↥</span>

              </div>

              <div
                className="upload-area"
                onClick={() => fileRef.current.click()}
              >
                <div className="upload-icon">↥</div>

                <h3>Drop your document here</h3>
                <p>or click to browse files</p>

                <span className="file-types">
                  PDF and TXT · Max 10 MB
                </span>

                <button className="browse-button" type="button">
                  Browse files
                </button>
              </div>

              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain"
                hidden
                onChange={handleFile}
              />

              {uploading && (
                <div className="uploaded-file">
                  Uploading document...
                </div>
              )}

              {file && (
                <div className="uploaded-file">

                  <span className="file-symbol">▤</span>

                  <div>
                    <strong>{file.name}</strong>
                    <small>
                      {(file.size / 1024).toFixed(1)} KB · Uploaded
                    </small>
                  </div>

                  <button
                    onClick={() => {
                      setFile(null);
                      setDocumentText("");
                      setMessages([]);
                    }}
                  >
                    ×
                  </button>

                </div>
              )}

            </div>

            <div className="panel quick-panel">

              <div className="panel-heading">

                <div>
                  <h2>Quick actions</h2>
                  <p>What would you like AI to do?</p>
                </div>

                <span className="heading-icon">✧</span>

              </div>

              <div className="quick-actions">

                {[
                  ["✧", "Summarize document", "Get a quick overview"],
                  ["◈", "Extract key points", "Find important information"],
                  ["☑", "Action items", "Discover tasks and deadlines"],
                  ["◎", "Ask AI anything", "Explore your document"],
                ].map((action) => (

                  <button
                    className="quick-action"
                    key={action[1]}
                    onClick={() => {
                      setActiveTab("AI Assistant");
                      setQuestion(action[1]);
                    }}
                  >
                    <span className="action-icon">{action[0]}</span>

                    <span className="action-text">
                      <strong>{action[1]}</strong>
                      <small>{action[2]}</small>
                    </span>

                    <span className="action-arrow">→</span>
                  </button>

                ))}

              </div>
            </div>

          </section>

          <section className="panel chat-panel">

            <div className="panel-heading">

              <div>
                <h2>AI Assistant</h2>
                <p>Have a conversation with your document.</p>
              </div>

              <span className="ai-badge">✦ AI POWERED</span>

            </div>

            {!file && (
              <div className="chat-content">
                <div className="ai-avatar">✦</div>

                <div className="chat-welcome">
                  <strong>Your document assistant is ready.</strong>

                  <p>
                    Upload a document and ask questions using text or voice.
                    Answers will be based on your document.
                  </p>
                </div>
              </div>
            )}

            {messages.map((message, index) => (

              <div
                className={
                  message.role === "user"
                    ? "user-message"
                    : "ai-message"
                }
                key={index}
              >

                <strong>
                  {message.role === "user" ? "You" : "DocuMind AI"}
                </strong>

                <p>{message.text}</p>

                {message.role === "assistant" && (
                  <button
                    className="speak-button"
                    onClick={() => speak(message.text)}
                  >
                    ♫ Listen
                  </button>
                )}

              </div>

            ))}

            {chatLoading && (
              <div className="ai-message">
                DocuMind AI is thinking...
              </div>
            )}

            <div className="chat-input-area">

              <button
                className={`mic-button ${
                  listening ? "listening" : ""
                }`}
                onClick={listening ? stopVoice : startVoice}
                title="Voice input"
              >
                {listening ? "■" : "🎙"}
              </button>

              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendMessage();
                }}
                placeholder="Ask anything about your document..."
                disabled={chatLoading}
              />

              <button
                className="send-button"
                onClick={sendMessage}
                disabled={chatLoading || !question.trim()}
              >
                {chatLoading ? "..." : "Send ↗"}
              </button>

            </div>

            <div className="chat-footer">

              <span>
                ✧ AI responses will be grounded in your document.
              </span>

              <button
                onClick={() =>
                  speak("Hello! Welcome to DocuMind AI.")
                }
              >
                ♫ Test voice output
              </button>

            </div>

          </section>

          <footer className="dashboard-footer">
            <span>© 2026 DocuMind AI</span>
            <span>Built for smarter document understanding ✦</span>
          </footer>

        </div>
      </main>
    </div>
  );
}

export default App;

