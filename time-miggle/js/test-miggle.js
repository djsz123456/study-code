/* ====================================================================================
   家教上课时间记录管理系统 - 全部代码
   ====================================================================================
   使用说明：
   1. 默认用户名和密码见下方 CREDENTIALS 对象，请根据需求自行修改
   2. 所有数据存储在浏览器 localStorage 中，清除浏览器数据会导致数据丢失
   3. 可以使用页面上的"备份"按钮导出 JSON 文件，"恢复"按钮导入备份文件
   4. 刷新页面后编辑模式自动失效，回到查看模式
   5. 支持打印（Ctrl+P），打印时会隐藏按钮等交互元素
   ==================================================================================== */

/* ========== 预设用户名和密码 -- 在这里修改 ========== */
var CREDENTIALS = {
  username: 'admin',
  password: 'admin123456'
};

/* ========== 数据存储键名 ========== */
var STORAGE_KEY = 'tutoring_app_data';

/* ========== 全局状态 ========== */
var appState = {
  students: [],        // 所有学生数据
  currentStudentId: null,  // 当前选中的学生 ID
  isEditMode: false    // 是否处于编辑模式
};

/* ========== 工具函数 ========== */
function generateId() {
  return 'id_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 9);
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  var parts = dateStr.split('-');
  return parts[0] + '年' + parseInt(parts[1]) + '月' + parseInt(parts[2]) + '日';
}

/* 计算时间差（小时），返回保留 2 位小数的数字 */
function calcDuration(startTime, endTime) {
  if (!startTime || !endTime) return 0;
  var startParts = startTime.split(':');
  var endParts = endTime.split(':');
  var startMin = parseInt(startParts[0]) * 60 + parseInt(startParts[1]);
  var endMin = parseInt(endParts[0]) * 60 + parseInt(endParts[1]);
  if (endMin <= startMin) return 0;
  return Math.round((endMin - startMin) / 60 * 100) / 100;
}

/* ========== 数据持久化 ========== */
function loadData() {
  var raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      var data = JSON.parse(raw);
      appState.students = data.students || [];
    } catch (e) {
      appState.students = [];
    }
  }
}

function saveData() {
  var data = { students: appState.students };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* 通过 ID 查找学生 */
function findStudentById(id) {
  for (var i = 0; i < appState.students.length; i++) {
    if (appState.students[i].id === id) return appState.students[i];
  }
  return null;
}

function findStudentIndexById(id) {
  for (var i = 0; i < appState.students.length; i++) {
    if (appState.students[i].id === id) return i;
  }
  return -1;
}

/* ========== 权限与模式 ========== */
function updateModeUI() {
  var badge = document.getElementById('modeBadge');
  var btnLogin = document.getElementById('btnLogin');
  var btnLogout = document.getElementById('btnLogout');
  var btnAddStudent = document.getElementById('btnAddStudent');

  if (appState.isEditMode) {
    badge.textContent = '编辑模式';
    badge.className = 'mode-badge edit';
    btnLogin.style.display = 'none';
    btnLogout.style.display = '';
    btnAddStudent.disabled = false;
  } else {
    badge.textContent = '查看模式';
    badge.className = 'mode-badge view';
    btnLogin.style.display = '';
    btnLogout.style.display = 'none';
    btnAddStudent.disabled = true;
  }

  // 刷新主内容区以更新按钮显示状态
  renderMainContent();
  renderSidebar();
}

function login() {
  var username = document.getElementById('loginUsername').value.trim();
  var password = document.getElementById('loginPassword').value;
  var errorEl = document.getElementById('loginError');

  if (username === CREDENTIALS.username && password === CREDENTIALS.password) {
    appState.isEditMode = true;
    errorEl.style.display = 'none';
    hideLoginModal();
    updateModeUI();
  } else {
    errorEl.textContent = '用户名或密码错误，请重试';
    errorEl.style.display = 'block';
    document.getElementById('loginPassword').value = '';
  }
}

function logout() {
  appState.isEditMode = false;
  updateModeUI();
}

/* ========== 登录模态框 ========== */
function showLoginModal() {
  document.getElementById('loginModal').style.display = '';
  document.getElementById('loginError').style.display = 'none';
  document.getElementById('loginUsername').value = '';
  document.getElementById('loginPassword').value = '';
  setTimeout(function() {
    document.getElementById('loginUsername').focus();
  }, 100);
}

function hideLoginModal() {
  document.getElementById('loginModal').style.display = 'none';
}

// 回车登录
document.addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    var loginModal = document.getElementById('loginModal');
    var studentModal = document.getElementById('studentModal');
    var recordModal = document.getElementById('recordModal');
    if (loginModal.style.display !== 'none') {
      login();
    } else if (studentModal.style.display !== 'none') {
      saveStudent();
    } else if (recordModal.style.display !== 'none') {
      saveRecord();
    }
  }
});

/* ========== 侧边栏渲染 ========== */
function renderSidebar() {
  var listEl = document.getElementById('studentList');

  if (appState.students.length === 0) {
    listEl.innerHTML = '<div class="no-student">暂无学生，请先添加</div>';
    return;
  }

  var html = '';
  for (var i = 0; i < appState.students.length; i++) {
    var s = appState.students[i];
    var activeClass = s.id === appState.currentStudentId ? ' active' : '';
    var gradeSubject = [s.grade, s.subject].filter(Boolean).join(' ');
    html += '<div class="student-item' + activeClass + '" onclick="selectStudent(\'' + s.id + '\')">';
    html += '<div class="name">' + escapeHtml(s.name) + '</div>';
    if (gradeSubject) {
      html += '<div class="info">' + escapeHtml(gradeSubject) + '</div>';
    }
    if (s.address) {
      html += '<div class="address">' + escapeHtml(s.address) + '</div>';
    }
    html += '</div>';
  }
  listEl.innerHTML = html;
}

/* ========== 主内容区渲染 ========== */
function renderMainContent() {
  var container = document.getElementById('mainContent');

  if (!appState.currentStudentId) {
    container.innerHTML = '<div class="no-student" style="padding:80px 0;">' +
      '<p>&#x1F4DD; 请在左侧选择一个学生查看记录</p>' +
      '<p style="font-size:0.75rem;color:var(--gray-400);margin-top:8px;">或点击"编辑模式"登录后添加学生</p>' +
      '</div>';
    return;
  }

  var student = findStudentById(appState.currentStudentId);
  if (!student) {
    container.innerHTML = '<div class="no-student" style="padding:80px 0;"><p>学生数据不存在</p></div>';
    return;
  }

  // 确保有 records 数组
  if (!student.records) student.records = [];

  var records = student.records.slice();

  // 按日期倒序排列
  records.sort(function(a, b) {
    if (a.date > b.date) return -1;
    if (a.date < b.date) return 1;
    return 0;
  });

  // 计算统计
  var totalHours = 0;
  var totalSessions = records.length;
  for (var i = 0; i < records.length; i++) {
    totalHours += calcDuration(records[i].start, records[i].end);
  }
  totalHours = Math.round(totalHours * 100) / 100;

  var gradeSubject = [student.grade, student.subject].filter(Boolean).join(' ');

  var html = '';

  // 学生信息卡片
  html += '<div class="content-card">';
  html += '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">';
  html += '<h3 style="margin:0;padding:0;border:none;">' + escapeHtml(student.name) + '</h3>';
  if (appState.isEditMode) {
    html += '<div style="display:flex;gap:6px;">';
    html += '<button class="btn btn-outline btn-sm" onclick="editStudent(\'' + student.id + '\')">&#x270F; 编辑信息</button>';
    html += '</div>';
  }
  html += '</div>';

  html += '<div class="student-info-grid" style="margin-top:12px;">';
  if (gradeSubject) {
    html += '<div class="info-item"><label>年级 / 科目</label><span>' + escapeHtml(gradeSubject) + '</span></div>';
  } else {
    html += '<div class="info-item"><label>年级 / 科目</label><span style="color:var(--gray-400)">未设置</span></div>';
  }
  if (student.address) {
    html += '<div class="info-item"><label>上课地址</label><span>' + escapeHtml(student.address) + '</span></div>';
  }
  html += '</div>';
  html += '</div>';

  // 添加记录表单（仅编辑模式）
  if (appState.isEditMode) {
    html += '<div class="content-card">';
    html += '<h3>添加上课记录</h3>';
    html += '<div class="record-form">';
    html += '<div class="form-group"><label>日期</label><input type="date" id="quickDate" value="' + getTodayStr() + '"></div>';
    html += '<div class="form-group"><label>开始时间</label><input type="time" id="quickStart" value="09:00" onchange="quickCalc()"></div>';
    html += '<div class="form-group"><label>结束时间</label><input type="time" id="quickEnd" value="10:00" onchange="quickCalc()"></div>';
    html += '<div class="form-group"><label>时长（小时）</label><input type="text" id="quickDuration" readonly style="background:var(--gray-100);max-width:100px;" value="1"></div>';
    html += '<div class="form-group"><label>备注</label><input type="text" id="quickNote" placeholder="如：复习全等三角形"></div>';
    html += '<div style="display:flex;align-items:end;"><button class="btn btn-primary" onclick="quickAddRecord()">添加</button></div>';
    html += '</div>';
    html += '</div>';
  }

  // 统计条
  html += '<div class="content-card">';
  html += '<h3>上课记录</h3>';
  html += '<div class="stats-bar">';
  html += '<div class="stat-item"><div class="stat-value">' + totalSessions + '</div><div class="stat-label">上课次数</div></div>';
  html += '<div class="stat-item"><div class="stat-value">' + totalHours + '</div><div class="stat-label">累计时长（小时）</div></div>';
  html += '</div>';

  // 记录表格
  if (records.length === 0) {
    html += '<div class="no-records">暂无上课记录</div>';
  } else {
    html += '<div style="overflow-x:auto;">';
    html += '<table class="records-table">';
    html += '<thead><tr>';
    html += '<th>日期</th><th>开始</th><th>结束</th><th>时长</th><th>备注</th>';
    if (appState.isEditMode) html += '<th>操作</th>';
    html += '</tr></thead><tbody>';

    for (var j = 0; j < records.length; j++) {
      var r = records[j];
      var dur = calcDuration(r.start, r.end);
      html += '<tr>';
      html += '<td>' + formatDate(r.date) + '</td>';
      html += '<td>' + escapeHtml(r.start) + '</td>';
      html += '<td>' + escapeHtml(r.end) + '</td>';
      html += '<td class="duration">' + dur + ' 小时</td>';
      html += '<td class="note-cell" title="' + escapeHtmlAttr(r.note || '') + '">' + escapeHtml(r.note || '-') + '</td>';
      if (appState.isEditMode) {
        html += '<td><div class="record-actions">';
        html += '<button class="btn btn-outline btn-sm" onclick="editRecord(\'' + r.id + '\')" title="编辑">&#x270F;</button>';
        html += '<button class="btn btn-danger btn-sm" onclick="confirmDeleteRecord(\'' + r.id + '\')" title="删除">&#x1F5D1;</button>';
        html += '</div></td>';
      }
      html += '</tr>';
    }

    html += '</tbody></table></div>';
  }

  html += '</div>';

  container.innerHTML = html;
}

/* ========== 选择学生 ========== */
function selectStudent(id) {
  appState.currentStudentId = id;
  renderSidebar();
  renderMainContent();
}

/* ========== 学生模态框 ========== */
function showStudentModal(id) {
  if (!appState.isEditMode) return;

  var idInput = document.getElementById('editStudentId');
  var title = document.getElementById('studentModalTitle');
  var btnDelete = document.getElementById('btnDeleteStudent');

  if (id) {
    // 编辑模式
    var student = findStudentById(id);
    if (!student) return;
    idInput.value = student.id;
    title.textContent = '编辑学生信息';
    btnDelete.style.display = '';
    document.getElementById('stuName').value = student.name || '';
    document.getElementById('stuGrade').value = student.grade || '';
    document.getElementById('stuSubject').value = student.subject || '';
    document.getElementById('stuAddress').value = student.address || '';
  } else {
    // 添加模式
    idInput.value = '';
    title.textContent = '添加学生';
    btnDelete.style.display = 'none';
    document.getElementById('stuName').value = '';
    document.getElementById('stuGrade').value = '';
    document.getElementById('stuSubject').value = '';
    document.getElementById('stuAddress').value = '';
  }

  document.getElementById('studentFormError').style.display = 'none';
  document.getElementById('studentModal').style.display = '';
  setTimeout(function() {
    document.getElementById('stuName').focus();
  }, 100);
}

function hideStudentModal() {
  document.getElementById('studentModal').style.display = 'none';
}

function editStudent(id) {
  showStudentModal(id);
}

function saveStudent() {
  var idInput = document.getElementById('editStudentId');
  var studentId = idInput.value;
  var name = document.getElementById('stuName').value.trim();
  var grade = document.getElementById('stuGrade').value.trim();
  var subject = document.getElementById('stuSubject').value.trim();
  var address = document.getElementById('stuAddress').value.trim();
  var errorEl = document.getElementById('studentFormError');

  if (!name) {
    errorEl.textContent = '请输入学生姓名';
    errorEl.style.display = 'block';
    return;
  }

  errorEl.style.display = 'none';

  if (studentId) {
    // 编辑已有学生
    var student = findStudentById(studentId);
    if (student) {
      student.name = name;
      student.grade = grade;
      student.subject = subject;
      student.address = address;
    }
  } else {
    // 新建学生
    var newStudent = {
      id: generateId(),
      name: name,
      grade: grade,
      subject: subject,
      address: address,
      records: []
    };
    appState.students.push(newStudent);
    // 自动选中新学生
    appState.currentStudentId = newStudent.id;
  }

  saveData();
  hideStudentModal();
  renderSidebar();
  renderMainContent();
}

function deleteCurrentStudent() {
  if (!appState.isEditMode) return;

  var studentId = document.getElementById('editStudentId').value;
  if (!studentId) return;

  var name = '';
  var student = findStudentById(studentId);
  if (student) name = student.name;

  if (!confirm('确定要删除学生"' + name + '"及其所有上课记录吗？此操作不可恢复！')) return;

  var idx = findStudentIndexById(studentId);
  if (idx >= 0) {
    appState.students.splice(idx, 1);
  }

  if (appState.currentStudentId === studentId) {
    appState.currentStudentId = appState.students.length > 0 ? appState.students[0].id : null;
  }

  saveData();
  hideStudentModal();
  renderSidebar();
  renderMainContent();
}

/* ========== 快速添加记录 ========== */
function getTodayStr() {
  var now = new Date();
  var y = now.getFullYear();
  var m = String(now.getMonth() + 1).padStart(2, '0');
  var d = String(now.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function quickCalc() {
  var start = document.getElementById('quickStart').value;
  var end = document.getElementById('quickEnd').value;
  var dur = calcDuration(start, end);
  document.getElementById('quickDuration').value = dur > 0 ? dur : '';
}

function quickAddRecord() {
  if (!appState.isEditMode || !appState.currentStudentId) return;

  var date = document.getElementById('quickDate').value;
  var start = document.getElementById('quickStart').value;
  var end = document.getElementById('quickEnd').value;
  var note = document.getElementById('quickNote').value.trim();

  if (!date) { alert('请选择日期'); return; }
  if (!start || !end) { alert('请选择开始和结束时间'); return; }
  if (start >= end) { alert('结束时间必须晚于开始时间'); return; }

  addRecordToStudent(appState.currentStudentId, date, start, end, note);

  // 清空备注
  document.getElementById('quickNote').value = '';
}

function addRecordToStudent(studentId, date, start, end, note) {
  var student = findStudentById(studentId);
  if (!student) return;

  if (!student.records) student.records = [];

  student.records.push({
    id: generateId(),
    date: date,
    start: start,
    end: end,
    note: note || ''
  });

  saveData();
  renderMainContent();
}

/* ========== 记录模态框（编辑） ========== */
function showRecordModal(recordId) {
  if (!appState.isEditMode || !appState.currentStudentId) return;

  var student = findStudentById(appState.currentStudentId);
  if (!student || !student.records) return;

  var record = null;
  if (recordId) {
    for (var i = 0; i < student.records.length; i++) {
      if (student.records[i].id === recordId) {
        record = student.records[i];
        break;
      }
    }
  }

  document.getElementById('editRecordId').value = recordId || '';
  document.getElementById('recordModalTitle').textContent = record ? '编辑上课记录' : '添加上课记录';
  document.getElementById('btnDeleteRecord').style.display = record ? '' : 'none';
  document.getElementById('recordFormError').style.display = 'none';

  document.getElementById('recDate').value = record ? record.date : getTodayStr();
  document.getElementById('recStart').value = record ? record.start : '09:00';
  document.getElementById('recEnd').value = record ? record.end : '10:00';
  document.getElementById('recNote').value = record ? (record.note || '') : '';

  autoCalcDuration();
  document.getElementById('recordModal').style.display = '';
  setTimeout(function() {
    document.getElementById('recDate').focus();
  }, 100);
}

function hideRecordModal() {
  document.getElementById('recordModal').style.display = 'none';
}

function editRecord(recordId) {
  showRecordModal(recordId);
}

function autoCalcDuration() {
  var start = document.getElementById('recStart').value;
  var end = document.getElementById('recEnd').value;
  var dur = calcDuration(start, end);
  document.getElementById('recDuration').value = dur > 0 ? dur : '';
}

function saveRecord() {
  if (!appState.isEditMode || !appState.currentStudentId) return;

  var recordId = document.getElementById('editRecordId').value;
  var date = document.getElementById('recDate').value;
  var start = document.getElementById('recStart').value;
  var end = document.getElementById('recEnd').value;
  var note = document.getElementById('recNote').value.trim();
  var errorEl = document.getElementById('recordFormError');

  if (!date) { errorEl.textContent = '请选择日期'; errorEl.style.display = 'block'; return; }
  if (!start || !end) { errorEl.textContent = '请选择开始和结束时间'; errorEl.style.display = 'block'; return; }
  if (start >= end) { errorEl.textContent = '结束时间必须晚于开始时间'; errorEl.style.display = 'block'; return; }

  errorEl.style.display = 'none';

  var student = findStudentById(appState.currentStudentId);
  if (!student) return;
  if (!student.records) student.records = [];

  if (recordId) {
    // 编辑已有记录
    for (var i = 0; i < student.records.length; i++) {
      if (student.records[i].id === recordId) {
        student.records[i].date = date;
        student.records[i].start = start;
        student.records[i].end = end;
        student.records[i].note = note;
        break;
      }
    }
  } else {
    // 新建
    student.records.push({
      id: generateId(),
      date: date,
      start: start,
      end: end,
      note: note
    });
  }

  saveData();
  hideRecordModal();
  renderMainContent();
}

function confirmDeleteRecord(recordId) {
  if (!appState.isEditMode) return;
  if (confirm('确定要删除这条上课记录吗？')) {
    deleteRecordById(recordId);
  }
}

function deleteRecord() {
  var recordId = document.getElementById('editRecordId').value;
  if (!recordId) return;
  if (!confirm('确定要删除这条上课记录吗？')) return;
  deleteRecordById(recordId);
  hideRecordModal();
}

function deleteRecordById(recordId) {
  if (!appState.currentStudentId) return;
  var student = findStudentById(appState.currentStudentId);
  if (!student || !student.records) return;

  for (var i = 0; i < student.records.length; i++) {
    if (student.records[i].id === recordId) {
      student.records.splice(i, 1);
      break;
    }
  }

  saveData();
  renderMainContent();
}

/* ========== 数据导出 / 导入 ========== */
function exportData() {
  var data = { students: appState.students };
  var json = JSON.stringify(data, null, 2);
  var blob = new Blob([json], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;

  var now = new Date();
  var timestamp = now.getFullYear() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') + '_' +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0');
  a.download = 'tutoring_backup_' + timestamp + '.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function importData(event) {
  if (!appState.isEditMode) {
    alert('请先登录编辑模式后再导入数据');
    event.target.value = '';
    return;
  }

  var file = event.target.files[0];
  if (!file) return;

  var reader = new FileReader();
  reader.onload = function(e) {
    try {
      var data = JSON.parse(e.target.result);
      if (!data.students || !Array.isArray(data.students)) {
        throw new Error('数据格式不正确');
      }

      if (!confirm('确定要从备份文件恢复数据吗？当前所有数据将被覆盖！')) {
        event.target.value = '';
        return;
      }

      // 确保每条学生记录都有 records 数组
      for (var i = 0; i < data.students.length; i++) {
        if (!data.students[i].records) data.students[i].records = [];
      }

      appState.students = data.students;
      appState.currentStudentId = appState.students.length > 0 ? appState.students[0].id : null;

      saveData();
      renderSidebar();
      renderMainContent();
      alert('数据恢复成功！共导入 ' + data.students.length + ' 名学生。');
    } catch (err) {
      alert('数据导入失败：' + err.message);
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

/* ========== HTML 转义 ========== */
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escapeHtmlAttr(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/* ========== 初始化 ========== */
function init() {
  loadData();

  // 默认选中第一个学生
  if (appState.students.length > 0) {
    appState.currentStudentId = appState.students[0].id;
  }

  // 确保编辑模式为 false（刷新后自动退出）
  appState.isEditMode = false;

  renderSidebar();
  renderMainContent();
  updateModeUI();
}

// 页面加载完成后初始化
window.addEventListener('DOMContentLoaded', init);
