const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");

// Exercise the shipped browser script with a minimal page and synthetic resume.
const elements = new Map();
function element(id) {
    if (!elements.has(id)) elements.set(id, {
        style:{},classList:{add(){},remove(){}}, remove(){},closest(){return this},after(){},appendChild(){}, replaceChildren(){},
        scrollIntoView(){}, querySelector(){return element("child")},
        addEventListener(event,cb){const old=this[event]; this[event]=()=>{old?.call(this);return cb.call(this)}}
    });
    return elements.get(id);
}
const app = {
    document:{getElementById:element, createElement(id){elements.delete(id);return element(id)}},
    localStorage:{getItem(){return null},setItem(){}}, console,
    alert(message){throw Error(message)}
};
vm.runInNewContext(fs.readFileSync(__dirname+"/script.js","utf8"),app);
function analyze(job,text) {
    return app.analyzeJob(job,app.buildResumeData(text));
}
const cases = [
    ["Required: Java, Python, or C++","Python","direct"],
    ["Required: Java and SQL","JavaScript and NoSQL","missing missing"],
    ["Skills: C, C++, C#","C++","missing direct missing"],
    ["Requirements: OOP and SQL","Coursework: Object-oriented programming, SQL","direct direct"],
    ["Required: 3+ years of Python","5 years in sales, Python","related"],
    ["Required: 3+ years of Python","3 years of Python","direct"],
    ["Required: 3+ years of Python","2 years of Python","related"],
    ["Required: Work authorization","US","unable"],
    ["Required: SQL","No SQL experience","missing"],
    ["Required: SQL","PostgreSQL","related"],
    ["Preferred: Docker\nRequired: Docker","Docker","direct"],
    ["Required: Python, Figma and Looker","Python and Looker","direct missing direct"],
    ["Required: Bachelor's degree in Computer Science or related field","Education\nBachelor of Science in Software Engineering","direct"],
    ["Required: Bachelor's degree in Computer Science","Education\nB.S. in Computer Science, expected 2028","related"],
    ["Required: Excel\nBenefits:\nFree training","Excel","direct"],
    ["Required: SQL or Python and Docker","SQL","direct missing"],
    ["Required: Excel","Excelled at sales","missing"],
    ["Required: Professional experience with Python","Skills: Python","related"]
];
for (const [job,resume,expected] of cases) test(job+" / "+resume,()=>{
    assert.equal(analyze(job,resume).map(a=>a.match.status).join(" "),expected);
});
test("scoring and exclusions",()=>{
    assert.equal(app.calculateScore(analyze("Required: Python\nPreferred: Java\nWilling to travel","Python")),75);
    assert.equal(app.calculateScore(analyze("Required: Work authorization","SQL")),null);
    assert.equal(app.calculateScore(analyze("Required: SQL","MySQL")),50);
});
test("render a comparison and clear stale analysis",()=>{
    vm.runInNewContext('resumeText="Skills: SQL"; resumeData=buildResumeData(resumeText)',app);
    element("job-description").value="Required: SQL";
    element("analyze-button").click();
    assert.equal(element("match-score").textContent,"100%");
    element("job-description").input();
    assert.equal(vm.runInNewContext("currentAnalysis.length",app),0);
});
test("review controls update the score and handle an empty selection",()=>{
    element("job-description").value="Required: SQL Preferred: Java";
    element("analyze-button").click();
    assert.equal(element("match-score").textContent,"75%");
    element("select").value="ignore";
    element("select").change();
    assert.equal(element("match-score").textContent,"100%");
    element("job-description").value="Required: SQL";
    element("analyze-button").click();
    element("select").value="ignore";
    element("select").change();
    assert.equal(element("match-score").textContent,"—");
});
test("graduation windows keep the date available for review",()=>{
    const [item]=analyze("Required: Graduate by June 2027","Education\nGraduated October 2026");
    assert.equal(item.match.status,"unable");
    assert.match(item.match.evidence[0].text,/2026/);
});
