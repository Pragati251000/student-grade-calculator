// Core logic for login, dashboard interaction, and localStorage persistence
const loginForm = document.getElementById("loginForm");
const userNameInput = document.getElementById("userName");
const userCodeInput = document.getElementById("userCode");
const nameError = document.getElementById("nameError");
const codeError = document.getElementById("codeError");
const welcomeName = document.getElementById("welcomeName");
const subjectContainer = document.getElementById("subjectContainer");
const addSubjectButton = document.getElementById("addSubjectButton");
const saveResultsButton = document.getElementById("saveResultsButton");
const resetButton = document.getElementById("resetButton");
const logoutButton = document.getElementById("logoutButton");
const subjectCount = document.getElementById("subjectCount");
const totalMarks = document.getElementById("totalMarks");
const averageMark = document.getElementById("averageMark");
const percentageMark = document.getElementById("percentageMark");
const progressBar = document.getElementById("progressBar");
const improvementMessage = document.getElementById("improvementMessage");
const gradeLetter = document.getElementById("gradeLetter");
const passStatus = document.getElementById("passStatus");
const highestSubject = document.getElementById("highestSubject");
const lowestSubject = document.getElementById("lowestSubject");

const STORAGE_KEY = "studentGradeCalculator";
const PANELS = [10, 20, 50, 100];
let currentMax = 10; // default active panel

const hasLoginForm = Boolean(loginForm);
const hasDashboard = Boolean(subjectContainer);

function redirectToDashboard(name) {
    localStorage.setItem("studentName", name.trim());
    window.location.href = "dashboard.html";
}

function validateLogin() {
    const nameValue = userNameInput.value.trim();
    const codeValue = userCodeInput.value.trim();
    let valid = true;

    if (!nameValue) {
        nameError.textContent = "Please enter your full name.";
        valid = false;
    } else {
        nameError.textContent = "";
    }

    if (!/^\d{6}$/.test(codeValue)) {
        codeError.textContent = "Code must be exactly 6 digits.";
        valid = false;
    } else {
        codeError.textContent = "";
    }

    return valid;
}

function createSubjectRow(subject = "", mark = "", max = currentMax) {
    const row = document.createElement("div");
    row.className = "subject-row";

    const subjectInput = document.createElement("input");
    subjectInput.type = "text";
    subjectInput.placeholder = "Subject name";
    subjectInput.value = subject;
    subjectInput.dataset.type = "name";
    subjectInput.addEventListener("input", calculateResults);

    const markInput = document.createElement("input");
    markInput.type = "number";
    markInput.min = "0";
    markInput.placeholder = "Marks Obtained";
    markInput.value = mark;
    markInput.dataset.type = "mark";
    markInput.addEventListener("input", calculateResults);

    const markError = document.createElement("span");
    markError.className = "field-error";

    const markGroup = document.createElement("div");
    markGroup.className = "field-group";
    markGroup.append(markInput, markError);

    const maxInput = document.createElement("input");
    maxInput.type = "number";
    maxInput.min = "0";
    maxInput.placeholder = "Out of";
    maxInput.value = max;
    maxInput.dataset.type = "max";
    maxInput.addEventListener("input", calculateResults);

    const maxError = document.createElement("span");
    maxError.className = "field-error";

    const maxGroup = document.createElement("div");
    maxGroup.className = "field-group";
    maxGroup.append(maxInput, maxError);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => {
        row.remove();
        saveCurrentPanel();
        calculateResults();
    });

    row.append(subjectInput, markGroup, maxGroup, removeButton);
    return row;
}

function fetchSubjects() {
    const allSubjects = [];
    PANELS.forEach(max => {
        const panelKey = `subjects_${max}`;
        const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        const subjects = savedData[panelKey] || [];
        allSubjects.push(...subjects);
    });
    return allSubjects;
}

function fetchCurrentPanelSubjects() {
    const rows = Array.from(document.querySelectorAll(".subject-row"));
    return rows.map((row) => {
        const nameInput = row.querySelector("input[data-type='name']");
        const markInput = row.querySelector("input[data-type='mark']");
        const maxInput = row.querySelector("input[data-type='max']");
        return {
            name: nameInput.value.trim(),
            mark: Number(markInput.value),
            max: Number(maxInput.value),
        };
    });
}

function saveCurrentPanel() {
    const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    savedData[`subjects_${currentMax}`] = fetchCurrentPanelSubjects();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedData));
}

function calculateResults() {
    const rows = Array.from(document.querySelectorAll(".subject-row"));
    let invalidInput = false;
    const currentSubjects = [];

    rows.forEach((row) => {
        const nameInput = row.querySelector("input[data-type='name']");
        const markInput = row.querySelector("input[data-type='mark']");
        const maxInput = row.querySelector("input[data-type='max']");
        const subjectName = nameInput.value.trim();
        const markValue = markInput.value.trim();
        const maxValue = maxInput.value.trim();

        const valid = validateSubjectInputs(markInput, maxInput, subjectName);
        if (!valid) {
            invalidInput = true;
        }

        const mark = markValue === "" ? NaN : Number(markValue);
        const max = maxValue === "" ? NaN : Number(maxValue);
        if (subjectName || markValue || maxValue) {
            currentSubjects.push({ name: subjectName, mark, max });
        }
    });

    if (invalidInput) {
        showInvalidSummary();
        return;
    }

    // Save current panel
    saveCurrentPanel();

    // Get all subjects from all panels
    const allSubjects = fetchSubjects();
    const validSubjects = allSubjects.filter((subject) =>
        !Number.isNaN(subject.mark) &&
        !Number.isNaN(subject.max) &&
        subject.mark >= 0 &&
        subject.max > 0 &&
        subject.mark <= subject.max &&
        subject.name.trim()
    );

    if (validSubjects.length === 0) {
        showInvalidSummary();
        return;
    }

    const totalObtained = validSubjects.reduce((sum, record) => sum + record.mark, 0);
    const totalMaximum = validSubjects.reduce((sum, record) => sum + record.max, 0);
    const percentage = totalMaximum ? (totalObtained / totalMaximum) * 100 : 0;
    const average = totalObtained / validSubjects.length;
    const highest = validSubjects.reduce((best, record) => (record.mark / record.max > best.mark / best.max ? record : best), validSubjects[0]);
    const lowest = validSubjects.reduce((worst, record) => (record.mark / record.max < worst.mark / worst.max ? record : worst), validSubjects[0]);

    subjectCount.textContent = String(validSubjects.length);
    totalMarks.textContent = String(totalObtained);
    document.getElementById("totalMaxMarks").textContent = String(totalMaximum);
    averageMark.textContent = average.toFixed(1);
    percentageMark.textContent = `${percentage.toFixed(1)}%`;
    updateProgressBar(percentage);
    gradeLetter.textContent = getGradeLetter(percentage);
    passStatus.textContent = percentage >= 50 ? "Pass" : "Fail";
    highestSubject.textContent = `${highest.name || "Subject"}: ${highest.mark}/${highest.max}`;
    lowestSubject.textContent = `${lowest.name || "Subject"}: ${lowest.mark}/${lowest.max}`;
    improvementMessage.textContent = getImprovementSuggestion(percentage);
}

function showInvalidSummary() {
    subjectCount.textContent = "0";
    totalMarks.textContent = "0";
    averageMark.textContent = "0";
    percentageMark.textContent = "0%";
    updateProgressBar(0);
    gradeLetter.textContent = "F";
    passStatus.textContent = "Fail";
    highestSubject.textContent = "N/A";
    lowestSubject.textContent = "N/A";
    improvementMessage.textContent = "Fix invalid marks to calculate results.";
}

function updateProgressBar(value) {
    if (progressBar) {
        const width = Math.min(Math.max(value, 0), 100);
        progressBar.style.width = `${width}%`;
    }
}

function validateSubjectInputs(markInput, maxInput, subjectName) {
    const markError = markInput.parentElement.querySelector(".field-error");
    const maxError = maxInput.parentElement.querySelector(".field-error");
    const markValue = markInput.value.trim();
    const maxValue = maxInput.value.trim();

    markInput.classList.remove("invalid");
    maxInput.classList.remove("invalid");
    markError.textContent = "";
    maxError.textContent = "";

    if (!subjectName && markValue === "" && maxValue === "") {
        return true;
    }

    if (markValue === "") {
        markError.textContent = "Enter obtained marks.";
        markInput.classList.add("invalid");
        return false;
    }

    if (maxValue === "") {
        maxError.textContent = "Enter maximum marks.";
        maxInput.classList.add("invalid");
        return false;
    }

    const mark = Number(markValue);
    const max = Number(maxValue);
    if (Number.isNaN(mark) || mark < 0) {
        markError.textContent = "Enter valid non-negative marks.";
        markInput.classList.add("invalid");
        return false;
    }

    if (Number.isNaN(max) || max <= 0) {
        maxError.textContent = "Max marks must be greater than 0.";
        maxInput.classList.add("invalid");
        return false;
    }

    if (mark > max) {
        markError.textContent = "Obtained marks cannot exceed max marks.";
        markInput.classList.add("invalid");
        return false;
    }

    return true;
}

function getGradeLetter(score) {
    if (score >= 90) return "A";
    if (score >= 75) return "B";
    if (score >= 60) return "C";
    if (score >= 40) return "D";
    return "F";
}

function getImprovementSuggestion(avg) {
    if (avg >= 85) return "Excellent performance";
    if (avg >= 70) return "You can reach Grade A";
    if (avg >= 50) return "Try to improve your marks";
    return "Needs improvement";
}

function saveDashboardData() {
    saveCurrentPanel();
    alert("Results saved successfully.");
}

function resetDashboard() {
    subjectContainer.innerHTML = "";
    subjectContainer.appendChild(createSubjectRow());
    // Reset all panels in storage
    const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    PANELS.forEach(max => {
        savedData[`subjects_${max}`] = [];
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedData));
    calculateResults();
}

function loadDashboard() {
    const storedName = localStorage.getItem("studentName");
    if (!storedName) {
        window.location.href = "index.html";
        return;
    }

    welcomeName.textContent = storedName;

    // Load current panel subjects
    loadCurrentPanel();

    // Set up tab event listeners
    setupTabs();

    calculateResults();
}

function loadCurrentPanel() {
    const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const subjects = savedData[`subjects_${currentMax}`] || [];

    subjectContainer.innerHTML = "";
    if (subjects.length > 0) {
        subjects.forEach((subject) => {
            subjectContainer.appendChild(createSubjectRow(subject.name, subject.mark, subject.max));
        });
    } else {
        subjectContainer.appendChild(createSubjectRow());
    }
}

function setupTabs() {
    const tabButtons = document.querySelectorAll(".tab-button");
    tabButtons.forEach(button => {
        button.addEventListener("click", () => {
            // Save current panel
            saveCurrentPanel();

            // Switch to new panel
            currentMax = Number(button.dataset.max);
            tabButtons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");

            // Load new panel
            loadCurrentPanel();
            calculateResults();
        });
    });
}

if (hasLoginForm) {
    loginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        if (validateLogin()) {
            redirectToDashboard(userNameInput.value);
        }
    });
}

function addSubject() {
    if (!subjectContainer) return;
    const row = createSubjectRow("", "", currentMax);
    subjectContainer.appendChild(row);
    calculateResults();
}

if (hasDashboard) {
    loadDashboard();
    addSubjectButton.addEventListener("click", (event) => {
        event.preventDefault();
        addSubject();
    });

    saveResultsButton.addEventListener("click", (event) => {
        event.preventDefault();
        saveDashboardData();
    });

    resetButton.addEventListener("click", (event) => {
        event.preventDefault();
        if (confirm("Reset all subject inputs and results?")) {
            resetDashboard();
        }
    });

    logoutButton.addEventListener("click", () => {
        localStorage.removeItem("studentName");
        window.location.href = "index.html";
    });
}
