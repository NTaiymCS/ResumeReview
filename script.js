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
    clearAnalysis();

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

                clearAnalysis();
                saveResume();

                showSavedResume();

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
// Parse the posting first so resume content cannot change the denominator.
const terms = [
    "C++", "C#", "Java", "Python", "JavaScript|JS", "TypeScript|TS", "Rust", "Go|Golang",
    "C", "Ruby", "PHP", "Kotlin", "Swift", "Scala", "R", "HTML|HTML5", "CSS|CSS3",
    "SQL|structured query language|T-SQL", "PostgreSQL|Postgres", "MySQL", "NoSQL", "MongoDB",
    "React|React.js|ReactJS", "Angular", "Vue|Vue.js", "Node.js|NodeJS", "Spring Boot", ".NET",
    "Git", "GitHub", "Docker", "Kubernetes|K8s", "Linux", "AWS|Amazon Web Services",
    "Azure", "GCP|Google Cloud Platform", "CI/CD|continuous integration and continuous delivery",
    "APIs|API|REST APIs|REST API|RESTful APIs", "REST|RESTful", "GraphQL",
    "OOP|object oriented programming|object oriented design", "Data structures|data structure",
    "Algorithms|algorithm|algorithm development", "SDLC|software development life cycle|software development lifecycle",
    "Version control|source control", "Cloud computing|cloud services|cloud platforms",
    "Databases|database|database management", "Unit testing|unit tests", "Agile", "Scrum",
    "Machine learning|ML", "Artificial intelligence|AI", "LLMs|LLM|large language models",
    "Excel|Microsoft Excel", "Tableau", "Power BI|PowerBI", "Pandas", "Spark", "Snowflake",
    "Data analysis|data analytics", "Financial modeling", "Financial reporting", "Accounting",
    "Salesforce", "CRM|customer relationship management", "Jira", "ServiceNow", "Dentrix",
    "Customer service|customer support", "Project management", "Onboarding", "Training",
    "Troubleshooting|troubleshoot|troubleshot", "Problem solving", "Communication|communication skills",
    "Leadership", "Collaboration|collaborate|collaborated", "Internship|internships|intern",
    "Project experience|technical projects|projects", "Software development|software engineering"
].map(group => group.split("|"));

const relatedTerms = {
    SQL: ["PostgreSQL", "Postgres", "MySQL", "SQLite"],
    Databases: ["SQL", "MySQL", "Postgres", "PostgreSQL", "MongoDB", "SQLite"],
    "Version control": ["Git", "GitHub", "GitLab"],
    "Cloud computing": ["AWS", "Azure", "GCP"],
    "Problem solving": ["debugged", "troubleshot", "resolved"],
    Communication: ["presented", "trained", "documented"],
    Leadership: ["managed", "led", "supervised"],
    Training: ["trained", "taught", "coached"],
    "Project experience": ["built", "implemented", "developed"]
};

function phrase(value) {
    const body = value.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/[ -]+/g, "[\\s-]+");
    // Keep Java distinct from JavaScript, C from C++ and SQL from NoSQL.
    return new RegExp("(?<![\\w+#])" + body + "(?![\\w+#])", /^(C|R|Go)$/.test(value) ? "g" : "gi");
}

function findTerms(line) {
    const hits = [];
    for (const aliases of terms) {
        for (const name of aliases) {
            for (const m of line.matchAll(phrase(name))) {
                hits.push({start:m.index, end:m.index + m[0].length, aliases});
            }
        }
    }
    hits.sort((a,b) => a.start - b.start || b.end - a.end);
    const selected = [];
    for (const hit of hits) {
        if (hit.start >= (selected.at(-1)?.end ?? 0)) selected.push(hit);
    }
    return selected;
}

const degree = /\b(bachelor(?:'s|s)?|b\.?\s?sc|b\.?s|b\.?a|master(?:'s|s)?|m\.?s|ph\.?d)\b/i;
const duration = /\b(\d+)(?:\+|\s*-\s*\d+)?\s*(?:years?|yrs?)\b/i;
const manual = /work authori[sz]|sponsorship|authorized to work|clearance|relocat|willing to|eligible to work|travel|background check|visa\b|on[- ]site|reside in|ability to work/i;
const headings = [
    ["preferred", /^(?:preferred(?: skills| qualifications| requirements| experience)?|nice to haves?|bonus(?: points)?|desired skills|what sets you apart|a plus)\b/i],
    ["required", /^(?:(?:minimum|basic|required|essential|key|technical|job|core|your) )?(?:qualifications|skills|requirements|experience required|competencies|must haves?|what you bring|what you'll need|what we're looking for|required)\b/i],
    ["duties", /^(?:responsibilities|key responsibilities|what you'll do|your responsibilities|duties|the role)\b/i],
    ["skip", /^(?:about (?:us|the company|the role)|benefits|compensation|salary|perks|what we offer|equal opportunity|how to apply|our benefits|why join us)\b/i]
];

function extractJobRequirements(text) {
    let section = "";
    const unique = new Map();
    function add(item) {
        const key = item.options.map(a => a[0].toLowerCase()).sort().join("|") + "/" + (item.years || "");
        const previous = unique.get(key);
        if (!previous || (previous.priority === "preferred" && item.priority === "required")) unique.set(key,item);
    }
    const lines = cleanText(text)
        .replace(/\s+(?=(?:preferred qualifications|required skills|preferred skills|basic qualifications|required|preferred):)/gi,"\n")
        .replace(/,\s*(?:but |and )?(?=[^,\n]{1,60}\b(?:is preferred|is required|is a plus)\b)/gi,"\n")
        .replace(/[•▪●]/g,"\n- ").split(/\n|;|(?<!\b[A-Z]\.)(?<=\.)\s+(?=[A-Z])/);
    for (let raw of lines) {
        const bullet = /^\s*(?:[-*]|\d+[.)])\s+/.test(raw);
        let source = raw.trim().replace(/^(?:[-*]|\d+[.)])\s+/,"").trim();
        for (const [kind, pattern] of headings) {
            const header = source.split(":")[0].replace(/-/g," ").trim();
            if (header.match(pattern)?.[0].length === header.length) {
                section = kind;
                source = source.slice(source.indexOf(":") < 0 ? source.length : source.indexOf(":")+1).trim();
                break;
            }
        }
        if (!source || /^(?:we offer|apply now|we are an equal|salary range)|\b(?:not required|no experience necessary)\b/i.test(source)) continue;
        const explicit = /\b(?:required|must|preferred|a plus|proficien\w*|experience with|knowledge of|familiarity with)\b/i.test(source);
        if ((section === "skip" || section === "duties") && !explicit) continue;
        const priority = /\b(preferred|a plus|nice to have|bonus)\b/i.test(source) ? "preferred" :
            /\b(required|must)\b/i.test(source) ? "required" : section === "preferred" ? "preferred" : "required";
        const base = {source,priority};
        const years = Number(source.match(duration)?.[1]) || 0;
        const hits = findTerms(source);
        if (hits.length === 1 && hits[0].aliases[0] === "Software development" && /engineer(?:ing)?$/i.test(source) && !section && !years) continue;
        if (!section && !explicit && !manual.test(source) && !bullet && !years && !degree.test(source) &&
            !(hits.length && (hits[0].start === 0 || source.length < 45))) continue;
        if (/graduat(?:e|ion|ing)\b.*\b20\d{2}\b/i.test(source)) {
            add({...base,text:source,options:[[source]],kind:"graduation"});
            continue;
        }
        if (manual.test(source) || degree.test(source) || (!hits.length && years)) {
            add({...base,text:source,options:[[source]],kind:manual.test(source) ? "manual" : degree.test(source) ? "degree" : "duration",years});
            continue;
        }
        if (!years && /,| and | or /i.test(source) && !/such as|including|e\.g\.|one of/i.test(source)) {
            const parts = source.split(/\s*(?:,\s*(?:and |or )?|\band\b|\bor\b)\s*/i);
            const names = parts.map(part=>part.replace(/^(?:experience with|knowledge of|proficiency in|familiarity with) /i,"").replace(/\.$/,""));
            // Preserve unfamiliar tools in compact lists alongside known skills.
            if (names.every(name=>/^[\w.+#-]+(?: [\w.+#-]+)?$/.test(name)) &&
                names.some(name=>!findTerms(name).length)) {
                const choices = names.map(name=>findTerms(name)[0]?.aliases || [name]);
                if (/\bor\b/i.test(source) && !/\band\b/i.test(source))
                    add({...base,text:names.join(" or "),options:choices,kind:"skill"});
                else if (!/\bor\b/i.test(source))
                    choices.forEach(a=>add({...base,text:a[0],options:[a],kind:"skill"}));
                else add({...base,text:source,options:[[source]],kind:"manual"});
                continue;
            }
        }
        if (!hits.length) {
            const label = source.replace(/^(?:(?:strong|excellent|demonstrated|proven) )?(?:experience (?:with|in)|knowledge of|proficiency in|familiarity with|ability to)\s+/i,"")
                .replace(/\s+(?:is )?(?:required|preferred)\.?$/i,"").replace(/\.$/,"");
            if (label) add({...base,text:label,options:[[label]],kind:"literal"});
            continue;
        }
        // Group comma lists ending in "or", without swallowing separate AND clauses.
        let group = [];
        for (let i=0; i<hits.length; i++) {
            const hit = hits[i];
            if (!group.includes(hit.aliases)) group.push(hit.aliases);
            const gap = source.slice(hit.end,hits[i+1]?.start).trim();
            if (i+1 < hits.length && ((/^,?\s*and$/i.test(gap) && /(?:at least |any )?one of\b/i.test(source)) || /^,?\s*(or|\/)$/i.test(gap) ||
                (gap === "," && (/one of|at least one|such as|e\.g\./i.test(source) ||
                /^[^;]*?\bor\b/i.test(source.slice(hit.end).split(/\band\b/i)[0]))))) continue;
            const label = group.map(a=>a[0]).join(" or ");
            add({...base,kind:"skill",options:group,years,text:(years ? years+"+ years · " : "")+label});
            group = [];
        }
    }
    return [...unique.values()].sort((a,b)=>Number(b.priority==="required")-Number(a.priority==="required"));
}

function resumeRows(resume) {
    let section = "Resume";
    const rows = [];
    for (const text of getResumeLines(resume.text)) {
        const heading = identifyResumeSection(text.split(":")[0]);
        if (heading) {
            section = heading;
            if (heading === "projects" && !text.includes(":")) rows.push({section,text});
            if (!text.includes(":")) continue;
        }
        if (/https?:\/\/|@/.test(text) && section === "Resume") continue;
        rows.push({section,text});
    }
    return rows;
}

function compareRequirement(req, rows) {
    const result = (status, explanation, evidence=[]) => ({status,explanation,evidence});
    if (req.kind === "manual") return result("unable","Confirm this condition directly with the employer.");
    if (req.kind === "graduation") {
        const dates = rows.filter(r=>(r.section==="education" || degree.test(r.text) || /graduat/i.test(r.text)) && /\b20\d{2}\b/.test(r.text));
        return result("unable","Compare the graduation date with the employer's eligibility window.",dates.slice(0,3));
    }
    if (req.kind === "degree") {
        const education = rows.filter(r=>degree.test(r.text) || r.section === "education");
        const wanted = req.source.match(degree)[0][0].toLowerCase();
        const field = req.source.slice(req.source.search(degree)).match(/\bin\s+([^,.;]+?)(?=\s+(?:or|required|preferred)\b|,|\.|$)/i)?.[1];
        const computing = /computer science|software engineering|computer engineering|information technology/i;
        const valid = education.find(r=>r.text.match(degree)?.[0][0].toLowerCase()===wanted &&
            (!field || phrase(field).test(r.text) || (/related/i.test(req.source) && computing.test(req.source) && computing.test(r.text))));
        if (valid && !/expected|pursuing|in progress|anticipated/i.test(valid.text) && !education.some(r=>/expected|pursuing|in progress|anticipated/i.test(r.text)) && !req.years)
            return result("direct","The degree and requested field appear together.",[valid]);
        return result(education.length ? "related":"unable","Check degree level, field, completion date and any equivalent experience.",education.slice(0,3));
    }
    if (req.kind === "duration") return result("unable","Check dated experience in this specific area manually.");
    const matches = aliases => rows.filter(row=>aliases.some(alias=>{
        const hit = phrase(alias).exec(row.text);
        return hit && !/\b(?:no|without|never|not|lack of)\s+(?:\w+\s+){0,3}$/i.test(row.text.slice(0,hit.index));
    }));
    const evidence = matches(req.options.flat());
    const related = matches(req.options.flatMap(a=>relatedTerms[a[0]] || []));
    if (!evidence.length && related.length) return result("related","Relevant wording found. Describe the specific skill if you used it.",related.slice(0,2));
    if (!evidence.length) return req.kind==="literal" && req.text.split(/\s+/).length>4 ?
        result("unable","Review this wording manually. An exact phrase was not found.") :
        result("missing","No explicit mention found. Check for a different name or spelling.");
    if (req.years) {
        const verified = evidence.find(r=>req.options.flat().some(alias=>{
            const offset = phrase(alias).exec(r.text)?.index;
            const before = r.text.slice(0,offset);
            const m = before.match(duration);
            return offset !== undefined && m && Number(m[1])>=req.years &&
                /^\s*(?:of )?(?:professional )?(?:experience )?(?:(?:with|in|using) )?$/i.test(before.slice(m.index+m[0].length));
        }));
        if (!verified) return result("related","The skill appears, but the requested duration is unclear or shorter.",evidence.slice(0,2));
        return result("direct","The stated duration meets the requested minimum.",[verified]);
    }
    const applied = evidence.find(r=>["experience","projects"].includes(r.section) && !identifyResumeSection(r.text));
    if (req.options.length===1 && req.options[0][0]==="Project experience" && evidence.every(r=>identifyResumeSection(r.text)))
        return result("related","Check that a project describes your contribution and its results.",evidence.slice(0,1));
    if (!applied && /hands.on|professional experience|production experience/i.test(req.source))
        return result("related","Add a dated example of hands-on work if applicable.",evidence.slice(0,2));
    return result("direct","Found explicit wording in "+(applied || evidence[0]).section+".",applied ? [applied] : evidence.slice(0,2));
}

function analyzeJob(jobText,resume) {
    const rows = resumeRows(resume);
    return extractJobRequirements(jobText).map(requirement=>({requirement,match:compareRequirement(requirement,rows)}));
}

function calculateScore(analysis) {
    let possible = 0, earned = 0;
    for (const {requirement,match} of analysis) {
        if (match.status === "unable") continue;
        const weight = requirement.priority === "required" ? 3 : 1;
        possible += weight;
        earned += weight * (match.status === "direct" ? 1 : match.status === "related" ? 0.5 : 0);
    }
    return possible ? Math.round(100*earned/possible) : null;
}

function showScoreMessage(analysis) {
    const count = status => analysis.filter(a=>a.match.status===status).length;
    matchMessage.textContent = analysis.length ?
        count("direct")+" direct · "+count("related")+" partial · "+count("missing")+" missing · "+count("unable")+" to verify. Required items count 3×, preferred 1×. Partial matches earn half credit. Unverified items are excluded. This measures wording coverage, not hiring odds." :
        "No qualifications detected. Paste the requirements under a Required or Preferred heading.";
}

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
        "No items marked missing. Check partial and unverified items below."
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
                Evidence by requirement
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
                        item.requirement.source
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
                        Resume structure check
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

function showRecommendations(analysis) {
    recommendations.replaceChildren();
    const suggestions = [];
    const rank = item => (item.match.status === "direct" ? 4 : 0) + (item.requirement.priority === "preferred" ? 2 : 0) + (item.match.status === "missing" ? 0 : 1);
    for (const {requirement,match} of [...analysis].sort((a,b)=>rank(a)-rank(b))) {
        const label = requirement.text;
        if (match.status === "missing") {
            suggestions.push(label + " — If you have this experience, add a bullet describing what you did, how you used it and the outcome.");
        } else if (match.status === "related" || match.status === "unable") {
            suggestions.push(label + " — " + match.explanation);
        } else if (match.evidence[0]?.section === "skills") {
            suggestions.push(label + " — Support the skills list with an example from work or a project.");
        }
    }
    if (!suggestions.length) suggestions.push(analysis.length ? "Lead with your strongest relevant accomplishment and quantify the outcome where possible." : "Include the qualifications section of the posting.");
    for (const text of suggestions.slice(0,6)) {
        const li = document.createElement("li");
        li.textContent = text;
        recommendations.appendChild(li);
    }
}

function reviewRequirements(analysis) {
    const details = document.createElement("details");
    details.style.cssText = "margin: 1rem 0; padding: 1rem; border: 1px solid currentColor; border-radius: 12px";
    const summary = document.createElement("summary");
    summary.textContent = "Review requirements and adjust priorities (" + analysis.length + ")";
    summary.style.cursor = "pointer";
    details.appendChild(summary);

    function refresh() {
        currentAnalysis = analysis.filter(a=>a.requirement.priority !== "ignore");
        const score = calculateScore(currentAnalysis);
        matchScore.textContent = score === null ? "—" : score + "%";
        if (!currentAnalysis.length && analysis.length) {
            matchMessage.textContent = "All items excluded. Restore a requirement below to calculate coverage.";
        } else {
            showScoreMessage(currentAnalysis);
        }
        showQuickView(currentAnalysis);
        showRequirementLists(currentAnalysis);
        showDetails(currentAnalysis);
        showRecommendations(currentAnalysis);
    }

    for (const {requirement} of analysis) {
        const row = document.createElement("label");
        row.style.cssText = "display:flex; align-items:center; flex-wrap:wrap; gap:12px; margin:12px 0";
        const name = document.createElement("span");
        name.style.cssText = "flex:1 1 220px; overflow-wrap:anywhere";
        name.textContent = requirement.text;
        const select = document.createElement("select");
        select.style.cssText = "padding:8px; border-radius:6px; font:inherit";
        for (const value of ["required","preferred","ignore"]) {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value[0].toUpperCase()+value.slice(1);
            select.appendChild(option);
        }
        select.value = requirement.priority;
        select.addEventListener("change",()=>{
            requirement.priority = select.value;
            refresh();
        });
        row.appendChild(name);
        row.appendChild(select);
        details.appendChild(row);
    }
    document.getElementById("priority-review")?.remove();
    details.id = "priority-review";
    if (analysis.length) matchScore.closest(".score-card").after(details);
    refresh();
    showResumeCheck(checkResume());
}

function clearAnalysis() {
    currentAnalysis = [];
    results.classList.add("hidden");
    document.getElementById("priority-review")?.remove();
    document.getElementById("v3-breakdown").replaceChildren();
}
jobDescription.addEventListener("input", clearAnalysis);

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
                !jobText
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


                reviewRequirements(analysis);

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
