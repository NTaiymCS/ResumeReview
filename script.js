// CareerMatch
// Resume + Job Analyzer
//
// This script reads the resume and job posting supplied by the user.
// It does not depend on a specific resume or job posting.

let resumeText = "";
let resumeData = null;
let currentAnalysis = [];

const RESUME_KEY = "careerMatchResume";
const APPLICATION_KEY = "careerMatchApplications";

// ======================================================
// PAGE ELEMENTS
// ======================================================

const resumeUpload = document.getElementById("resume-upload");
const resumeStatus = document.getElementById("resume-status");
const jobDescription = document.getElementById("job-description");
const characterCount = document.getElementById("character-count");
const analyzeButton = document.getElementById("analyze-button");
const results = document.getElementById("results");
const matchScore = document.getElementById("match-score");
const matchMessage = document.getElementById("match-message");
const matchingSkills = document.getElementById("matching-skills");
const missingSkills = document.getElementById("missing-skills");
const requiredSkills = document.getElementById("required-skills");
const preferredSkills = document.getElementById("preferred-skills");
const recommendations = document.getElementById("recommendations");
const applicationFormContainer =
    document.getElementById("application-form-container");
const applicationForm =
    document.getElementById("application-form");
const applicationList =
    document.getElementById("application-list");
const confirmation =
    document.getElementById("follow-up-confirmation");

// ======================================================
// TEXT FUNCTIONS
// ======================================================

function cleanText(text) {
    return String(text || "")
        .replace(/\u00a0/g, " ")
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/\u2013/g, "-")
        .replace(/\u2014/g, "-")
        .replace(/[ \t]+/g, " ")
        .trim();
}

function cleanLine(text) {
    return String(text || "")
        .replace(/\u00a0/g, " ")
        .trim();
}

function normalizeText(text) {
    return cleanText(text)
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9+#./-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function escapeHTML(text) {
    return String(text || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function removeDuplicates(items) {
    const answer = [];
    const seen = new Set();

    items.forEach(function (item) {
        const value = cleanText(item);

        if (!value) {
            return;
        }

        const key = normalizeText(value);

        if (!seen.has(key)) {
            seen.add(key);
            answer.push(value);
        }
    });

    return answer;
}

function removeBullet(line) {
    return String(line || "")
        .replace(/^[\s•●○▪▫◦‣⁃*]+\s*/, "")
        .replace(/^[-–—]\s*/, "")
        .replace(/^\\-\s*/, "")
        .replace(/^\d+[\.)]\s*/, "")
        .trim();
}

function isBullet(line) {
    return (
        /^[\s•●○▪▫◦‣⁃*]+\s*/.test(line) ||
        /^[-–—]\s+/.test(line) ||
        /^\\-\s+/.test(line) ||
        /^\d+[\.)]\s+/.test(line)
    );
}

// ======================================================
// RESUME SECTIONS
// ======================================================

function identifyResumeSection(line) {
    const value = normalizeText(line);

    if (/^(education|education training)$/.test(value)) {
        return "education";
    }

    if (/^(coursework|relevant coursework|relevant courses)$/.test(value)) {
        return "coursework";
    }

    if (
        /^(skills|technical skills|technical competencies|technologies|technical proficiencies)$/.test(value)
    ) {
        return "skills";
    }

    if (
        /^(experience|professional experience|work experience|employment history)$/.test(value)
    ) {
        return "experience";
    }

    if (
        /^(projects|project experience|technical projects)$/.test(value)
    ) {
        return "projects";
    }

    if (
        /^(certifications|certificates|licenses certifications)$/.test(value)
    ) {
        return "certifications";
    }

    if (/^(awards|honors|awards honors)$/.test(value)) {
        return "awards";
    }

    if (/^(summary|professional summary|profile|objective)$/.test(value)) {
        return "summary";
    }

    return null;
}

function parseResumeSections(text) {
    const lines = getResumeLines(text);

    const sections = {
        contact: [],
        summary: [],
        education: [],
        coursework: [],
        skills: [],
        experience: [],
        projects: [],
        certifications: [],
        awards: [],
        other: []
    };

    let currentSection = "contact";

    lines.forEach(function (line) {
        const section = identifyResumeSection(line);

        if (section) {
            currentSection = section;
            return;
        }

        if (sections[currentSection]) {
            sections[currentSection].push(line);
        }
    });

    return sections;
}

function getResumeLines(text) {
    return cleanText(text)
        .split("\n")
        .map(function (line) {
            return cleanLine(line);
        })
        .filter(function (line) {
            return line.length > 0;
        });
}

// ======================================================
// CONTACT INFORMATION
// ======================================================

function findEmail(text) {
    const match = String(text || "").match(
        /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
    );

    return match ? match[0] : "";
}

function findPhone(text) {
    const match = String(text || "").match(
        /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}/
    );

    return match ? match[0] : "";
}

function findLinkedIn(text) {
    const match = String(text || "").match(
        /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/[^\s)]+/i
    );

    return match ? match[0] : "";
}

function findGitHub(text) {
    const match = String(text || "").match(
        /(?:https?:\/\/)?(?:www\.)?github\.com\/[^\s)]+/i
    );

    return match ? match[0] : "";
}

// ======================================================
// EDUCATION
// ======================================================

function parseEducation(lines) {
    const text = lines.join(" ");

    const result = {
        text: text,
        degree: "",
        major: "",
        school: "",
        graduationDate: "",
        rawLines: lines
    };

    for (let i = 0; i < lines.length; i++) {
        if (
            /\b(bachelor|master|associate|doctorate|doctoral|ph\.?d\.?|b\.s\.?|b\.a\.?|m\.s\.?|m\.a\.?|a\.s\.?|a\.a\.?)\b/i.test(
                lines[i]
            )
        ) {
            result.degree = lines[i];
            break;
        }
    }

    for (let i = 0; i < lines.length; i++) {
        const match = lines[i].match(
            /(?:major(?:ing)?(?:\s+in)?|degree\s+in)\s+([^,|]+)/i
        );

        if (match) {
            result.major = match[1].trim();
            break;
        }
    }

    if (!result.major) {
        const majorMatch = text.match(
            /\b(software engineering|computer science|computer engineering|information technology|information systems|data science|cybersecurity|computer information systems)\b/i
        );

        if (majorMatch) {
            result.major = majorMatch[1];
        }
    }

    for (let i = 0; i < lines.length; i++) {
        if (
            /\b(university|college|institute|school)\b/i.test(
                lines[i]
            )
        ) {
            result.school = lines[i];
            break;
        }
    }

    const graduationPatterns = [
        /\b(?:expected|anticipated|graduation|graduate)\b.{0,40}\b(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\.?\s+\d{4}\b/i,
        /\b(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}\b/i,
        /\b20\d{2}\b/
    ];

    for (let i = 0; i < graduationPatterns.length; i++) {
        const match = text.match(graduationPatterns[i]);

        if (match) {
            result.graduationDate = match[0];
            break;
        }
    }

    return result;
}

// ======================================================
// COURSEWORK
// ======================================================

function parseCoursework(lines) {
    const courses = [];

    lines.forEach(function (line) {
        const cleaned = removeBullet(line);

        if (!cleaned) {
            return;
        }

        const pieces = cleaned.split(/[,;|•]/);

        pieces.forEach(function (piece) {
            const course = piece.trim();

            if (course.length >= 3) {
                courses.push(course);
            }
        });
    });

    return removeDuplicates(courses);
}

// ======================================================
// SKILLS
// ======================================================

function parseSkills(lines) {
    const skills = [];

    lines.forEach(function (line) {
        const cleaned = removeBullet(line);

        if (!cleaned) {
            return;
        }

        const pieces = cleaned.split(/[,;|•]/);

        pieces.forEach(function (piece) {
            const skill = piece.trim();

            if (skill.length >= 2) {
                skills.push(skill);
            }
        });
    });

    return removeDuplicates(skills);
}

// ======================================================
// BUILD RESUME DATA
// ======================================================

function buildResumeData(text) {
    const sections = parseResumeSections(text);

    const education = parseEducation(
        sections.education
    );

    const coursework = parseCoursework(
        sections.coursework
    );

    const skills = parseSkills(
        sections.skills
    );

    return {
        text: cleanText(text),

        lines: getResumeLines(text),

        sections: sections,

        education: education,

        coursework: coursework,

        skills: skills,

        experience: sections.experience,

        projects: sections.projects,

        certifications: sections.certifications,

        awards: sections.awards,

        summary: sections.summary,

        email: findEmail(text),

        phone: findPhone(text),

        linkedin: findLinkedIn(text),

        github: findGitHub(text)
    };
}

// ======================================================
// SAVE / LOAD RESUME
// ======================================================

function saveResume() {
    if (!resumeData) {
        return;
    }

    try {
        localStorage.setItem(
            RESUME_KEY,
            JSON.stringify(resumeData)
        );
    }
    catch (error) {
        console.error(
            "Could not save resume:",
            error
        );
    }
}

function loadSavedResume() {
    try {
        const saved =
            localStorage.getItem(RESUME_KEY);

        if (!saved) {
            return;
        }

        const data = JSON.parse(saved);

        if (!data || !data.text) {
            return;
        }

        resumeData = data;
        resumeText = data.text;

        showSavedResume();

        console.log("Saved resume loaded.");
        console.log("Resume data:", resumeData);
    }
    catch (error) {
        console.error(
            "Could not load saved resume:",
            error
        );
    }
}

function showSavedResume() {
    if (!resumeStatus) {
        return;
    }

    const fileName =
        resumeData.fileName ||
        "Saved resume";

    resumeStatus.innerHTML = `
        <span class="resume-uploaded">
            ✓ ${escapeHTML(fileName)}
            uploaded successfully
        </span>

        <button
            type="button"
            id="delete-resume"
            class="delete-resume"
        >
            Delete Resume
        </button>
    `;

    const deleteButton =
        document.getElementById(
            "delete-resume"
        );

    if (deleteButton) {
        deleteButton.addEventListener(
            "click",
            deleteResume
        );
    }
}

function deleteResume() {
    const shouldDelete = confirm(
        "Delete this saved resume?"
    );

    if (!shouldDelete) {
        return;
    }

    localStorage.removeItem(RESUME_KEY);

    resumeText = "";
    resumeData = null;
    currentAnalysis = [];

    if (resumeUpload) {
        resumeUpload.value = "";
    }

    if (resumeStatus) {
        resumeStatus.innerHTML = `
            <span>
                No resume selected.
            </span>
        `;
    }
}

// ======================================================
// RESUME UPLOAD
// ======================================================

if (resumeUpload) {
    resumeUpload.addEventListener(
        "change",
        async function () {

            const file = this.files[0];

            if (!file) {
                return;
            }

            if (
                !file.name
                    .toLowerCase()
                    .endsWith(".docx")
            ) {

                resumeStatus.textContent =
                    "Please upload a .DOCX Word document.";

                this.value = "";

                return;
            }

            if (
                typeof mammoth === "undefined"
            ) {

                alert(
                    "The resume reader could not load. Make sure the Mammoth script is included before script.js."
                );

                console.error(
                    "Mammoth is undefined."
                );

                return;
            }

            resumeStatus.textContent =
                "Reading resume...";

            try {

                const arrayBuffer =
                    await file.arrayBuffer();

                const result =
                    await mammoth.extractRawText({
                        arrayBuffer: arrayBuffer
                    });

                const extractedText =
                    cleanText(result.value);

                console.log(
                    "Extracted resume text:",
                    extractedText
                );

                if (!extractedText) {
                    throw new Error(
                        "No text was extracted from the DOCX."
                    );
                }

                resumeText =
                    extractedText;

                resumeData =
                    buildResumeData(
                        resumeText
                    );

                resumeData.fileName =
                    file.name;

                saveResume();

                showSavedResume();

                console.log(
                    "Resume parsed successfully."
                );

                console.log(
                    "Education:",
                    resumeData.education
                );

                console.log(
                    "Coursework:",
                    resumeData.coursework
                );

                console.log(
                    "Skills:",
                    resumeData.skills
                );

                console.log(
                    "Experience:",
                    resumeData.experience
                );

                console.log(
                    "Projects:",
                    resumeData.projects
                );

            }
            catch (error) {

                console.error(
                    "Resume parsing error:",
                    error
                );

                resumeStatus.innerHTML = `
                    <span class="resume-error">
                        Unable to read this resume.
                    </span>
                `;

                alert(
                    "CareerMatch could not read this DOCX file. Check the browser console for more information."
                );
            }
        }
    );
}

// ======================================================
// JOB POSTING SECTIONS
// ======================================================

function normalizeHeading(line) {
    return cleanText(line)
        .toLowerCase()
        .replace(/[:\-–—]+$/, "")
        .trim();
}

function getJobSection(line) {
    const value =
        normalizeHeading(line);

    if (
        value === "basic qualifications" ||
        value === "basic qualification" ||
        value === "required qualifications" ||
        value === "required qualification" ||
        value === "minimum qualifications" ||
        value === "minimum qualification" ||
        value === "requirements" ||
        value === "required skills"
    ) {
        return "required";
    }

    if (
        value === "preferred qualifications" ||
        value === "preferred qualification" ||
        value === "preferred skills" ||
        value === "desired qualifications" ||
        value === "desired qualification" ||
        value === "nice to have" ||
        value === "preferred"
    ) {
        return "preferred";
    }

    if (
        value === "key job responsibilities" ||
        value === "key responsibilities" ||
        value === "job responsibilities" ||
        value === "responsibilities" ||
        value === "what you'll do" ||
        value === "what you will do"
    ) {
        return "responsibilities";
    }

    return null;
}

function parseJobSections(text) {
    const lines =
        cleanText(text)
            .split("\n")
            .map(function (line) {
                return cleanLine(line);
            })
            .filter(function (line) {
                return line.length > 0;
            });

    const sections = {
        required: [],
        preferred: [],
        responsibilities: [],
        general: []
    };

    let currentSection = "general";

    lines.forEach(function (line) {

        const section =
            getJobSection(line);

        if (section) {
            currentSection = section;
            return;
        }

        sections[currentSection].push({
            text: removeBullet(line),
            bullet: isBullet(line)
        });
    });

    return sections;
}

// ======================================================
// JOB REQUIREMENT FILTER
// ======================================================

function isUsefulRequirement(text) {
    const value =
        normalizeText(text);

    if (value.length < 8) {
        return false;
    }

    const ignored = [
        /^amazon is an equal opportunity/,
        /^we are an equal opportunity/,
        /^we do not discriminate/,
        /^locations are subject to change/,
        /^applications are reviewed/,
        /^for an update/,
        /^during your application/,
        /^while team placement/,
        /^at amazon we/,
        /^we seek individuals/,
        /^we're looking/,
        /^we are looking/,
        /^do you want/,
        /^do you enjoy/,
        /^do you like/,
        /^our culture/,
        /^our mission/,
        /^our company/,
        /^join us/
    ];

    return !ignored.some(
        function (pattern) {
            return pattern.test(value);
        }
    );
}

// ======================================================
// ATOMIC REQUIREMENTS
// ======================================================
//
// This is the biggest update.
//
// Instead of comparing a whole paragraph like:
//
// "Experience with one or more of the following:
// AI tools, AWS, SQL and NoSQL, Git..."
//
// the analyzer turns the requirement into
// smaller concepts and checks each one separately.

function createAtomicRequirement(
    text,
    priority,
    category
) {
    return {
        text: cleanText(text),
        priority: priority,
        category: category || "skill"
    };
}


// ======================================================
// FIND SPECIAL REQUIREMENT TYPES
// ======================================================

function getAtomicRequirements(
    text,
    priority
) {

    const cleaned =
        cleanText(text);

    const lower =
        normalizeText(cleaned);

    const requirements = [];


    // ------------------------------------------
    // Programming languages
    // ------------------------------------------

    const languageMatch =
        cleaned.match(
            /(?:programming language|general-purpose programming language)[^:]*?(?:such as|including)\s+(.+)/i
        );


    if (languageMatch) {

        let languages =
            languageMatch[1]
                .replace(
                    /[.!?]+$/,
                    ""
                )
                .replace(
                    /\s+or\s+/gi,
                    ","
                )
                .replace(
                    /\s+and\/or\s+/gi,
                    ","
                )
                .split(",");


        languages.forEach(
            function (language) {

                const value =
                    language.trim();


                if (
                    value.length > 1 &&
                    value.length < 50
                ) {

                    requirements.push(
                        createAtomicRequirement(
                            value,
                            priority,
                            "programming"
                        )
                    );

                }

            }
        );


        if (requirements.length) {
            return requirements;
        }
    }


    // ------------------------------------------
    // Data structures / algorithms / OOP
    // ------------------------------------------

    if (
        /data structure/i.test(cleaned) ||
        /algorithm/i.test(cleaned) ||
        /object.?oriented/i.test(cleaned)
    ) {

        if (
            /data structure/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "data structures",
                    priority,
                    "data-structures"
                )
            );

        }


        if (
            /algorithm/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "algorithm development",
                    priority,
                    "algorithms"
                )
            );

        }


        if (
            /object.?oriented/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "object-oriented programming",
                    priority,
                    "oop"
                )
            );

        }


        if (requirements.length) {
            return requirements;
        }
    }


    // ------------------------------------------
    // Database systems
    // ------------------------------------------

    if (
        /\bsql\b/i.test(cleaned) ||
        /\bnosql\b/i.test(cleaned)
    ) {

        if (
            /\bsql\b/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "SQL",
                    priority,
                    "database"
                )
            );

        }


        if (
            /\bnosql\b/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "NoSQL",
                    priority,
                    "database"
                )
            );

        }


        // If the sentence also has other
        // separate skills, pull those out.

        if (
            /\bAWS\b/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "AWS",
                    priority,
                    "cloud"
                )
            );

        }


        if (
            /version control/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "version control",
                    priority,
                    "version-control"
                )
            );

        }


        if (
            /open.?source/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "open-source development",
                    priority,
                    "open-source"
                )
            );

        }


        if (
            /debugging/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "debugging",
                    priority,
                    "debugging"
                )
            );

        }


        if (
            /troubleshooting/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "troubleshooting",
                    priority,
                    "troubleshooting"
                )
            );

        }


        if (requirements.length) {
            return removeAtomicDuplicates(
                requirements
            );
        }
    }


    // ------------------------------------------
    // Internship or project experience
    // ------------------------------------------

    if (
        /internship/i.test(cleaned) ||
        /technical intern/i.test(cleaned) ||
        /project experience/i.test(cleaned)
    ) {

        if (
            /internship|technical intern/i.test(
                cleaned
            )
        ) {

            requirements.push(
                createAtomicRequirement(
                    "technical internship",
                    priority,
                    "internship"
                )
            );

        }


        if (
            /project/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "project experience",
                    priority,
                    "projects"
                )
            );

        }


        if (requirements.length) {
            return requirements;
        }
    }


    // ------------------------------------------
    // SDLC
    // ------------------------------------------

    if (
        /\bsdlc\b/i.test(cleaned) ||
        /software development lifecycle/i.test(cleaned) ||
        /software development life cycle/i.test(cleaned)
    ) {

        return [

            createAtomicRequirement(
                "software development lifecycle",
                priority,
                "sdlc"
            )

        ];
    }


    // ------------------------------------------
    // Cloud / AWS
    // ------------------------------------------

    if (
        /\bAWS\b/i.test(cleaned) ||
        /cloud platform/i.test(cleaned) ||
        /cloud platforms/i.test(cleaned)
    ) {

        if (
            /\bAWS\b/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "AWS",
                    priority,
                    "cloud"
                )
            );

        }
        else {

            requirements.push(
                createAtomicRequirement(
                    "cloud platforms",
                    priority,
                    "cloud"
                )
            );

        }

        return requirements;
    }


    // ------------------------------------------
    // Version control
    // ------------------------------------------

    if (
        /version control/i.test(cleaned)
    ) {

        return [

            createAtomicRequirement(
                "version control",
                priority,
                "version-control"
            )

        ];
    }


    // ------------------------------------------
    // Debugging
    // ------------------------------------------

    if (
        /debugging/i.test(cleaned) ||
        /troubleshooting/i.test(cleaned)
    ) {

        if (
            /debugging/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "debugging",
                    priority,
                    "debugging"
                )
            );

        }


        if (
            /troubleshooting/i.test(cleaned)
        ) {

            requirements.push(
                createAtomicRequirement(
                    "troubleshooting",
                    priority,
                    "troubleshooting"
                )
            );

        }


        return requirements;
    }


    // ------------------------------------------
    // General fallback
    // ------------------------------------------

    return [

        createAtomicRequirement(
            cleaned,
            priority,
            "general"
        )

    ];
}


// ======================================================
// REMOVE ATOMIC DUPLICATES
// ======================================================

function removeAtomicDuplicates(
    requirements
) {

    const unique = [];
    const seen = new Set();

    requirements.forEach(
        function (item) {

            const key =
                normalizeText(
                    item.text
                ) +
                "|" +
                item.priority;


            if (
                !seen.has(key)
            ) {

                seen.add(key);

                unique.push(
                    item
                );

            }

        }
    );

    return unique;
}


// ======================================================
// EXTRACT JOB REQUIREMENTS
// ======================================================

function extractJobRequirements(
    jobText
) {

    const sections =
        parseJobSections(
            jobText
        );

    const requirements = [];


    // Required

    sections.required.forEach(
        function (item) {

            if (
                !item.bullet
            ) {
                return;
            }

            if (
                !isUsefulRequirement(
                    item.text
                )
            ) {
                return;
            }


            const atomic =
                getAtomicRequirements(
                    item.text,
                    "required"
                );


            atomic.forEach(
                function (requirement) {

                    requirements.push(
                        requirement
                    );

                }
            );

        }
    );


    // Preferred

    sections.preferred.forEach(
        function (item) {

            if (
                !item.bullet
            ) {
                return;
            }

            if (
                !isUsefulRequirement(
                    item.text
                )
            ) {
                return;
            }


            const atomic =
                getAtomicRequirements(
                    item.text,
                    "preferred"
                );


            atomic.forEach(
                function (requirement) {

                    requirements.push(
                        requirement
                    );

                }
            );

        }
    );


    return removeAtomicDuplicates(
        requirements
    );
}

// ======================================================
// WORD MATCHING
// ======================================================

function getWords(text) {
    return normalizeText(text)
        .split(" ")
        .filter(function (word) {
            return word.length >= 2;
        });
}

function normalizeWord(word) {

    let value =
        String(word || "")
            .toLowerCase();

    value =
        value
            .replace(/ies$/, "y")
            .replace(/ing$/, "")
            .replace(/ed$/, "")
            .replace(/es$/, "")
            .replace(/s$/, "");

    return value;
}

// ======================================================
// SKILL ALIASES
// ======================================================
//
// These do not create experience.
// They only account for different ways of
// describing the same skill.

function getSkillAliases(skill) {

    const value =
        normalizeText(skill);


    const aliases = {

        "data structures": [
            "data structures",
            "data structure",
            "data structures and algorithms",
            "data structure implementation",
            "data structure implementation"
        ],

        "algorithm development": [
            "algorithm development",
            "algorithms",
            "algorithm",
            "data structures and algorithms"
        ],

        "object oriented programming": [
            "object oriented programming",
            "object-oriented programming",
            "object oriented design",
            "object-oriented design",
            "object oriented design principles",
            "oop"
        ],

        "technical internship": [
            "technical internship",
            "software engineering internship",
            "software engineer internship",
            "software development internship",
            "engineering internship",
            "technology internship",
            "technical intern",
            "software engineer intern",
            "software engineering intern",
            "software development intern",
            "engineering intern",
            "internship",
            "intern"
        ],

        "project experience": [
            "project experience",
            "projects",
            "project",
            "technical project",
            "technical projects",
            "software project",
            "software projects"
        ],

        "sql": [
            "sql",
            "mysql",
            "postgresql",
            "postgres",
            "oracle",
            "sql database",
            "relational database"
        ],

        "nosql": [
            "nosql",
            "mongo",
            "mongodb",
            "dynamodb",
            "non relational database",
            "non-relational database"
        ],

        "aws": [
            "aws",
            "amazon web services",
            "amazon aws"
        ],

        "cloud platforms": [
            "cloud platform",
            "cloud platforms",
            "cloud computing",
            "aws",
            "amazon web services",
            "azure",
            "google cloud",
            "gcp"
        ],

        "version control": [
            "version control",
            "git",
            "github",
            "gitlab"
        ],

        "debugging": [
            "debugging",
            "debug",
            "debugged",
            "troubleshooting"
        ],

        "troubleshooting": [
            "troubleshooting",
            "troubleshoot",
            "debugging",
            "technical troubleshooting"
        ],

        "software development lifecycle": [
            "software development lifecycle",
            "software development life cycle",
            "sdlc"
        ],

        "problem solving": [
            "problem solving",
            "problem-solving",
            "troubleshooting",
            "debugging"
        ],

        "analytical skills": [
            "analytical skills",
            "analytical",
            "analysis",
            "problem solving",
            "problem-solving"
        ],

        "communication skills": [
            "communication skills",
            "written communication",
            "verbal communication",
            "technical communication",
            "communication"
        ]

    };


    return aliases[value] || [skill];
}

// ======================================================
// EXACT MATCH
// ======================================================

function exactPhraseMatch(
    phrase,
    text
) {

    const a =
        normalizeText(phrase);

    const b =
        normalizeText(text);

    if (!a) {
        return false;
    }

    return b.includes(a);
}

// ======================================================
// WORD SIMILARITY
// ======================================================

function calculateWordSimilarity(
    requirementText,
    resumeText
) {

    const requirementWords =
        getWords(
            requirementText
        ).map(
            normalizeWord
        );


    const resumeWords =
        new Set(
            getWords(
                resumeText
            ).map(
                normalizeWord
            )
        );


    if (
        requirementWords.length === 0
    ) {

        return 0;
    }


    let matches = 0;


    requirementWords.forEach(
        function (word) {

            if (
                resumeWords.has(
                    word
                )
            ) {

                matches++;

            }

        }
    );


    return (
        matches /
        requirementWords.length
    );
}

// ======================================================
// SEARCH RESUME
// ======================================================

function searchResume(
    phrase,
    resume
) {

    const results = [];


    const sources = [

        {
            name: "Skills",
            lines: resume.skills
        },

        {
            name: "Experience",
            lines: resume.experience
        },

        {
            name: "Projects",
            lines: resume.projects
        },

        {
            name: "Coursework",
            lines: resume.coursework
        },

        {
            name: "Certifications",
            lines: resume.certifications
        },

        {
            name: "Education",
            lines: resume.education.rawLines
        },

        {
            name: "Summary",
            lines: resume.summary
        },

        {
            name: "Resume",
            lines: resume.lines
        }

    ];


    const aliases =
        getSkillAliases(
            phrase
        );


    sources.forEach(
        function (source) {

            source.lines.forEach(
                function (line) {

                    const cleaned =
                        removeBullet(
                            line
                        );


                    if (!cleaned) {
                        return;
                    }


                    let exact = false;

                    let similarity = 0;


                    aliases.forEach(
                        function (alias) {

                            if (
                                exactPhraseMatch(
                                    alias,
                                    cleaned
                                )
                            ) {

                                exact = true;

                            }


                            const currentSimilarity =
                                calculateWordSimilarity(
                                    alias,
                                    cleaned
                                );


                            if (
                                currentSimilarity >
                                similarity
                            ) {

                                similarity =
                                    currentSimilarity;

                            }

                        }
                    );


                    if (
                        exact ||
                        similarity >= 0.50
                    ) {

                        results.push({

                            text:
                                cleaned,

                            section:
                                source.name,

                            similarity:
                                similarity,

                            exact:
                                exact

                        });

                    }

                }
            );

        }
    );


    const unique = [];
    const seen = new Set();


    results
        .sort(function (a, b) {

            if (
                a.exact &&
                !b.exact
            ) {
                return -1;
            }

            if (
                !a.exact &&
                b.exact
            ) {
                return 1;
            }

            return (
                b.similarity -
                a.similarity
            );

        })
        .forEach(function (item) {

            const key =
                normalizeText(
                    item.text
                );


            if (
                !seen.has(key)
            ) {

                seen.add(key);

                unique.push(
                    item
                );

            }

        });


    return unique.slice(
        0,
        8
    );
}

// ======================================================
// CHECK SECTION FOR EXPERIENCE
// ======================================================

function hasExperienceEvidence(
    resume,
    type
) {

    if (
        type === "internship"
    ) {

        const internshipText =
            resume.sections.experience
                .join(" ");


        const internshipPatterns = [

            /\bintern\b/i,

            /\binternship\b/i,

            /\bsoftware engineer intern\b/i,

            /\bsoftware engineering intern\b/i,

            /\bsoftware development intern\b/i,

            /\bengineering intern\b/i,

            /\btechnical intern\b/i

        ];


        return internshipPatterns.some(
            function (pattern) {

                return pattern.test(
                    internshipText
                );

            }
        );
    }


    if (
        type === "projects"
    ) {

        return (
            resume.projects.length >
            0
        );

    }


    return false;
}

// ======================================================
// SPECIAL EXPERIENCE COMPARISON
// ======================================================

function compareSpecialRequirement(
    requirement,
    resume
) {

    if (
        requirement.category ===
        "internship"
    ) {

        if (
            hasExperienceEvidence(
                resume,
                "internship"
            )
        ) {

            const evidence =
                searchResume(
                    "internship",
                    resume
                );


            return {

                status:
                    "direct",

                evidence:
                    evidence,

                explanation:
                    "The resume contains internship experience."

            };

        }


        return null;
    }


    if (
        requirement.category ===
        "projects"
    ) {

        if (
            hasExperienceEvidence(
                resume,
                "projects"
            )
        ) {

            const evidence =
                resume.projects
                    .slice(0, 8)
                    .map(function (line) {

                        return {

                            text:
                                line,

                            section:
                                "Projects",

                            exact:
                                true,

                            similarity:
                                1

                        };

                    });


            return {

                status:
                    "direct",

                evidence:
                    evidence,

                explanation:
                    "The resume contains a projects section with project experience."

            };

        }


        return null;
    }


    return null;
}

// ======================================================
// UNABLE TO VERIFY
// ======================================================

function cannotVerify(requirement) {

    const value =
        normalizeText(
            requirement
        );


    const patterns = [

        /\bmust be \d+ years? of age/,

        /\b\d+ years? of age/,

        /\bage requirement/,

        /\bauthorized to work/,

        /\bwork authorization/,

        /\bvisa sponsorship/,

        /\bsponsorship required/,

        /\bsecurity clearance/,

        /\bbackground check/,

        /\brelocation required/,

        /\btime zone/,

        /\btimezone/,

        /\btravel required/

    ];


    return patterns.some(
        function (pattern) {

            return pattern.test(
                value
            );

        }
    );
}

// ======================================================
// EDUCATION COMPARISON
// ======================================================

function compareEducationRequirement(
    requirement,
    resume
) {

    const requirementText =
        normalizeText(
            requirement.text
        );


    const education =
        resume.education;


    const educationText = [

        education.degree,

        education.major,

        education.school,

        education.graduationDate,

        education.text

    ]
        .filter(function (item) {
            return item;
        })
        .join(" ");


    if (!educationText) {

        return {

            status:
                "missing",

            evidence:
                [],

            explanation:
                "No education information was found in the resume."

        };

    }


    const evidence =
        education.rawLines.map(
            function (line) {

                return {

                    text:
                        line,

                    section:
                        "Education",

                    exact:
                        true,

                    similarity:
                        1

                };

            }
        );


    if (
        /\bbachelor/.test(
            requirementText
        ) &&
        /\bbachelor/.test(
            normalizeText(
                education.degree
            )
        )
    ) {

        return {

            status:
                "direct",

            evidence:
                evidence,

            explanation:
                "The resume lists a bachelor's degree."

        };

    }


    if (
        /\bmaster/.test(
            requirementText
        ) &&
        /\bmaster/.test(
            normalizeText(
                education.degree
            )
        )
    ) {

        return {

            status:
                "direct",

            evidence:
                evidence,

            explanation:
                "The resume lists a master's degree."

        };

    }


    if (
        /\bassociate/.test(
            requirementText
        ) &&
        /\bassociate/.test(
            normalizeText(
                education.degree
            )
        )
    ) {

        return {

            status:
                "direct",

            evidence:
                evidence,

            explanation:
                "The resume lists an associate degree."

        };

    }


    const major =
        normalizeText(
            education.major
        );


    const stemFields = [

        "software engineering",

        "computer science",

        "computer engineering",

        "information technology",

        "information systems",

        "data science",

        "cybersecurity",

        "computer information systems",

        "mathematics",

        "statistics",

        "engineering"

    ];


    if (
        /\bstem\b/.test(
            requirementText
        )
    ) {

        const hasStemMajor =
            stemFields.some(
                function (field) {

                    return major.includes(
                        field
                    );

                }
            );


        if (
            hasStemMajor
        ) {

            return {

                status:
                    "direct",

                evidence:
                    evidence,

                explanation:
                    "The resume lists a technical or STEM-related degree."

            };

        }

    }


    if (
        education.major
    ) {

        const majorWords =
            calculateWordSimilarity(
                requirement.text,
                education.major
            );


        if (
            majorWords >= 0.40
        ) {

            return {

                status:
                    "direct",

                evidence:
                    evidence,

                explanation:
                    "The resume lists education related to the requested degree or major."

            };

        }

    }


    return null;
}

// ======================================================
// COURSEWORK SEARCH
// ======================================================

function searchCoursework(
    requirement,
    resume
) {

    const evidence = [];

    resume.coursework.forEach(
        function (course) {

            const aliases =
                getSkillAliases(
                    requirement
                );


            aliases.forEach(
                function (alias) {

                    if (
                        exactPhraseMatch(
                            alias,
                            course
                        )
                    ) {

                        evidence.push({

                            text:
                                course,

                            section:
                                "Coursework",

                            exact:
                                true,

                            similarity:
                                1

                        });

                    }

                }
            );

        }
    );


    return removeEvidenceDuplicates(
        evidence
    );
}

// ======================================================
// REMOVE EVIDENCE DUPLICATES
// ======================================================

function removeEvidenceDuplicates(
    evidence
) {

    const unique = [];
    const seen = new Set();


    evidence.forEach(
        function (item) {

            const key =
                normalizeText(
                    item.text
                );


            if (
                !seen.has(key)
            ) {

                seen.add(key);

                unique.push(
                    item
                );

            }

        }
    );


    return unique;
}

// ======================================================
// COMPARE REQUIREMENT
// ======================================================

function compareRequirement(
    requirement,
    resume
) {

    // Requirements the resume cannot prove

    if (
        cannotVerify(
            requirement.text
        )
    ) {

        return {

            status:
                "unable",

            evidence:
                [],

            explanation:
                "This requirement cannot be reliably confirmed from resume text alone."

        };

    }


    // Education

    if (

        /\bdegree\b/i.test(
            requirement.text
        ) ||

        /\bbachelor/i.test(
            requirement.text
        ) ||

        /\bmaster/i.test(
            requirement.text
        ) ||

        /\bassociate/i.test(
            requirement.text
        ) ||

        /\bstem\b/i.test(
            requirement.text
        ) ||

        /\bmajor\b/i.test(
            requirement.text
        )

    ) {

        const educationResult =
            compareEducationRequirement(
                requirement,
                resume
            );


        if (
            educationResult
        ) {

            return educationResult;

        }

    }


    // Internship / project requirements

    const specialResult =
        compareSpecialRequirement(
            requirement,
            resume
        );


    if (
        specialResult
    ) {

        return specialResult;

    }


    // Search resume

    let evidence =
        searchResume(
            requirement.text,
            resume
        );


    // Search coursework too

    const courseworkEvidence =
        searchCoursework(
            requirement.text,
            resume
        );


    evidence =
        removeEvidenceDuplicates(
            evidence.concat(
                courseworkEvidence
            )
        );


    if (
        !evidence.length
    ) {

        return {

            status:
                "missing",

            evidence:
                [],

            explanation:
                "No supporting evidence was found in the resume."

        };

    }


    const strongest =
        evidence[0];


    if (
        strongest.exact
    ) {

        return {

            status:
                "direct",

            evidence:
                evidence,

            explanation:
                "The resume contains direct evidence supporting this requirement."

        };

    }


    if (
        strongest.similarity >= 0.70
    ) {

        return {

            status:
                "strong_related",

            evidence:
                evidence,

            explanation:
                "The resume contains strong related evidence, although the wording is different."

        };

    }


    if (
        strongest.similarity >= 0.50
    ) {

        return {

            status:
                "related",

            evidence:
                evidence,

            explanation:
                "The resume contains related evidence, but the requirement is not stated in exactly the same way."

        };

    }


    return {

        status:
            "missing",

        evidence:
            [],

        explanation:
            "The resume does not contain enough evidence to establish this requirement."

    };
}

// ======================================================
// RUN ANALYSIS
// ======================================================

function analyzeJob(
    jobText,
    resume
) {

    const requirements =
        extractJobRequirements(
            jobText
        );


    return requirements.map(
        function (requirement) {

            return {

                requirement:
                    requirement,

                match:
                    compareRequirement(
                        requirement,
                        resume
                    )

            };

        }
    );
}

// ======================================================
// SCORE
// ======================================================

function calculateScore(
    analysis
) {

    let total = 0;
    let earned = 0;


    analysis.forEach(
        function (item) {

            const status =
                item.match.status;


            if (
                status === "unable"
            ) {

                return;

            }


            let weight = 1;


            if (
                item.requirement.priority ===
                "required"
            ) {

                weight = 5;

            }
            else if (
                item.requirement.priority ===
                "preferred"
            ) {

                weight = 2;

            }


            total += weight;


            if (
                status === "direct"
            ) {

                earned += weight;

            }
            else if (
                status === "strong_related"
            ) {

                earned +=
                    weight * 0.80;

            }
            else if (
                status === "related"
            ) {

                earned +=
                    weight * 0.55;

            }

        }
    );


    if (
        total === 0
    ) {

        return null;

    }


    return Math.round(
        (
            earned /
            total
        ) * 100
    );
}

// ======================================================
// SCORE MESSAGE
// ======================================================

function showScoreMessage(score) {

    if (!matchMessage) {
        return;
    }


    if (
        score === null
    ) {

        matchMessage.innerHTML = `
            <strong>
                Not enough information.
            </strong>

            <p>
                CareerMatch could not identify
                enough qualifications from this
                job posting to calculate a score.
            </p>
        `;

        return;
    }


    if (
        score >= 85
    ) {

        matchMessage.innerHTML = `
            <strong>
                Strong match.
            </strong>

            <p>
                Your resume demonstrates most
                of the important requirements
                identified from this posting.
            </p>
        `;

    }
    else if (
        score >= 70
    ) {

        matchMessage.innerHTML = `
            <strong>
                Good match.
            </strong>

            <p>
                Your resume demonstrates many
                of the requirements, with some
                areas that could be clearer.
            </p>
        `;

    }
    else if (
        score >= 50
    ) {

        matchMessage.innerHTML = `
            <strong>
                Moderate match.
            </strong>

            <p>
                Your resume contains relevant
                experience, but several areas
                could use stronger evidence.
            </p>
        `;

    }
    else {

        matchMessage.innerHTML = `
            <strong>
                Significant gaps.
            </strong>

            <p>
                Your resume does not currently
                demonstrate several important
                requirements from this posting.
            </p>
        `;
    }
}

// ======================================================
// REQUIREMENT NAME
// ======================================================

function requirementName(requirement) {
    return requirement.text;
}

// ======================================================
// QUICK VIEW
// ======================================================

function showQuickView(analysis) {

    const direct = [];
    const missing = [];


    analysis.forEach(
        function (item) {

            const name =
                requirementName(
                    item.requirement
                );


            if (
                item.match.status ===
                "direct"
            ) {

                direct.push(
                    name
                );

            }


            if (
                item.match.status ===
                "missing"
            ) {

                missing.push(
                    name
                );

            }

        }
    );


    showList(
        matchingSkills,
        direct,
        "No direct matches found."
    );


    showList(
        missingSkills,
        missing,
        "No major skill gaps found."
    );
}

// ======================================================
// SHOW LIST
// ======================================================

function showList(
    element,
    items,
    emptyMessage
) {

    if (!element) {
        return;
    }


    element.innerHTML =
        "";


    if (
        !items.length
    ) {

        const li =
            document.createElement(
                "li"
            );


        li.textContent =
            emptyMessage;


        element.appendChild(
            li
        );


        return;
    }


    removeDuplicates(
        items
    ).forEach(
        function (item) {

            const li =
                document.createElement(
                    "li"
                );


            li.textContent =
                item;


            element.appendChild(
                li
            );

        }
    );
}

// ======================================================
// REQUIRED / PREFERRED
// ======================================================

function showRequirementLists(
    analysis
) {

    const required = [];
    const preferred = [];


    analysis.forEach(
        function (item) {

            if (
                item.requirement.priority ===
                "required"
            ) {

                required.push(
                    item
                );

            }


            if (
                item.requirement.priority ===
                "preferred"
            ) {

                preferred.push(
                    item
                );

            }

        }
    );


    showRequirementList(
        requiredSkills,
        required
    );


    showRequirementList(
        preferredSkills,
        preferred
    );
}

// ======================================================
// REQUIREMENT LIST
// ======================================================

function showRequirementList(
    element,
    items
) {

    if (!element) {
        return;
    }


    element.innerHTML =
        "";


    if (
        !items.length
    ) {

        element.innerHTML =
            "<li>No requirements identified.</li>";

        return;
    }


    items.forEach(
        function (item) {

            let symbol =
                "○";


            if (
                item.match.status ===
                "direct"
            ) {

                symbol =
                    "✓";

            }
            else if (

                item.match.status ===
                "related" ||

                item.match.status ===
                "strong_related"

            ) {

                symbol =
                    "~";

            }
            else if (
                item.match.status ===
                "unable"
            ) {

                symbol =
                    "?";

            }


            const li =
                document.createElement(
                    "li"
                );


            li.innerHTML = `
                <span class="requirement-symbol">
                    ${symbol}
                </span>

                ${escapeHTML(
                requirementName(
                    item.requirement
                )
            )}
            `;


            element.appendChild(
                li
            );

        }
    );
}

// ======================================================
// MATCH DETAILS
// ======================================================

function showDetails(
    analysis
) {

    const container =
        document.getElementById(
            "v3-breakdown"
        );


    if (!container) {
        return;
    }


    container.innerHTML = `
        <div class="section-heading small-heading">

            <p class="card-label">
                MATCH DETAILS
            </p>

            <h2>
                Why things matched.
            </h2>

            <p>
                Each requirement is compared
                with information found in your resume.
            </p>

        </div>

        <div class="requirement-results-container"></div>
    `;


    const resultContainer =
        container.querySelector(
            ".requirement-results-container"
        );


    const groups = [

        {
            title:
                "Direct Matches",

            description:
                "The resume clearly demonstrates these requirements.",

            statuses:
                ["direct"]

        },

        {
            title:
                "Strong Related",

            description:
                "The resume contains strong related evidence.",

            statuses:
                ["strong_related"]

        },

        {
            title:
                "Related / Partial",

            description:
                "The resume contains relevant evidence but does not fully establish the requirement.",

            statuses:
                ["related"]

        },

        {
            title:
                "Unable to Verify",

            description:
                "This information cannot reliably be confirmed from resume text.",

            statuses:
                ["unable"]

        },

        {
            title:
                "Not Demonstrated",

            description:
                "No supporting evidence was found in the resume.",

            statuses:
                ["missing"]

        }

    ];


    groups.forEach(
        function (group) {

            const items =
                analysis.filter(
                    function (item) {

                        return group.statuses.includes(
                            item.match.status
                        );

                    }
                );


            if (
                !items.length
            ) {

                return;

            }


            const groupElement =
                document.createElement(
                    "section"
                );


            groupElement.className =
                "requirement-group";


            groupElement.innerHTML = `
                <div class="requirement-group-heading">

                    <h3>
                        ${escapeHTML(
                group.title
            )}
                    </h3>

                    <p>
                        ${escapeHTML(
                group.description
            )}
                    </p>

                </div>

                <div class="requirement-items"></div>
            `;


            const itemContainer =
                groupElement.querySelector(
                    ".requirement-items"
                );


            items.forEach(
                function (item) {

                    const card =
                        document.createElement(
                            "article"
                        );


                    card.className =
                        "requirement-result";


                    let symbol =
                        "○";


                    let label =
                        "NOT DEMONSTRATED";


                    if (
                        item.match.status ===
                        "direct"
                    ) {

                        symbol =
                            "✓";

                        label =
                            "DIRECT MATCH";

                    }
                    else if (
                        item.match.status ===
                        "strong_related"
                    ) {

                        symbol =
                            "~";

                        label =
                            "STRONG RELATED";

                    }
                    else if (
                        item.match.status ===
                        "related"
                    ) {

                        symbol =
                            "~";

                        label =
                            "RELATED";

                    }
                    else if (
                        item.match.status ===
                        "unable"
                    ) {

                        symbol =
                            "?";

                        label =
                            "UNABLE TO VERIFY";

                    }


                    let evidenceHTML =
                        "";


                    if (

                        item.match.evidence &&

                        item.match.evidence.length

                    ) {

                        evidenceHTML = `
                            <div class="resume-evidence">

                                <span>
                                    RESUME EVIDENCE
                                </span>

                                ${item.match.evidence
                                .slice(0, 6)
                                .map(
                                    function (evidence) {

                                        return `
                                                <p>

                                                    <strong>
                                                        ${escapeHTML(
                                            evidence.section
                                        )}
                                                    </strong>

                                                    "${escapeHTML(
                                            evidence.text
                                        )}"

                                                </p>
                                            `;

                                    }
                                )
                                .join("")}

                            </div>
                        `;

                    }


                    card.innerHTML = `
                        <div class="requirement-status">

                            <span class="requirement-symbol">
                                ${symbol}
                            </span>

                            <div>

                                <strong>
                                    ${escapeHTML(
                        requirementName(
                            item.requirement
                        )
                    )}
                                </strong>

                                <span class="requirement-label">
                                    ${label}
                                </span>

                            </div>

                        </div>


                        <p class="requirement-source">

                            <strong>
                                Job posting:
                            </strong>

                            "${escapeHTML(
                        item.requirement.text
                    )}"

                        </p>


                        <p class="requirement-explanation">

                            ${escapeHTML(
                        item.match.explanation
                    )}

                        </p>


                        ${evidenceHTML}
                    `;


                    itemContainer.appendChild(
                        card
                    );

                }
            );


            resultContainer.appendChild(
                groupElement
            );

        }
    );
}

// ======================================================
// RESUME SCREENING
// ======================================================

function checkResume() {

    const text =
        cleanText(
            resumeText
        );


    const hasEmail =
        !!resumeData.email;


    const hasPhone =
        !!resumeData.phone;


    const hasEducation =
        !!resumeData.education.text;


    const hasProjects =
        resumeData.projects.length >
        0;


    const hasExperience =
        resumeData.experience.length >
        0;


    const hasNumbers =
        /\b\d+%/.test(text) ||
        /\b\d+\+/.test(text) ||
        /\$\d+/.test(text) ||
        /\b\d+\s+(users|clients|customers|projects|tickets)\b/i.test(
            text
        );


    const hasLinks =
        !!resumeData.linkedin ||
        !!resumeData.github;


    let score = 100;


    if (
        !hasEmail &&
        !hasPhone
    ) {

        score -= 20;

    }


    if (
        text.length < 500
    ) {

        score -= 15;

    }


    if (
        !hasEducation
    ) {

        score -= 10;

    }


    if (
        !hasExperience
    ) {

        score -= 10;

    }


    if (
        !hasNumbers
    ) {

        score -= 10;

    }


    if (
        !hasProjects
    ) {

        score -= 5;

    }


    if (
        !hasLinks
    ) {

        score -= 5;

    }


    return {

        score:
            Math.max(
                0,
                score
            ),

        email:
            hasEmail,

        phone:
            hasPhone,

        education:
            hasEducation,

        experience:
            hasExperience,

        projects:
            hasProjects,

        numbers:
            hasNumbers,

        links:
            hasLinks,

        enoughText:
            text.length >= 500

    };
}

// ======================================================
// SHOW RESUME CHECK
// ======================================================

function showResumeCheck(
    screening
) {

    const container =
        document.getElementById(
            "screening-placeholder"
        );


    if (!container) {
        return;
    }


    const issues = [];


    if (
        !screening.numbers
    ) {

        issues.push(
            "Add measurable results where you can."
        );

    }


    if (
        !screening.education
    ) {

        issues.push(
            "Make sure your education section clearly lists your degree, major, school, and graduation date."
        );

    }


    if (
        !screening.projects
    ) {

        issues.push(
            "A projects section could make your technical experience easier to see."
        );

    }


    if (
        !screening.links
    ) {

        issues.push(
            "Consider adding a LinkedIn or GitHub link."
        );

    }


    let status =
        "LOW SCREENING RISK";


    if (
        screening.score < 70
    ) {

        status =
            "HIGHER SCREENING RISK";

    }
    else if (
        screening.score < 85
    ) {

        status =
            "SOME SCREENING RISKS";

    }


    container.innerHTML = `
        <div class="content-card screening-card">

            <div class="section-heading small-heading">

                <p class="card-label">
                    RESUME CHECK
                </p>

                <h2>
                    ${status}
                </h2>

                <p>
                    These checks look at basic resume
                    structure and readability.
                </p>

            </div>


            <div class="screening-score-row">

                <div>

                    <span>
                        Screening score
                    </span>

                    <strong>
                        ${screening.score}%
                    </strong>

                </div>


                <div>

                    <span>
                        Resume structure
                    </span>

                    <strong>
                        ${screening.enoughText
            ? "Good"
            : "Review"
        }
                    </strong>

                </div>


                <div>

                    <span>
                        Contact information
                    </span>

                    <strong>
                        ${screening.email ||
            screening.phone
            ? "Found"
            : "Review"
        }
                    </strong>

                </div>

            </div>


            ${issues.length
            ? `
                        <div class="screening-issues">

                            <h3>
                                Things worth reviewing
                            </h3>

                            <ul>

                                ${issues
                .map(
                    function (issue) {

                        return `
                                                <li>
                                                    ${escapeHTML(
                            issue
                        )}
                                                </li>
                                            `;

                    }
                )
                .join("")}

                            </ul>

                        </div>
                    `
            : ""
        }


            <p class="screening-disclaimer-inline">

                This is a basic resume check.
                It cannot predict exactly how a
                company's recruiting software will
                evaluate your application.

            </p>

        </div>
    `;
}

// ======================================================
// RECOMMENDATIONS
// ======================================================

function showRecommendations(
    analysis,
    screening
) {

    if (!recommendations) {
        return;
    }


    recommendations.innerHTML =
        "";


    const suggestions = [];


    const missingRequired =
        analysis.filter(
            function (item) {

                return (

                    item.requirement.priority ===
                    "required" &&

                    item.match.status ===
                    "missing"

                );

            }
        );


    if (
        missingRequired.length
    ) {

        const names =
            missingRequired
                .slice(0, 5)
                .map(
                    function (item) {

                        return requirementName(
                            item.requirement
                        );

                    }
                );


        suggestions.push(
            "Review these important requirements: " +
            names.join("; ") +
            ". Only add them if you genuinely have the experience."
        );

    }


    const related =
        analysis.filter(
            function (item) {

                return (

                    item.match.status ===
                    "related" ||

                    item.match.status ===
                    "strong_related"

                );

            }
        );


    if (
        related.length
    ) {

        suggestions.push(
            "Make your related experience more explicit by explaining what you did, what tools you used, and what result you achieved."
        );

    }


    if (
        !screening.numbers
    ) {

        suggestions.push(
            "Add measurable results where possible, such as users supported, projects completed, time saved, or other concrete results."
        );

    }


    if (
        !screening.projects
    ) {

        suggestions.push(
            "Consider adding projects that demonstrate technical experience related to the job."
        );

    }


    if (
        !screening.links
    ) {

        suggestions.push(
            "Consider including a relevant GitHub or LinkedIn link."
        );

    }


    if (
        !suggestions.length
    ) {

        suggestions.push(
            "Your resume provides evidence for the main requirements identified from this posting."
        );

    }


    suggestions.forEach(
        function (text) {

            const li =
                document.createElement(
                    "li"
                );


            li.textContent =
                text;


            recommendations.appendChild(
                li
            );

        }
    );
}

// ======================================================
// ANALYZE BUTTON
// ======================================================

if (analyzeButton) {

    analyzeButton.addEventListener(
        "click",
        function () {

            if (!resumeData) {

                alert(
                    "Please upload a .DOCX resume first."
                );

                return;
            }


            const jobText =
                jobDescription
                    ? jobDescription.value.trim()
                    : "";


            if (
                jobText.length < 100
            ) {

                alert(
                    "Please paste the complete job posting first."
                );

                return;
            }


            analyzeButton.disabled =
                true;


            analyzeButton.textContent =
                "Analyzing...";


            try {

                const analysis =
                    analyzeJob(
                        jobText,
                        resumeData
                    );


                currentAnalysis =
                    analysis;


                const score =
                    calculateScore(
                        analysis
                    );


                if (matchScore) {

                    matchScore.textContent =
                        score === null
                            ? "—"
                            : score + "%";

                }


                showScoreMessage(
                    score
                );


                showQuickView(
                    analysis
                );


                showRequirementLists(
                    analysis
                );


                showDetails(
                    analysis
                );


                const screening =
                    checkResume();


                showResumeCheck(
                    screening
                );


                showRecommendations(
                    analysis,
                    screening
                );


                if (results) {

                    results.classList.remove(
                        "hidden"
                    );


                    results.scrollIntoView({

                        behavior:
                            "smooth",

                        block:
                            "start"

                    });

                }


                console.log(
                    "=============================="
                );


                console.log(
                    "EXTRACTED JOB REQUIREMENTS"
                );


                console.log(
                    extractJobRequirements(
                        jobText
                    )
                );


                console.log(
                    "=============================="
                );


                console.log(
                    "PARSED RESUME"
                );


                console.log(
                    resumeData
                );


                console.log(
                    "=============================="
                );


                console.log(
                    "ANALYSIS"
                );


                console.log(
                    analysis
                );


                console.log(
                    "=============================="
                );


                console.log(
                    "MATCH SCORE:",
                    score
                );

            }
            catch (error) {

                console.error(
                    "Analysis error:",
                    error
                );


                alert(
                    "There was a problem analyzing the resume or job posting. Check the browser console for more information."
                );

            }
            finally {

                analyzeButton.disabled =
                    false;


                analyzeButton.textContent =
                    "Analyze Match";

            }

        }
    );

}

// ======================================================
// CHARACTER COUNT
// ======================================================

if (
    jobDescription &&
    characterCount
) {

    jobDescription.addEventListener(
        "input",
        function () {

            characterCount.textContent =
                this.value.length.toLocaleString();

        }
    );

}

// ======================================================
// APPLICATIONS
// ======================================================

function getApplications() {

    try {

        return JSON.parse(
            localStorage.getItem(
                APPLICATION_KEY
            )
        ) || [];

    }
    catch (error) {

        return [];

    }
}

function saveApplication(
    application
) {

    const applications =
        getApplications();


    applications.push(
        application
    );


    localStorage.setItem(
        APPLICATION_KEY,
        JSON.stringify(
            applications
        )
    );
}

// ======================================================
// DATES
// ======================================================

function getToday() {

    const date =
        new Date();


    const year =
        date.getFullYear();


    const month =
        String(
            date.getMonth() + 1
        ).padStart(
            2,
            "0"
        );


    const day =
        String(
            date.getDate()
        ).padStart(
            2,
            "0"
        );


    return (
        year +
        "-" +
        month +
        "-" +
        day
    );
}

function formatDate(
    value
) {

    const date =
        new Date(
            value +
            "T12:00:00"
        );


    return date.toLocaleDateString(
        "en-US",
        {
            month: "long",
            day: "numeric",
            year: "numeric"
        }
    );
}

// ======================================================
// APPLY BUTTONS
// ======================================================

const applyYes =
    document.getElementById(
        "apply-yes"
    );

const applyNo =
    document.getElementById(
        "apply-no"
    );


if (applyYes) {

    applyYes.addEventListener(
        "click",
        function () {

            if (
                applicationFormContainer
            ) {

                applicationFormContainer.classList.remove(
                    "hidden"
                );

            }

        }
    );

}


if (applyNo) {

    applyNo.addEventListener(
        "click",
        function () {

            if (
                applicationFormContainer
            ) {

                applicationFormContainer.classList.add(
                    "hidden"
                );

            }

        }
    );

}

// ======================================================
// APPLICATION FORM
// ======================================================

if (applicationForm) {

    applicationForm.addEventListener(
        "submit",
        function (event) {

            event.preventDefault();


            const email =
                document.getElementById(
                    "user-email"
                )?.value.trim();


            const company =
                document.getElementById(
                    "company-name"
                )?.value.trim();


            const position =
                document.getElementById(
                    "position-name"
                )?.value.trim();


            const dateApplied =
                document.getElementById(
                    "date-applied"
                )?.value;


            const followUp =
                document.querySelector(
                    'input[name="follow-up"]:checked'
                );


            if (
                !email ||
                !company ||
                !position ||
                !dateApplied ||
                !followUp
            ) {

                alert(
                    "Please fill out all of the application information."
                );

                return;
            }


            const days =
                Number(
                    followUp.value
                );


            const followUpDate =
                new Date(
                    dateApplied +
                    "T12:00:00"
                );


            followUpDate.setDate(
                followUpDate.getDate() +
                days
            );


            const followUpString =
                followUpDate
                    .toISOString()
                    .split("T")[0];


            saveApplication({

                id:
                    Date.now(),

                email:
                    email,

                company:
                    company,

                position:
                    position,

                dateApplied:
                    dateApplied,

                followUpDays:
                    days,

                followUpDate:
                    followUpString,

                matchScore:
                    currentAnalysis.length
                        ? calculateScore(
                            currentAnalysis
                        )
                        : null

            });


            if (confirmation) {

                confirmation.classList.remove(
                    "hidden"
                );


                confirmation.innerHTML = `
                    <strong>
                        Application saved.
                    </strong>

                    <p>

                        Follow up with
                        ${escapeHTML(
                    company
                )}
                        on
                        <strong>
                            ${formatDate(
                    followUpString
                )}
                        </strong>.

                    </p>
                `;

            }


            applicationForm.reset();


            const dateField =
                document.getElementById(
                    "date-applied"
                );


            if (dateField) {

                dateField.value =
                    getToday();

            }


            displayApplications();

        }
    );

}

// ======================================================
// DISPLAY APPLICATIONS
// ======================================================

function displayApplications() {

    if (!applicationList) {
        return;
    }


    const applications =
        getApplications();


    if (
        !applications.length
    ) {

        applicationList.innerHTML = `
            <div class="empty-state">

                <div class="empty-state-icon">
                    +
                </div>

                <h3>
                    No applications yet.
                </h3>

                <p>
                    Applications you save will show up here.
                </p>

            </div>
        `;

        return;
    }


    applicationList.innerHTML =
        "";


    applications.sort(
        function (a, b) {

            return (
                new Date(
                    b.dateApplied
                ) -
                new Date(
                    a.dateApplied
                )
            );

        }
    );


    applications.forEach(
        function (application) {

            const card =
                document.createElement(
                    "div"
                );


            card.className =
                "application-card";


            card.innerHTML = `
                <div class="application-main">

                    <div>

                        <p class="application-company">
                            ${escapeHTML(
                application.company
            )}
                        </p>

                        <h3>
                            ${escapeHTML(
                application.position
            )}
                        </h3>

                    </div>


                    <div class="application-score">

                        <span>
                            MATCH
                        </span>

                        <strong>
                            ${application.matchScore !== null
                    ? application.matchScore + "%"
                    : "N/A"
                }
                        </strong>

                    </div>

                </div>


                <div class="application-details">

                    <div>

                        <span>
                            Applied
                        </span>

                        <strong>
                            ${formatDate(
                    application.dateApplied
                )}
                        </strong>

                    </div>


                    <div>

                        <span>
                            Follow up
                        </span>

                        <strong>
                            ${formatDate(
                    application.followUpDate
                )}
                        </strong>

                    </div>


                    <div>

                        <span>
                            Email
                        </span>

                        <strong>
                            ${escapeHTML(
                    application.email
                )}
                        </strong>

                    </div>

                </div>


                <button
                    type="button"
                    class="delete-application"
                    data-id="${application.id}"
                >
                    Remove
                </button>
            `;


            applicationList.appendChild(
                card
            );

        }
    );


    document
        .querySelectorAll(
            ".delete-application"
        )
        .forEach(
            function (button) {

                button.addEventListener(
                    "click",
                    function () {

                        removeApplication(
                            Number(
                                this.dataset.id
                            )
                        );

                    }
                );

            }
        );
}

// ======================================================
// REMOVE APPLICATION
// ======================================================

function removeApplication(id) {

    const applications =
        getApplications();


    const updated =
        applications.filter(
            function (application) {

                return (
                    application.id !==
                    id
                );

            }
        );


    localStorage.setItem(
        APPLICATION_KEY,
        JSON.stringify(
            updated
        )
    );


    displayApplications();
}

// ======================================================
// START
// ======================================================

const dateAppliedInput =
    document.getElementById(
        "date-applied"
    );


if (
    dateAppliedInput &&
    !dateAppliedInput.value
) {

    dateAppliedInput.value =
        getToday();

}


loadSavedResume();

displayApplications();