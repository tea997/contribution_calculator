document.addEventListener('DOMContentLoaded', () => {
    const csvFileInput = document.getElementById('csvFileInput');
    const calculateTotalBtn = document.getElementById('calculateTotalBtn');
    const totalAmountSpan = document.getElementById('totalAmount');
    const calculateContributionsBtn = document.getElementById('calculateContributionsBtn');
    const contributionResultsDiv = document.getElementById('contributionResults');
    const remainingAmountSpan = document.getElementById('remainingAmount');

    let totalAmountReceived = 0;

    calculateTotalBtn.addEventListener('click', () => {
        const file = csvFileInput.files[0];
        if (!file) {
            alert('Please select a CSV file.');
            return;
        }

        const reader = new FileReader();
        reader.onload = function (e) {
            const text = e.target.result;
            const grossTotal = parseCSVAndCalculateTotal(text);

            const sgst = grossTotal * 0.09;
            const cgst = grossTotal * 0.09;

            totalAmountReceived = grossTotal - (sgst + cgst);

            document.getElementById('grossAmount').textContent = grossTotal.toFixed(2);
            document.getElementById('sgst').textContent = sgst.toFixed(2);
            document.getElementById('cgst').textContent = cgst.toFixed(2);
            totalAmountSpan.textContent = totalAmountReceived.toFixed(2);

            alert('Total amount calculated after deducting 18% GST!');
        };
        reader.readAsText(file);
    });

    calculateContributionsBtn.addEventListener('click', () => {
        if (totalAmountReceived === 0) {
            alert('Please upload a CSV and calculate the total amount first.');
            return;
        }

        let currentTotal = totalAmountReceived;
        let expensesSum = 0;
        const contributions = {};

        const percentages = {
            chiefCoordinator: parseFloat(document.getElementById('chiefCoordinatorPercent').value) / 100,
            chairmanCEC: parseFloat(document.getElementById('chairmanCECPercent').value) / 100,
            courseCoordinator: parseFloat(document.getElementById('courseCoordinatorPercent').value) / 100,
            instituteOverhead: parseFloat(document.getElementById('instituteOverheadPercent').value) / 100,
            accounts: parseFloat(document.getElementById('accountsPercent').value) / 100,
            cecCorpus: parseFloat(document.getElementById('cecCorpusPercent').value) / 100
        };

        for (const [key, value] of Object.entries(percentages)) {
            const amount = currentTotal * value;
            contributions[key] = amount;
            expensesSum += amount;
        }

        let nonFacultyRemuneration = 0;
        document.querySelectorAll('#staffContainer fieldset').forEach(field => {
            const staffClass = field.querySelector('.staffClass').value;
            const hours = parseFloat(field.querySelector('.staffHours').value) || 0;
            if (staffClass === "3") nonFacultyRemuneration += hours * 200;
            else if (staffClass === "4") nonFacultyRemuneration += hours * 150;
        });
        contributions['nonFacultyRemuneration'] = nonFacultyRemuneration;
        expensesSum += nonFacultyRemuneration;

        let resourcePersonRemuneration = 0;
        document.querySelectorAll('#lectureContainer fieldset').forEach(field => {
            const lectures = parseFloat(field.querySelector('.lectureCount').value) || 0;
            const rate = parseFloat(field.querySelector('.lectureRate').value) || 0;
            resourcePersonRemuneration += lectures * rate;
        });
        contributions['resourcePersonRemuneration'] = resourcePersonRemuneration;
        expensesSum += resourcePersonRemuneration;

        const totalExpenses = parseFloat(document.getElementById('totalExpenses').value);
        contributions['otherExpenses'] = totalExpenses;
        expensesSum += totalExpenses;

        const remainingAmount = totalAmountReceived - expensesSum;
        contributions['remainingAmountToCoordinators'] = remainingAmount;

        displayContributions(contributions);
        window.contributionsData = contributions;
    });

    function parseCSVAndCalculateTotal(csvText) {
        let total = 0;
        const parsed = Papa.parse(csvText, {
            header: true,
            skipEmptyLines: true
        });

        parsed.data.forEach(row => {
            const feeString = row["Registration Fee deposited"];
            if (feeString) {
                const match = feeString.trim().match(/(\d[\d,]*)\s*$/);
                if (match) {
                    const amount = parseFloat(match[1].replace(/,/g, ''));
                    if (!isNaN(amount)) total += amount;
                }
            }
        });

        return total;
    }

    function displayContributions(contributions) {
        contributionResultsDiv.innerHTML = '';
        const order = [
            { key: 'chiefCoordinator', label: 'Chief Coordinator (Director)' },
            { key: 'chairmanCEC', label: 'Chairman, CEC' },
            { key: 'courseCoordinator', label: 'Course Coordinator' },
            { key: 'instituteOverhead', label: 'Institute Overhead' },
            { key: 'accounts', label: 'Accounts' },
            { key: 'cecCorpus', label: 'CEC Corpus' },
            { key: 'nonFacultyRemuneration', label: 'Remuneration (Non-Faculty)' },
            { key: 'resourcePersonRemuneration', label: 'Remuneration (Resource Persons - Lectures)' },
            { key: 'otherExpenses', label: 'Other Expenses' }
        ];

        order.forEach(item => {
            const div = document.createElement('div');
            div.textContent = `${item.label}: ₹${contributions[item.key].toFixed(2)}`;
            contributionResultsDiv.appendChild(div);
        });

        remainingAmountSpan.textContent = contributions['remainingAmountToCoordinators'].toFixed(2);

        const exportDiv = document.createElement('div');
        exportDiv.innerHTML = `
            <button onclick="window.print()">🖨️ Print</button>
            <button onclick="exportToExcel()">📊 Export to Excel</button>
        `;
        contributionResultsDiv.appendChild(exportDiv);
    }

    document.getElementById("downloadIndividualBtn").addEventListener("click", downloadIndividualShares);
});

function generateStaffFields() {
    const num = parseInt(document.getElementById('numStaff').value);
    const container = document.getElementById('staffContainer');
    container.innerHTML = '';

    for (let i = 0; i < num; i++) {
        container.innerHTML += `
        <fieldset class="staffEntry">
            <legend>Staff ${i + 1}</legend>
            Name: <input type="text" class="staffName"><br>
            Class (III or IV): 
            <select class="staffClass">
                <option value="3">Class-III</option>
                <option value="4">Class-IV</option>
            </select><br>
            Hours: <input type="number" class="staffHours" min="0"><br>
            Account No: <input type="text" class="staffAccount"><br>
            IFSC Code: <input type="text" class="staffIFSC"><br>
        </fieldset>
        `;
    }
}

function generateLectureFields() {
    const num = parseInt(document.getElementById('numLectures').value);
    const container = document.getElementById('lectureContainer');
    container.innerHTML = '';

    for (let i = 0; i < num; i++) {
        container.innerHTML += `
        <fieldset class="lectureEntry">
            <legend>Resource Person ${i + 1}</legend>
            Name: <input type="text" class="lectureName"><br>
            Type: 
            <select class="lectureType">
                <option value="internal">Internal</option>
                <option value="external">External</option>
            </select><br>
            No. of Lectures: <input type="number" class="lectureCount" min="0"><br>
            Rate per Lecture: <input type="number" class="lectureRate" min="0"><br>
            Account No: <input type="text" class="lectureAccount"><br>
            IFSC Code: <input type="text" class="lectureIFSC"><br>
        </fieldset>
        `;
    }
}

function exportToExcel() {
    const data = window.contributionsData;
    if (!data) return alert("No data to export");

    const rows = Object.entries(data).map(([key, value]) => [key, value.toFixed(2)]);
    const csv = ['Label,Amount (INR)'].concat(rows.map(r => r.join(','))).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'contribution_distribution.csv';
    a.click();
}

function downloadIndividualShares() {
    const rows = [["Name", "Role", "Amount", "Account Number", "IFSC Code"]];

    let nonFacultyRemuneration = 0;
    const staffFields = document.querySelectorAll('#staffContainer fieldset');
    const numStaff = staffFields.length;
    const staffPercentValue = parseFloat(document.getElementById('staffPercent').value) / 100;

    const totalStaffAmount = currentTotal * staffPercentValue;
    if (numStaff > 0) {
        const individualStaffAmount = totalStaffAmount / numStaff;
        staffFields.forEach(field => {
            field.setAttribute('data-calculated-amount', individualStaffAmount.toFixed(2));
        });
        nonFacultyRemuneration = totalStaffAmount;
    }

    // Add staff details to rows
    staffFields.forEach(field => {
        const name = field.querySelector('input[name="staffName"]').value;
        const role = "Supporting Staff";
        const amount = parseFloat(field.getAttribute('data-calculated-amount')).toFixed(2);
        const accountNumber = field.querySelector('input[name="accountNumber"]').value || "N/A";
        const ifscCode = field.querySelector('input[name="ifscCode"]').value || "N/A";

        rows.push([name, role, amount, accountNumber, ifscCode]);
    })


// Minimum 10% for staff
const staffMin = totalAmountReceived * 0.10;
if (nonFacultyRemuneration < staffMin) {
    alert(`⚠️ Total Supporting Staff remuneration must be at least 10% of total amount received (₹${staffMin.toFixed(2)}). Currently: ₹${nonFacultyRemuneration.toFixed(2)}`);
    return;
}
contributions['nonFacultyRemuneration'] = nonFacultyRemuneration;
expensesSum += nonFacultyRemuneration;

let resourcePersonRemuneration = 0;
const lectureFields = document.querySelectorAll('#lectureContainer fieldset');
const numLectures = lectureFields.length;
const lecturePercentValue = parseFloat(document.getElementById('lecturePercent').value) / 100;

const totalLectureAmount = currentTotal * lecturePercentValue;
if (numLectures > 0) {
    const individualLectureAmount = totalLectureAmount / numLectures;
    lectureFields.forEach(field => {
        field.setAttribute('data-calculated-amount', individualLectureAmount.toFixed(2));
    });
    resourcePersonRemuneration = totalLectureAmount;
}


// Minimum 25% for lectures
const lectureMin = totalAmountReceived * 0.25;
if (resourcePersonRemuneration < lectureMin) {
    alert(`⚠️ Total Resource Person remuneration must be at least 25% of total amount received (₹${lectureMin.toFixed(2)}). Currently: ₹${resourcePersonRemuneration.toFixed(2)}`);
    return;
}
contributions['resourcePersonRemuneration'] = resourcePersonRemuneration;
expensesSum += resourcePersonRemuneration;


    let csvContent = "data:text/csv;charset=utf-8," + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Individual_Amounts.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function generateCoordinatorFields() {
    const num = parseInt(document.getElementById('numCoordinators').value);
    const container = document.getElementById('coordinatorContainer');
    container.innerHTML = '';

    for (let i = 0; i < num; i++) {
        container.innerHTML += `
        <fieldset>
            <legend>Coordinator ${i + 1}</legend>
            Name: <input type="text" class="coordinatorName"><br>
        </fieldset>
        `;
    }
}

function displayEventDetails() {
    const name = document.getElementById('eventName').value.trim();
    const days = document.getElementById('eventDays').value;
    const classes = document.getElementById('eventClasses').value;

    const coordinators = [];
    document.querySelectorAll('.coordinatorName').forEach(input => {
        if (input.value.trim()) coordinators.push(input.value.trim());
    });

    if (!name || !days || !classes || coordinators.length === 0) {
        alert('Please fill all event and coordinator details.');
        return;
    }

    const detailsDiv = document.getElementById('eventDetailsDisplay');
    detailsDiv.innerHTML = `
        Event: ${name} <br>
        Duration: ${days} day(s), ${classes} class(es) <br>
        Course Coordinators: ${coordinators.join(', ')}
    `;
}
function generateSummary() {
    // ✅ Force calculation first
    const calculateBtn = document.getElementById('calculateContributionsBtn');
    if (calculateBtn) calculateBtn.click();  // triggers calculation

    const summaryDiv = document.getElementById('summaryContainer');
    summaryDiv.innerHTML = ''; // Clear previous summary

    // EVENT DETAILS
    const eventName = document.getElementById('eventName').value.trim();
    const days = document.getElementById('eventDays').value;
    const classes = document.getElementById('eventClasses').value;

    const coordinators = [];
    document.querySelectorAll('.coordinatorName').forEach(input => {
        if (input.value.trim()) coordinators.push(input.value.trim());
    });

    const eventInfo = `
        <h3>📌 Event Details</h3>
        <p><strong>Event Name:</strong> ${eventName}</p>
        <p><strong>Duration:</strong> ${days} Day(s), ${classes} Class(es)</p>
        <p><strong>Course Coordinators:</strong> ${coordinators.join(', ')}</p>
    `;

    // RESOURCE PERSONS (25%)
    let lectureHtml = `<h3>🎤 Resource Persons</h3><ul>`;
    document.querySelectorAll("#lectureContainer fieldset").forEach((field, index) => {
        const name = field.querySelector(".lectureName").value;
        const acc = field.querySelector(".lectureAccount").value;
        const ifsc = field.querySelector(".lectureIFSC").value;
        const amt = parseFloat(field.getAttribute("data-calculated-amount")) || 0;
        lectureHtml += `<li>${name} – ₹${amt.toFixed(2)} | A/C: ${acc}, IFSC: ${ifsc}</li>`;
    });
    lectureHtml += `</ul>`;

    // SUPPORTING STAFF (10%)
    let staffHtml = `<h3>🧑‍💼 Supporting Staff</h3><ul>`;
    document.querySelectorAll("#supportingStaffContainer fieldset").forEach((field, index) => {
        const name = field.querySelector(".staffName").value;
        const acc = field.querySelector(".staffAccount").value;
        const ifsc = field.querySelector(".staffIFSC").value;
        const amt = parseFloat(field.getAttribute("data-calculated-amount")) || 0;
        staffHtml += `<li>${name} – ₹${amt.toFixed(2)} | A/C: ${acc}, IFSC: ${ifsc}</li>`;
    });
    staffHtml += `</ul>`;

    // FINAL RENDER
    summaryDiv.innerHTML = `
        ${eventInfo}
        ${staffHtml}
        ${lectureHtml}
        
    `;
}
