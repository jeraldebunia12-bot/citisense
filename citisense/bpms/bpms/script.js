/* ════════════════════════════════════════════════
   STATE & INIT
════════════════════════════════════════════════ */
let residents = [];
let currentUser = null;
let selectedResidentIndex = null;
let currentProfileIndex = null;
let currentFilter = [];

const ChartDefaults = {
  COLORS: ['#3b82f6','#06b6d4','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#f97316']
};

Chart.defaults.color = '#94a3b8';
Chart.defaults.font.family = 'DM Sans';

if (!localStorage.getItem("users")) {
  localStorage.setItem("users", JSON.stringify([
    {username:"admin",password:"admin123",role:"admin"},
    {username:"staff",password:"staff123",role:"staff"}
  ]));
}
if (localStorage.getItem("residentsData")) {
  residents = JSON.parse(localStorage.getItem("residentsData"));
}

window.addEventListener("load", () => {
  const sess = localStorage.getItem("sessionUser");
  if (sess) {
    currentUser = JSON.parse(sess);
    showMainSystem();
  } else {
    openPage('loginPage');
  }
});

/* ── PAGE SWITCHING ── */
function openPage(id) {
  document.querySelectorAll('.login-wrapper').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(id);
  if (target) target.classList.add('active');
}

/* ── LOGIN / LOGOUT ── */
function login() {
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  const err = document.getElementById("loginError");
  const users = JSON.parse(localStorage.getItem("users"));
  const user = users.find(u => u.username === username && u.password === password);
  if (user) {
    currentUser = user;
    localStorage.setItem("sessionUser", JSON.stringify(user));
    showMainSystem();
  } else {
    err.textContent = "Invalid username or password.";
  }
}

function logout() {
  localStorage.removeItem("sessionUser");
  currentUser = null;
  document.getElementById("mainSystem").classList.remove('active');
  openPage('loginPage');
}

function showMainSystem() {
  document.querySelectorAll('.login-wrapper').forEach(el => el.classList.remove('active'));
  document.getElementById("mainSystem").classList.add('active');
  document.getElementById("sidebarAvatar").textContent = currentUser.username.charAt(0).toUpperCase();
  document.getElementById("sidebarUserName").textContent = currentUser.username;
  document.getElementById("sidebarUserRole").textContent = currentUser.role === 'admin' ? 'Administrator' : 'Staff';
  document.getElementById("topbarUser").textContent = "Welcome, " + currentUser.username;
  updateAll();
  showSection('home');
}

function togglePassword() {
  const p = document.getElementById("password");
  p.type = p.type === "password" ? "text" : "password";
}

function createAccount() {
  const username = document.getElementById("newUsername").value.trim();
  const password = document.getElementById("newPassword").value.trim();
  const msg = document.getElementById("createMsg");
  if (!username || !password) { msg.style.color='var(--red)'; msg.textContent="Fill all fields."; return; }
  let users = JSON.parse(localStorage.getItem("users"));
  if (users.find(u => u.username === username)) { msg.style.color='var(--red)'; msg.textContent="Username already exists."; return; }
  users.push({username, password, role:"staff"});
  localStorage.setItem("users", JSON.stringify(users));
  msg.style.color='var(--green)'; msg.textContent="Account created! Redirecting…";
  setTimeout(() => openPage('loginPage'), 1500);
}

function recoverPassword() {
  const username = document.getElementById("recoverUsername").value.trim();
  const msg = document.getElementById("recoverPassMsg");
  const users = JSON.parse(localStorage.getItem("users"));
  const u = users.find(u => u.username === username);
  if (u) { msg.style.color='var(--green)'; msg.textContent="Your password is: " + u.password; }
  else { msg.style.color='var(--red)'; msg.textContent="Username not found."; }
}

function recoverUsername() {
  const pass = document.getElementById("recoverPasswordInput").value;
  const msg = document.getElementById("recoverUserMsg");
  const users = JSON.parse(localStorage.getItem("users"));
  const u = users.find(u => u.password === pass);
  if (u) { msg.style.color='var(--green)'; msg.textContent="Your username is: " + u.username; }
  else { msg.style.color='var(--red)'; msg.textContent="Password not found."; }
}

/* ── SECTION NAV ── */
const sectionTitles = {
  home:'Dashboard', bio:'Register Resident',
  list:'Resident Directory', analytics:'Analytics', seniorList:'Filtered Residents'
};

function showSection(id) {
  document.querySelectorAll('.content section').forEach(s => {
    s.classList.remove('active');
    s.style.display = '';
  });
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add('active');
  if (id === 'analytics') { el.style.display = 'grid'; updateAnalytics(); }
  document.querySelectorAll('.sidebar nav li').forEach(li => li.classList.remove('active'));
  const navEl = document.getElementById('nav-' + id);
  if (navEl) navEl.classList.add('active');
  document.getElementById('topbarTitle').textContent = sectionTitles[id] || '';
}

/* ── PHOTO PREVIEW ── */
document.getElementById("photoInput").addEventListener("change", function() {
  const file = this.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const img = document.getElementById("previewImg");
    img.src = e.target.result;
    img.style.display = 'block';
    document.querySelector('#imagePreview i').style.display = 'none';
    document.querySelector('#imagePreview span').style.display = 'none';
  };
  reader.readAsDataURL(file);
});

/* ── FORM SUBMIT ── */
document.getElementById("residentForm").addEventListener("submit", function(e) {
  e.preventDefault();
  const birthDateVal = document.getElementById("birthDate").value;
  const age = birthDateVal ? calculateAge(new Date(birthDateVal)) : 0;
  document.getElementById("isSenior").checked = age >= 60;

  const photo = document.getElementById("previewImg").src;
  const residentData = {
    photo: photo.startsWith('data:') ? photo : '',
    city: document.getElementById("city").value.trim(),
    barangay: document.getElementById("barangay").value.trim(),
    lastName: document.getElementById("lastName").value.trim(),
    firstName: document.getElementById("firstName").value.trim(),
    middleName: document.getElementById("middleName").value.trim(),
    gender: document.getElementById("gender").value.trim(),
    civilStatus: document.getElementById("civilStatus").value.trim(),
    birthDate: birthDateVal, age,
    birthPlace: document.getElementById("birthPlace").value.trim(),
    height: document.getElementById("height").value.trim(),
    weight: document.getElementById("weight").value.trim(),
    bloodType: document.getElementById("bloodType").value.trim(),
    telBarangay: document.getElementById("telBarangay").value.trim(),
    telResidence: document.getElementById("telResidence").value.trim(),
    cellphone: document.getElementById("cellphone").value.trim(),
    email: document.getElementById("email").value.trim(),
    address: document.getElementById("address").value.trim(),
    education: document.getElementById("education").value.trim(),
    occupation: document.getElementById("occupation").value.trim(),
    religion: document.getElementById("religion").value.trim(),
    isVoter: document.getElementById("isVoter").checked,
    isSenior: age >= 60,
    isPWD: document.getElementById("isPWD").checked,
    isIndigenous: document.getElementById("isIndigenous").checked,
    beneficiary1: {
      name: document.getElementById("beneficiaryName1").value.trim(),
      relationship: document.getElementById("beneficiaryRelationship1").value.trim(),
      dob: document.getElementById("beneficiaryDOB1").value
    },
    beneficiary2: {
      name: document.getElementById("beneficiaryName2").value.trim(),
      relationship: document.getElementById("beneficiaryRelationship2").value.trim(),
      dob: document.getElementById("beneficiaryDOB2").value
    }
  };

  if (selectedResidentIndex === null) {
    residents.push(residentData);
    showToast("Resident registered successfully!", "success");
  } else {
    residents[selectedResidentIndex] = residentData;
    selectedResidentIndex = null;
    document.getElementById("saveBtn").innerHTML = '<i class="fa fa-save"></i> Add Resident';
    document.getElementById("formHeading").textContent = 'Register New Resident';
    showToast("Resident updated successfully!", "success");
  }

  localStorage.setItem("residentsData", JSON.stringify(residents));
  updateAll();
  resetForm();
  showSection('list');
});

function resetForm() {
  document.getElementById("residentForm").reset();
  const img = document.getElementById("previewImg");
  img.src = ''; img.style.display = 'none';
  document.querySelector('#imagePreview i').style.display = '';
  document.querySelector('#imagePreview span').style.display = '';
  selectedResidentIndex = null;
  document.getElementById("saveBtn").innerHTML = '<i class="fa fa-save"></i> Add Resident';
  document.getElementById("formHeading").textContent = 'Register New Resident';
}

function calculateAge(birthDate) {
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
}

/* ── UPDATE ALL ── */
function updateAll() {
  updateStats();
  renderResidentTable(residents);
  updateDashboardCharts();
}

function updateStats() {
  document.getElementById("totalResidents").textContent = residents.length;
  document.getElementById("totalVoters").textContent = residents.filter(r => r.isVoter).length;
  document.getElementById("totalSeniors").textContent = residents.filter(r => r.age >= 60).length;
  document.getElementById("totalPWD").textContent = residents.filter(r => r.isPWD).length;
  document.getElementById("totalIndigenous").textContent = residents.filter(r => r.isIndigenous).length;
}

/* ── RENDER TABLE ── */
function renderResidentTable(list) {
  const tbody = document.getElementById("residentTable");
  const empty = document.getElementById("emptyState");
  tbody.innerHTML = '';
  if (!list.length) { empty.style.display = ''; return; }
  empty.style.display = 'none';
  list.forEach((r) => {
    const realIdx = residents.indexOf(r);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><img src="${r.photo || 'https://ui-avatars.com/api/?name='+encodeURIComponent(r.firstName+'+'+r.lastName)+'&background=1a2235&color=94a3b8&size=60'}" class="resident-photo"/></td>
      <td>
        <div class="resident-name">${r.lastName}, ${r.firstName} ${r.middleName}</div>
        <div class="resident-meta">${r.occupation || '—'}</div>
      </td>
      <td>${r.birthDate || '—'}<br><span style="color:var(--text3);font-size:12px;">Age ${r.age}</span></td>
      <td>${r.address || '—'}</td>
      <td>
        ${r.isVoter ? '<span class="badge badge-voter">Voter</span>' : ''}
        ${r.isSenior ? '<span class="badge badge-senior">Senior</span>' : ''}
        ${r.isPWD ? '<span class="badge badge-pwd">PWD</span>' : ''}
        ${r.isIndigenous ? '<span class="badge badge-indigenous">Indigenous</span>' : ''}
      </td>
      <td>
        <div class="action-btns">
          <button class="btn-view" onclick="viewResident(${realIdx})"><i class="fa fa-eye"></i> View</button>
          <button class="btn-edit" onclick="editResident(${realIdx})"><i class="fa fa-edit"></i> Edit</button>
          ${currentUser && currentUser.role === 'admin' ? `<button class="btn-del" onclick="deleteResident(${realIdx})"><i class="fa fa-trash"></i></button>` : ''}
          <button class="btn-export-pdf" onclick="exportResidentPDF(${realIdx})"><i class="fa fa-file-pdf"></i> PDF</button>
        </div>
      </td>`;
    tbody.appendChild(tr);
  });
}

/* ── EDIT / DELETE ── */
function editResident(index) {
  const r = residents[index];
  const fields = ['lastName','firstName','middleName','gender','civilStatus','birthDate',
    'birthPlace','height','weight','bloodType','telBarangay','telResidence',
    'cellphone','email','address','education','occupation','religion'];
  fields.forEach(f => { const el = document.getElementById(f); if (el) el.value = r[f] || ''; });
  document.getElementById("isVoter").checked = r.isVoter;
  document.getElementById("isPWD").checked = r.isPWD;
  document.getElementById("isIndigenous").checked = r.isIndigenous;
  ['1','2'].forEach(n => {
    const b = r['beneficiary'+n] || {};
    document.getElementById("beneficiaryName"+n).value = b.name || '';
    document.getElementById("beneficiaryRelationship"+n).value = b.relationship || '';
    document.getElementById("beneficiaryDOB"+n).value = b.dob || '';
  });
  if (r.photo) {
    const img = document.getElementById("previewImg");
    img.src = r.photo; img.style.display = 'block';
  }
  selectedResidentIndex = index;
  document.getElementById("saveBtn").innerHTML = '<i class="fa fa-save"></i> Update Resident';
  document.getElementById("formHeading").textContent = 'Edit Resident';
  showSection('bio');
}

function deleteResident(index) {
  if (!currentUser || currentUser.role !== 'admin') { showToast("Only Admin can delete residents.", "error"); return; }
  if (!confirm("Delete this resident? This cannot be undone.")) return;
  residents.splice(index, 1);
  localStorage.setItem("residentsData", JSON.stringify(residents));
  updateAll();
  showToast("Resident deleted.", "info");
}

/* ── SEARCH ── */
function searchResident() {
  const q = document.getElementById("searchInput").value.toLowerCase();
  renderResidentTable(residents.filter(r =>
    (r.firstName+r.lastName+r.address+(r.occupation||'')).toLowerCase().includes(q)
  ));
}

function filterAndShow(type) {
  const map = {
    voter: { filter: r => r.isVoter, title: 'Registered Voters' },
    senior: { filter: r => r.age >= 60, title: 'Senior Citizens' },
    pwd: { filter: r => r.isPWD, title: 'PWD Residents' },
    indigenous: { filter: r => r.isIndigenous, title: 'Indigenous Residents' }
  };
  const m = map[type];
  currentFilter = residents.filter(m.filter);
  document.getElementById("filteredTitle").textContent = m.title;
  renderFilteredTable(currentFilter);
  showSection('seniorList');
}

function renderFilteredTable(list) {
  const tbody = document.getElementById("seniorTable");
  tbody.innerHTML = '';
  list.forEach(r => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td><img src="${r.photo || 'https://ui-avatars.com/api/?name='+encodeURIComponent(r.firstName+'+'+r.lastName)+'&background=1a2235&color=94a3b8&size=60'}" class="resident-photo"/></td>
      <td>${r.lastName}, ${r.firstName} ${r.middleName}</td>
      <td>${r.birthDate || '—'}</td>
      <td>${r.age}</td>
      <td>${r.address || '—'}</td>
      <td>
        ${r.isVoter ? '<span class="badge badge-voter">Voter</span>' : ''}
        ${r.isSenior ? '<span class="badge badge-senior">Senior</span>' : ''}
        ${r.isPWD ? '<span class="badge badge-pwd">PWD</span>' : ''}
        ${r.isIndigenous ? '<span class="badge badge-indigenous">Indigenous</span>' : ''}
      </td>`;
    tbody.appendChild(tr);
  });
}

function searchFiltered() {
  const q = document.getElementById("seniorSearchInput").value.toLowerCase();
  renderFilteredTable(currentFilter.filter(r =>
    (r.firstName+r.lastName).toLowerCase().includes(q)
  ));
}

/* ── VIEW PROFILE ── */
function viewResident(index) {
  const r = residents[index];
  currentProfileIndex = index;
  document.getElementById("profilePhoto").src = r.photo || `https://ui-avatars.com/api/?name=${encodeURIComponent(r.firstName+'+'+r.lastName)}&background=1a2235&color=94a3b8&size=140`;
  document.getElementById("profileName").textContent = `${r.firstName} ${r.middleName} ${r.lastName}`;
  document.getElementById("profileAge").textContent = `Age ${r.age} · ${r.gender} · ${r.civilStatus}`;

  const badges = document.getElementById("profileBadges");
  badges.innerHTML = '';
  if(r.isVoter) badges.innerHTML += `<span class="badge badge-voter"><i class="fa fa-vote-yea"></i> Voter</span>`;
  if(r.isSenior) badges.innerHTML += `<span class="badge badge-senior"><i class="fa fa-user-clock"></i> Senior</span>`;
  if(r.isPWD) badges.innerHTML += `<span class="badge badge-pwd"><i class="fa fa-wheelchair"></i> PWD</span>`;
  if(r.isIndigenous) badges.innerHTML += `<span class="badge badge-indigenous"><i class="fa fa-mountain"></i> Indigenous</span>`;

  const details = [
    ['Birth Date',r.birthDate],['Birth Place',r.birthPlace],
    ['Height',r.height?r.height+'cm':'—'],['Weight',r.weight?r.weight+'kg':'—'],
    ['Blood Type',r.bloodType],['Address',r.address],
    ['Cellphone',r.cellphone],['Email',r.email],
    ['Occupation',r.occupation],['Education',r.education],
    ['Religion',r.religion],['Tel (Barangay)',r.telBarangay],
  ];
  document.getElementById("profileDetails").innerHTML = details.map(([k,v]) =>
    `<div class="profile-detail"><strong>${k}</strong><span>${v||'—'}</span></div>`
  ).join('');

  const benes = [];
  if(r.beneficiary1?.name) benes.push(`<p style="padding:10px 0;border-bottom:1px solid var(--border);"><strong>${r.beneficiary1.name}</strong> — ${r.beneficiary1.relationship} · ${r.beneficiary1.dob||'—'}</p>`);
  if(r.beneficiary2?.name) benes.push(`<p style="padding:10px 0;"><strong>${r.beneficiary2.name}</strong> — ${r.beneficiary2.relationship} · ${r.beneficiary2.dob||'—'}</p>`);
  document.getElementById("profileBeneficiaries").innerHTML = benes.join('') || '<p style="color:var(--text3)">No beneficiaries listed.</p>';

  document.getElementById("viewModal").classList.add("open");
}
function closeProfile() { document.getElementById("viewModal").classList.remove("open"); }

/* ── PRINT ── */
function printProfile() {
  if (currentProfileIndex === null) return;
  const r = residents[currentProfileIndex];
  document.getElementById("printArea").innerHTML = buildPrintHTML(r);
  window.print();
}

function buildPrintHTML(r) {
  return `
  <div style="font-family:Arial,sans-serif;font-size:12px;padding:20px;max-width:800px;margin:0 auto;">
    <div style="text-align:center;margin-bottom:16px;">
      <p>Republic of the Philippines</p>
      <p>Region XI | Barangay Government of Buhangin</p>
      <p><strong>CITY GOVERNMENT OF DAVAO</strong></p>
      <p>Davao City</p>
      <h2 style="margin-top:10px;">BARANGAY RESIDENTS BIO-PROFILE</h2>
    </div>
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
      <tr>
        <td style="border:1px solid #000;padding:6px;"><strong>CITY:</strong> ${r.city||''}</td>
        <td style="border:1px solid #000;padding:6px;"><strong>BARANGAY:</strong> ${r.barangay||''}</td>
        <td style="border:1px solid #000;padding:6px;width:120px;height:120px;text-align:center;" rowspan="2">
          ${r.photo ? `<img src="${r.photo}" style="width:110px;height:110px;object-fit:cover;"/>` : 'PHOTO'}
        </td>
      </tr>
    </table>
    <h3 style="border-bottom:2px solid #000;padding-bottom:4px;margin-bottom:10px;">I – PERSONAL INFORMATION</h3>
    <table style="width:100%;border-collapse:collapse;">
      ${pRow('LAST NAME',r.lastName)} ${pRow('FIRST NAME',r.firstName)} ${pRow('MIDDLE NAME',r.middleName)}
      ${pRow('SEX',r.gender)} ${pRow('CIVIL STATUS',r.civilStatus)} ${pRow('BIRTH DATE',r.birthDate)}
      ${pRow('BIRTH PLACE',r.birthPlace)} ${pRow('HEIGHT',r.height)} ${pRow('WEIGHT',r.weight)} ${pRow('BLOOD TYPE',r.bloodType)}
    </table>
    <h3 style="border-bottom:2px solid #000;padding-bottom:4px;margin:10px 0;">II – CONTACT INFORMATION</h3>
    <table style="width:100%;border-collapse:collapse;">
      ${pRow('TEL (BARANGAY HALL)',r.telBarangay)} ${pRow('TEL (RESIDENCE)',r.telResidence)}
      ${pRow('CELLPHONE',r.cellphone)} ${pRow('E-MAIL',r.email)} ${pRow('RESIDENTIAL ADDRESS',r.address)}
    </table>
    <h3 style="border-bottom:2px solid #000;padding-bottom:4px;margin:10px 0;">III – BACKGROUND</h3>
    <table style="width:100%;border-collapse:collapse;">
      ${pRow('EDUCATION',r.education)} ${pRow('OCCUPATION',r.occupation)} ${pRow('RELIGION',r.religion)}
    </table>
    <h3 style="border-bottom:2px solid #000;padding-bottom:4px;margin:10px 0;">IV – COMMUNITY CLASSIFICATION</h3>
    <p style="padding:8px 0;">
      ${r.isVoter?'☑':'☐'} Registered Voter &nbsp;&nbsp;
      ${r.isPWD?'☑':'☐'} PWD &nbsp;&nbsp;
      ${r.isIndigenous?'☑':'☐'} Indigenous &nbsp;&nbsp;
      ${r.isSenior?'☑':'☐'} Senior Citizen
    </p>
    <h3 style="border-bottom:2px solid #000;padding-bottom:4px;margin:10px 0;">V – BENEFICIARIES</h3>
    <table style="width:100%;border-collapse:collapse;border:1px solid #000;">
      <tr><th style="border:1px solid #000;padding:6px;">NAME</th><th style="border:1px solid #000;padding:6px;">RELATIONSHIP</th><th style="border:1px solid #000;padding:6px;">DATE OF BIRTH</th></tr>
      <tr>
        <td style="border:1px solid #000;padding:6px;">${r.beneficiary1?.name||''}</td>
        <td style="border:1px solid #000;padding:6px;">${r.beneficiary1?.relationship||''}</td>
        <td style="border:1px solid #000;padding:6px;">${r.beneficiary1?.dob||''}</td>
      </tr>
      <tr>
        <td style="border:1px solid #000;padding:6px;">${r.beneficiary2?.name||''}</td>
        <td style="border:1px solid #000;padding:6px;">${r.beneficiary2?.relationship||''}</td>
        <td style="border:1px solid #000;padding:6px;">${r.beneficiary2?.dob||''}</td>
      </tr>
    </table>
    <p style="margin-top:16px;font-size:11px;font-style:italic;">I hereby certify that the above information is true and correct to the best of my knowledge.</p>
    <div style="display:flex;justify-content:space-between;margin-top:40px;">
      <div style="text-align:center;"><div style="border-bottom:1px solid #000;width:180px;margin-bottom:4px;"></div><p>Date Accomplished</p></div>
      <div style="text-align:center;"><div style="border-bottom:1px solid #000;width:220px;margin-bottom:4px;"></div><p>Signature over Printed Name</p></div>
    </div>
  </div>`;
}

function pRow(label, val) {
  return `<tr><td style="border:1px solid #000;padding:6px;background:#f5f5f5;font-weight:bold;width:35%;">${label}</td><td style="border:1px solid #000;padding:6px;">${val||''}</td></tr>`;
}

/* ── EXPORT PDF ── */
function exportResidentPDF(index) {
  const r = residents[index];
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageW = 210, margin = 18;
  let y = 18;

  doc.setFont('helvetica','normal');
  doc.setFontSize(9); doc.setTextColor(80,80,80);
  ['Republic of the Philippines',
   'Region XI  |  Barangay Government of Buhangin',
   'CITY GOVERNMENT OF DAVAO  –  Davao City'
  ].forEach(line => { doc.text(line, pageW/2, y, {align:'center'}); y+=5; });

  doc.setFont('helvetica','bold'); doc.setFontSize(13); doc.setTextColor(0,0,0);
  y+=2; doc.text('BARANGAY RESIDENTS BIO-PROFILE', pageW/2, y, {align:'center'}); y+=8;

  const photoBoxX = pageW - margin - 38, photoBoxY = 14;
  doc.rect(photoBoxX, photoBoxY, 38, 40);
  if (r.photo && r.photo.startsWith('data:')) {
    try { doc.addImage(r.photo, 'JPEG', photoBoxX+1, photoBoxY+1, 36, 38); } catch(e) {}
  } else {
    doc.setFontSize(8); doc.setTextColor(150);
    doc.text('PHOTO', photoBoxX+19, photoBoxY+21, {align:'center'});
  }
  doc.setTextColor(0,0,0);

  doc.setFont('helvetica','normal'); doc.setFontSize(9);
  doc.text(`CITY: ${r.city||''}`, margin, y);
  doc.text(`BARANGAY: ${r.barangay||''}`, margin+60, y); y+=8;

  const secHdr = (title) => {
    doc.setFillColor(30,41,59); doc.rect(margin, y, pageW-margin*2, 7, 'F');
    doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(255,255,255);
    doc.text(title, margin+3, y+5); y+=10; doc.setTextColor(0,0,0);
  };
  const fRow = (label, val) => {
    doc.setFont('helvetica','bold'); doc.setFontSize(8.5);
    doc.setFillColor(245,247,250); doc.rect(margin, y, 55, 7, 'F');
    doc.rect(margin, y, 55, 7); doc.rect(margin+55, y, pageW-margin*2-55, 7);
    doc.text(label, margin+2, y+5);
    doc.setFont('helvetica','normal'); doc.text(String(val||''), margin+57, y+5);
    y+=7;
  };

  secHdr('I – PERSONAL INFORMATION');
  fRow('LAST NAME',r.lastName); fRow('FIRST NAME',r.firstName); fRow('MIDDLE NAME',r.middleName);
  fRow('SEX',r.gender); fRow('CIVIL STATUS',r.civilStatus); fRow('BIRTH DATE',r.birthDate);
  fRow('BIRTH PLACE',r.birthPlace); fRow('HEIGHT (cm)',r.height); fRow('WEIGHT (kg)',r.weight); fRow('BLOOD TYPE',r.bloodType);
  y+=4;

  secHdr('II – CONTACT INFORMATION');
  fRow('TEL (BARANGAY HALL)',r.telBarangay); fRow('TEL (RESIDENCE)',r.telResidence);
  fRow('CELLPHONE',r.cellphone); fRow('E-MAIL ADDRESS',r.email); fRow('RESIDENTIAL ADDRESS',r.address);
  y+=4;

  secHdr('III – BACKGROUND');
  fRow('HIGHEST EDUCATIONAL ATTAINMENT',r.education);
  fRow('PROFESSION / OCCUPATION',r.occupation); fRow('RELIGION',r.religion);
  y+=4;

  secHdr('IV – COMMUNITY CLASSIFICATION');
  [{label:'Registered Voter',val:r.isVoter},{label:'PWD',val:r.isPWD},
   {label:'Indigenous',val:r.isIndigenous},{label:'Senior Citizen',val:r.isSenior}
  ].forEach(c => {
    doc.setFont('helvetica','normal'); doc.setFontSize(9);
    doc.text((c.val?'[X]':'[ ]')+'  '+c.label, margin, y); y+=7;
  });
  y+=4;

  secHdr('V – BENEFICIARIES');
  doc.autoTable({
    startY: y,
    head:[['NAME','RELATIONSHIP','DATE OF BIRTH']],
    body:[
      [r.beneficiary1?.name||'',r.beneficiary1?.relationship||'',r.beneficiary1?.dob||''],
      [r.beneficiary2?.name||'',r.beneficiary2?.relationship||'',r.beneficiary2?.dob||'']
    ],
    margin:{left:margin,right:margin},
    styles:{fontSize:9,cellPadding:4,lineColor:[200,200,200],lineWidth:0.3},
    headStyles:{fillColor:[30,41,59],textColor:255,fontStyle:'bold'},
    theme:'grid'
  });
  y = doc.lastAutoTable.finalY + 10;

  doc.setFontSize(8); doc.setFont('helvetica','italic'); doc.setTextColor(100);
  doc.text('I hereby certify that the above information is true and correct to the best of my knowledge.', margin, y);
  y+=12;
  doc.setTextColor(0); doc.setFont('helvetica','normal');
  doc.line(margin, y, margin+50, y); doc.line(margin+80, y, margin+130, y);
  y+=5; doc.setFontSize(8);
  doc.text('Date Accomplished', margin, y);
  doc.text('Signature over Printed Name', margin+80, y);

  doc.save(`BioProfile_${r.lastName}_${r.firstName}.pdf`);
  showToast("PDF exported successfully!", "success");
}

/* ── EXPORT DOCX ── */
function exportResidentDOCX(index) {
  const r = residents[index];
  const html = `<!DOCTYPE html>
<html xmlns:o='urn:schemas-microsoft-com:office:office'
      xmlns:w='urn:schemas-microsoft-com:office:word'
      xmlns='http://www.w3.org/TR/REC-html40'>
<head><meta charset='utf-8'/><title>Bio Profile</title>
<style>
  body{font-family:Arial,sans-serif;font-size:11pt;margin:2cm;}
  h1{font-size:14pt;text-align:center;margin-bottom:4pt;}
  .center{text-align:center;}
  table{width:100%;border-collapse:collapse;margin-bottom:12pt;}
  th{background:#1e293b;color:#fff;padding:6pt;font-size:9pt;text-align:left;}
  td{padding:5pt;border:1pt solid #ccc;font-size:10pt;}
  .label{background:#f1f5f9;font-weight:bold;width:35%;}
  .section{background:#1e293b;color:#fff;font-weight:bold;font-size:10pt;padding:5pt 8pt;}
  .checks{padding:8pt 0;}
  .sig-line{display:inline-block;border-bottom:1pt solid #000;width:160pt;margin-bottom:3pt;}
  .photo-cell{width:100pt;text-align:center;vertical-align:top;border:1pt solid #ccc;}
</style></head>
<body>
  <p class="center">Republic of the Philippines<br/>
  Region XI &nbsp;|&nbsp; Barangay Government of Buhangin<br/>
  <strong>CITY GOVERNMENT OF DAVAO</strong> – Davao City</p>
  <h1>BARANGAY RESIDENTS BIO-PROFILE</h1>
  <table><tr>
    <td class="label">CITY</td><td>${r.city||''}</td>
    <td class="label">BARANGAY</td><td>${r.barangay||''}</td>
    <td class="photo-cell" rowspan="12">${r.photo?`<img src="${r.photo}" width="90"/>`:'PHOTO'}</td>
  </tr></table>
  <table><tr><td colspan="2" class="section">I – PERSONAL INFORMATION</td></tr>
    <tr><td class="label">LAST NAME</td><td>${r.lastName||''}</td></tr>
    <tr><td class="label">FIRST NAME</td><td>${r.firstName||''}</td></tr>
    <tr><td class="label">MIDDLE NAME</td><td>${r.middleName||''}</td></tr>
    <tr><td class="label">SEX</td><td>${r.gender||''}</td></tr>
    <tr><td class="label">CIVIL STATUS</td><td>${r.civilStatus||''}</td></tr>
    <tr><td class="label">BIRTH DATE</td><td>${r.birthDate||''}</td></tr>
    <tr><td class="label">BIRTH PLACE</td><td>${r.birthPlace||''}</td></tr>
    <tr><td class="label">HEIGHT (cm)</td><td>${r.height||''}</td></tr>
    <tr><td class="label">WEIGHT (kg)</td><td>${r.weight||''}</td></tr>
    <tr><td class="label">BLOOD TYPE</td><td>${r.bloodType||''}</td></tr>
  </table>
  <table><tr><td colspan="2" class="section">II – CONTACT INFORMATION</td></tr>
    <tr><td class="label">TEL (BARANGAY HALL)</td><td>${r.telBarangay||''}</td></tr>
    <tr><td class="label">TEL (RESIDENCE)</td><td>${r.telResidence||''}</td></tr>
    <tr><td class="label">CELLPHONE</td><td>${r.cellphone||''}</td></tr>
    <tr><td class="label">E-MAIL ADDRESS</td><td>${r.email||''}</td></tr>
    <tr><td class="label">RESIDENTIAL ADDRESS</td><td>${r.address||''}</td></tr>
  </table>
  <table><tr><td colspan="2" class="section">III – BACKGROUND</td></tr>
    <tr><td class="label">EDUCATION</td><td>${r.education||''}</td></tr>
    <tr><td class="label">OCCUPATION</td><td>${r.occupation||''}</td></tr>
    <tr><td class="label">RELIGION</td><td>${r.religion||''}</td></tr>
  </table>
  <table><tr><td class="section">IV – COMMUNITY CLASSIFICATION</td></tr>
    <tr><td class="checks">
      ${r.isVoter?'&#9745;':'&#9744;'} Registered Voter &nbsp;&nbsp;
      ${r.isPWD?'&#9745;':'&#9744;'} PWD &nbsp;&nbsp;
      ${r.isIndigenous?'&#9745;':'&#9744;'} Indigenous &nbsp;&nbsp;
      ${r.isSenior?'&#9745;':'&#9744;'} Senior Citizen
    </td></tr>
  </table>
  <table><tr><td colspan="3" class="section">V – BENEFICIARIES</td></tr>
    <tr><th>NAME</th><th>RELATIONSHIP</th><th>DATE OF BIRTH</th></tr>
    <tr><td>${r.beneficiary1?.name||''}</td><td>${r.beneficiary1?.relationship||''}</td><td>${r.beneficiary1?.dob||''}</td></tr>
    <tr><td>${r.beneficiary2?.name||''}</td><td>${r.beneficiary2?.relationship||''}</td><td>${r.beneficiary2?.dob||''}</td></tr>
  </table>
  <p style="font-size:9pt;font-style:italic;margin-top:12pt;">I hereby certify that the above information is true and correct to the best of my knowledge.</p>
  <br/><br/>
  <div style="display:flex;justify-content:space-between;margin-top:24pt;">
    <div><div class="sig-line"></div><br/><span style="font-size:9pt;">Date Accomplished</span></div>
    <div><div class="sig-line" style="width:200pt;"></div><br/><span style="font-size:9pt;">Signature over Printed Name</span></div>
  </div>
</body></html>`;

  const blob = new Blob(['\ufeff', html], {type:'application/msword'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `BioProfile_${r.lastName}_${r.firstName}.doc`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("DOCX exported successfully!", "success");
}

/* ── EXPORT CSV ── */
function exportDirectoryCSV() {
  const headers = ['Last Name','First Name','Middle Name','Gender','Civil Status','Birth Date','Age','Address','Occupation','Education','Religion','Voter','Senior','PWD','Indigenous'];
  const rows = residents.map(r => [
    r.lastName,r.firstName,r.middleName,r.gender,r.civilStatus,r.birthDate,r.age,
    r.address,r.occupation,r.education,r.religion,
    r.isVoter?'Yes':'No',r.isSenior?'Yes':'No',r.isPWD?'Yes':'No',r.isIndigenous?'Yes':'No'
  ].map(v => `"${String(v||'').replace(/"/g,'""')}"`).join(','));
  const blob = new Blob([[headers.join(','),...rows].join('\n')], {type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'residents.csv'; a.click();
  showToast("CSV exported!", "success");
}

/* ── CHARTS ── */
const chartInstances = {};
function destroyChart(id) {
  if(chartInstances[id]){ chartInstances[id].destroy(); delete chartInstances[id]; }
}

function mkChart(id, type, data, options={}) {
  destroyChart(id);
  const ctx = document.getElementById(id);
  if(!ctx) return;
  chartInstances[id] = new Chart(ctx.getContext('2d'), {type, data, options:{
    responsive:true, maintainAspectRatio:true,
    plugins:{legend:{labels:{color:'#94a3b8',font:{family:'DM Sans',size:12}},...(options.legend||{})}},
    scales: (type==='bar'||type==='line') ? {
      x:{grid:{color:'rgba(42,53,80,.5)'},ticks:{color:'#94a3b8'}},
      y:{grid:{color:'rgba(42,53,80,.5)'},ticks:{color:'#94a3b8',precision:0},beginAtZero:true}
    } : {},
    ...options
  }});
}

function updateDashboardCharts() {
  if (!residents.length) return;
  const male = residents.filter(r=>(r.gender||'').toLowerCase()==='male').length;
  const female = residents.filter(r=>(r.gender||'').toLowerCase()==='female').length;
  const other = residents.length - male - female;
  const voters = residents.filter(r=>r.isVoter).length;
  const seniors = residents.filter(r=>r.age>=60).length;
  const pwd = residents.filter(r=>r.isPWD).length;
  const indigenous = residents.filter(r=>r.isIndigenous).length;
  const statusCount = {};
  residents.forEach(r=>{if(r.civilStatus)statusCount[r.civilStatus]=(statusCount[r.civilStatus]||0)+1;});

  mkChart('dashGenderChart','doughnut',{
    labels:['Male','Female','Other'],
    datasets:[{data:[male,female,other],backgroundColor:['#3b82f6','#ec4899','#8b5cf6'],borderWidth:0}]
  },{legend:{position:'bottom'}});

  mkChart('dashCategoryChart','bar',{
    labels:['Voters','Seniors','PWD','Indigenous'],
    datasets:[{data:[voters,seniors,pwd,indigenous],backgroundColor:['#10b981','#f59e0b','#ef4444','#8b5cf6'],borderRadius:6,borderWidth:0}]
  },{plugins:{legend:{display:false}}});

  mkChart('dashCivilChart','pie',{
    labels:Object.keys(statusCount),
    datasets:[{data:Object.values(statusCount),backgroundColor:ChartDefaults.COLORS,borderWidth:0}]
  },{legend:{position:'bottom'}});
}

function updateAnalytics() {
  if (!residents.length) return;
  const male = residents.filter(r=>(r.gender||'').toLowerCase()==='male').length;
  const female = residents.filter(r=>(r.gender||'').toLowerCase()==='female').length;
  const other = residents.length - male - female;
  const voters = residents.filter(r=>r.isVoter).length;
  const seniors = residents.filter(r=>r.age>=60).length;
  const pwd = residents.filter(r=>r.isPWD).length;
  const indigenous = residents.filter(r=>r.isIndigenous).length;

  mkChart('summaryChart','bar',{
    labels:['Total','Voters','Seniors','PWD','Indigenous','Male','Female'],
    datasets:[{label:'Count',data:[residents.length,voters,seniors,pwd,indigenous,male,female],
      backgroundColor:['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899'],borderRadius:8,borderWidth:0}]
  },{plugins:{legend:{display:false}}});

  mkChart('genderChart','doughnut',{
    labels:['Male','Female','Other'],
    datasets:[{data:[male,female,other],backgroundColor:['#3b82f6','#ec4899','#8b5cf6'],borderWidth:0}]
  },{legend:{position:'bottom'}});

  mkChart('categoryChart','bar',{
    labels:['Voters','Seniors','PWD','Indigenous'],
    datasets:[{data:[voters,seniors,pwd,indigenous],backgroundColor:['#10b981','#f59e0b','#ef4444','#8b5cf6'],borderRadius:6,borderWidth:0}]
  },{plugins:{legend:{display:false}}});

  const statusCount={};
  residents.forEach(r=>{if(r.civilStatus)statusCount[r.civilStatus]=(statusCount[r.civilStatus]||0)+1;});
  mkChart('civilChart','pie',{
    labels:Object.keys(statusCount),
    datasets:[{data:Object.values(statusCount),backgroundColor:ChartDefaults.COLORS,borderWidth:0}]
  },{legend:{position:'bottom'}});

  const ageGroups={'0–17':0,'18–29':0,'30–44':0,'45–59':0,'60–74':0,'75+':0};
  residents.forEach(r=>{
    const a=r.age||0;
    if(a<=17)ageGroups['0–17']++;
    else if(a<=29)ageGroups['18–29']++;
    else if(a<=44)ageGroups['30–44']++;
    else if(a<=59)ageGroups['45–59']++;
    else if(a<=74)ageGroups['60–74']++;
    else ageGroups['75+']++;
  });
  mkChart('ageChart','bar',{
    labels:Object.keys(ageGroups),
    datasets:[{label:'Residents',data:Object.values(ageGroups),backgroundColor:'#3b82f6',borderRadius:6,borderWidth:0}]
  },{plugins:{legend:{display:false}}});

  const relCount={};
  residents.forEach(r=>{if(r.religion)relCount[r.religion]=(relCount[r.religion]||0)+1;});
  mkChart('religionChart','doughnut',{
    labels:Object.keys(relCount),
    datasets:[{data:Object.values(relCount),backgroundColor:ChartDefaults.COLORS,borderWidth:0}]
  },{legend:{position:'bottom'}});

  const eduCount={};
  residents.forEach(r=>{if(r.education)eduCount[r.education]=(eduCount[r.education]||0)+1;});
  mkChart('educationChart','bar',{
    labels:Object.keys(eduCount),
    datasets:[{label:'Count',data:Object.values(eduCount),backgroundColor:'#8b5cf6',borderRadius:6,borderWidth:0}]
  },{plugins:{legend:{display:false}}});
}

/* ── TOAST ── */
function showToast(message, type='info') {
  const c = document.getElementById("toastContainer");
  const t = document.createElement("div");
  const icons = {success:'fa-check-circle',error:'fa-times-circle',info:'fa-info-circle'};
  t.className = `toast ${type}`;
  t.innerHTML = `<i class="fa ${icons[type]||icons.info}"></i> ${message}`;
  c.appendChild(t);
  setTimeout(()=>t.remove(), 4000);
}
