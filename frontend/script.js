
const API_URL = window.location.origin;

console.log("AI Study Assistant frontend is running!");

const uploadBtn = document.getElementById("uploadBtn");

const pdfFile = document.getElementById("pdfFile");

const documentSelect = document.getElementById("documentSelect");

uploadBtn.addEventListener("click", async function() {

    const file = pdfFile.files[0];

    if (!file) {
        showToast("Please select a PDF file.", "error");
        return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
        showToast("Only PDF files are supported.", "error");
        return;
    }

    if (file.size === 0) {
        showToast("The selected file is empty.", "error");
        return;
    }

    const formData = new FormData();

    formData.append("file", file);

    uploadBtn.disabled = true;

    uploadBtn.textContent = "Uploading PDF...";

    try {

        const response = await fetch(API_URL + "/upload-pdf", {
            method: "POST",
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {

            showToast(
                data.detail || "PDF upload failed.",
                "error"
            );

            return;
        }

        showToast("PDF uploaded successfully!");

        try {
            await loadDocuments();
        } catch (error) {
            showToast("PDF uploaded, but document list could not refresh.", "error");
        }

    } catch (error) {

        showToast("Unable to connect to backend.", "error");

        console.log(error);

    } finally {

        uploadBtn.disabled = false;

        uploadBtn.textContent = "Upload PDF";

    }

});



async function loadDocuments() {

    try {

        const response = await fetch(API_URL + "/documents");

        if (!response.ok) {
            throw new Error("Unable to retrieve documents.");
        }

        const documents = await response.json();

        if (!Array.isArray(documents)) {
            throw new Error("Invalid document list.");
        }

        documentSelect.innerHTML =
            '<option value="">Select a PDF</option>';

        documents.forEach(doc => {

            const option = document.createElement("option");

            option.value = doc.document_id;

            option.textContent = doc.filename;

            documentSelect.appendChild(option);

        });

    } catch (error) {

        console.log(error);

        showToast("Unable to load documents.", "error");

        throw error;

    }

}

loadDocuments().catch(error => console.log(error));
const askBtn = document.getElementById("askBtn");

const questionInput = document.getElementById("questionInput");

const answerBox = document.getElementById("answerBox");

askBtn.addEventListener("click", async function() {

    const question = questionInput.value.trim();

    const documentId = documentSelect.value;

    if (!question || !documentId) {
        showToast("Please select a PDF and enter a question.", "error");
        return;
    }

    showLoading(answerBox, "Generating answer...");

askBtn.disabled = true;

    try {

        const response = await fetch(API_URL + "/ask", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                question: question,
                document_id: documentId
            })
        });

        const data = await response.json();

        if (response.ok) {
            renderMarkdown(answerBox, data.answer);

if (data.sources && data.sources.length > 0) {

    const sources = document.createElement("p");

    sources.classList.add("source-reference");

    sources.textContent =
        "Source Pages: " + data.sources.join(", ");

    answerBox.appendChild(sources);

}
            
        } else {
            answerBox.textContent = "Unable to generate answer.";
        }

    } catch (error) {
    answerBox.textContent = "Unable to connect to backend.";
    console.log(error);
} finally {
    askBtn.disabled = false;
}

});
const summaryBtn = document.getElementById("summaryBtn");

const summaryBox = document.getElementById("summaryBox");

summaryBtn.addEventListener("click", async function() {

    const documentId = documentSelect.value;

    if (!documentId) {
        showToast("Please select a PDF.", "error");
        return;
    }

showLoading(summaryBox, "Generating summary...");

summaryBtn.disabled = true;
    try {
        const response = await fetch(API_URL + "/summarize", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                document_id: documentId,
                mode: document.getElementById("summaryMode").value
            })
        });

        const data = await response.json();

        if (response.ok) {
            renderMarkdown(summaryBox, data.summary);
        } else {
            summaryBox.textContent = "Unable to generate summary.";
        }

    }catch (error) {
    summaryBox.textContent = "Unable to connect to backend.";
    console.log(error);
} finally {
    summaryBtn.disabled = false;
}
});
const mcqBtn = document.getElementById("mcqBtn");

const numQuestions = document.getElementById("numQuestions");

const mcqBox = document.getElementById("mcqBox");

mcqBtn.addEventListener("click", async function() {

    const documentId = documentSelect.value;

    const count = Number(numQuestions.value);

    if (!documentId) {
        showToast("Please select a PDF.", "error");
        return;
    }

    if (!Number.isInteger(count) || count < 1 || count > 10) {
        showToast("Please enter a number between 1 and 10.", "error");
        return;
    }
    document.getElementById("quizStats")
    .classList.add("hidden");

showLoading(mcqBox, "Generating MCQs...");

mcqBtn.disabled = true;
    try {
        const response = await fetch(API_URL + "/generate-mcq", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                document_id: documentId,
                num_questions: count
            })
        });

        const data = await response.json();

        if (response.ok && Array.isArray(data.mcqs)) {

           displayMCQs(data.mcqs);
        } else {
            mcqBox.textContent = data.message || "Unable to generate MCQs.";
        }

    }catch (error) {
    mcqBox.textContent = "Unable to connect to backend.";
    console.log(error);
} finally {
    mcqBtn.disabled = false;
}

});


function displayMCQs(mcqs) {

    mcqBox.textContent = "";

    let score = 0;
    let attempted = 0;
    const totalQuestions = mcqs.length;

    const quizStats = document.getElementById("quizStats");
    const scoreText = document.getElementById("scoreText");
    const progressText = document.getElementById("progressText");
    const progressBar = document.getElementById("progressBar");

    quizStats.classList.remove("hidden");

    function updateStats() {

        scoreText.textContent =
            `Score: ${score}/${totalQuestions}`;

        progressText.textContent =
            `Attempted: ${attempted}/${totalQuestions}`;

        const progress = (attempted / totalQuestions) * 100;

        progressBar.style.width = progress + "%";

        if (attempted === totalQuestions) {

            progressText.textContent =
                "Quiz completed! All questions attempted.";

        }
    }

    updateStats();

    mcqs.forEach((mcq, index) => {

        const questionBox = document.createElement("div");

        const question = document.createElement("h3");

        question.textContent = `${index + 1}. ${mcq.question}`;

        questionBox.appendChild(question);

        const result = document.createElement("p");

        const optionButtons = [];

        let answered = false;

        mcq.options.forEach(option => {

            const button = document.createElement("button");

            button.textContent = option;

            button.style.margin = "5px";

            optionButtons.push(button);

            button.addEventListener("click", function() {

                if (answered) {
                    return;
                }

                answered = true;

                attempted++;

                if (option === mcq.correct_answer) {

                    score++;

                    result.textContent =
                        "Correct! " + mcq.explanation;

                    button.style.backgroundColor = "#15803d";

                } else {

                    result.textContent =
                        "Incorrect! Correct answer: "
                        + mcq.correct_answer + "\n"
                        + mcq.explanation;

                    button.style.backgroundColor = "#b91c1c";
                }

                optionButtons.forEach(btn => {

                    btn.disabled = true;

                    if (btn.textContent === mcq.correct_answer) {

                        btn.style.backgroundColor = "#15803d";

                    }

                });

                updateStats();

            });

            questionBox.appendChild(button);

        });

        questionBox.appendChild(result);

        mcqBox.appendChild(questionBox);

    });

}

const historyBtn = document.getElementById("historyBtn");

const historyBox = document.getElementById("historyBox");


historyBtn.addEventListener("click", async function() {

    historyBox.textContent = "Loading history...";

    try {

        const response = await fetch(API_URL + "/history");

        const data = await response.json();

        if (!response.ok) {
            historyBox.textContent = "Unable to load history.";
            return;
        }

        historyBox.textContent = "";

        if (data.length === 0) {
            historyBox.textContent = "No chat history available.";
            return;
        }

        data.forEach(chat => {

            const chatBox = document.createElement("div");

            const question = document.createElement("h3");

            question.textContent = "Question: " + chat.question;

            const answer = document.createElement("div");

            answer.classList.add("history-answer");

            renderMarkdown(answer, chat.answer);

            

            chatBox.appendChild(question);

            chatBox.appendChild(answer);

            historyBox.appendChild(chatBox);

        });

    } catch (error) {
        historyBox.textContent = "Unable to load chat history.";
        console.log(error);
    }

});
const deleteBtn = document.getElementById("deleteBtn");


deleteBtn.addEventListener("click", async function() {

    const documentId = documentSelect.value;

    if (!documentId) {
        showToast("Please select a PDF.", "error");
        return;
    }

    const confirmed = confirm(
        "Are you sure you want to delete this document?"
    );

    if (!confirmed) {
        return;
    }

    deleteBtn.disabled = true;
    deleteBtn.textContent = "Deleting...";

    try {

        const response = await fetch(
            API_URL + "/documents/" + documentId, {
                method: "DELETE"
            }
        );

        if (!response.ok) {
            showToast("Unable to delete document.", "error");
            return;
        }

        showToast("Document deleted successfully!");

        try {

            await loadDocuments();

        } catch (error) {

            showToast(
                "Document deleted, but list could not refresh.",
                "error"
            );

        }

    } catch (error) {

        showToast("Unable to connect to backend.", "error");

        console.log(error);

    } finally {

        deleteBtn.disabled = false;

        deleteBtn.textContent = "Delete Document";

    }

});


function showSection(sectionName) {

    const navButtons = document.querySelectorAll(".sidebar button");

    navButtons.forEach(button => {
        button.classList.remove("active");
    });

    document.getElementById("nav-" + sectionName)
        .classList.add("active");

    const sections = [
        "dashboardSection",
        "askSection",
        "summarySection",
        "mcqSection",
        "historySection"
    ];

    sections.forEach(id => {
        document.getElementById(id).classList.add("hidden");
    });

    document.getElementById(sectionName + "Section")
        .classList.remove("hidden");

}

showSection("dashboard");



const themeBtn = document.getElementById("themeBtn");

const savedTheme = localStorage.getItem("theme");

if (savedTheme === "light") {

    document.body.classList.add("light-mode");

    themeBtn.textContent = "🌙 Dark Mode";

}

themeBtn.addEventListener("click", function() {

    document.body.classList.toggle("light-mode");

    if (document.body.classList.contains("light-mode")) {

        themeBtn.textContent = "🌙 Dark Mode";

        localStorage.setItem("theme", "light");

    } else {

        themeBtn.textContent = "☀ Light Mode";

        localStorage.setItem("theme", "dark");

    }

});

const dropZone = document.getElementById("dropZone");

const fileName = document.getElementById("fileName");

dropZone.addEventListener("dragover", function(event) {

    event.preventDefault();

    dropZone.classList.add("drag-over");

});

dropZone.addEventListener("dragleave", function() {

    dropZone.classList.remove("drag-over");

});

dropZone.addEventListener("drop", function(event) {

    event.preventDefault();

    dropZone.classList.remove("drag-over");

    const file = event.dataTransfer.files[0];

    if (!file) {
        return;
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
        showToast("Please select a PDF file.", "error");
        return;
    }

    const dataTransfer = new DataTransfer();

    dataTransfer.items.add(file);

    pdfFile.files = dataTransfer.files;

    fileName.textContent = file.name;

});

pdfFile.addEventListener("change", function() {

    if (pdfFile.files.length > 0) {

        fileName.textContent = pdfFile.files[0].name;

    } else {

        fileName.textContent = "No file selected";

    }

});
function showLoading(box, message) {

    box.textContent = "";

    const spinner = document.createElement("span");

    spinner.classList.add("spinner");

    box.appendChild(spinner);

    box.appendChild(document.createTextNode(message));

}
const copyBtn = document.getElementById("copyBtn");

copyBtn.addEventListener("click", async function() {

    const answer = answerBox.textContent.trim();

    if (!answer || askBtn.disabled ||
        answer === "Your answer will appear here.") {
        showToast("No AI answer available to copy.", "error");
        return;
    }

    try {

        await navigator.clipboard.writeText(answer);

        copyBtn.textContent = "✓ Copied!";

        setTimeout(function() {

            copyBtn.textContent = "📋 Copy Answer";

        }, 2000);

    } catch (error) {

        showToast("Unable to copy answer.", "error");

    }

});

let toastTimer;

function showToast(message, type = "success") {

    const toast = document.getElementById("toast");

    clearTimeout(toastTimer);

    toast.textContent = message;

    toast.classList.remove("error");

    if (type === "error") {
        toast.classList.add("error");
    }

    toast.classList.add("show");

    toastTimer = setTimeout(function() {

        toast.classList.remove("show");

    }, 3000);

}

function renderMarkdown(box, content) {

    if (!window.marked || !window.DOMPurify) {
        box.textContent = content;
        return;
    }

    const html = marked.parse(content);

    const cleanHTML = DOMPurify.sanitize(html);

    box.innerHTML = cleanHTML;

    if (typeof renderMathInElement === "function") {

        renderMathInElement(box, {

            delimiters: [
                {left: "$$", right: "$$", display: true},
                {left: "$", right: "$", display: false}
            ],

            throwOnError: false,

            trust: false

        });

    }

}
