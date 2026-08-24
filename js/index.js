// ========== 文件密码配置 ==========
// key: 文件路径（相对于根目录），value: 密码
// 如需修改密码，直接编辑下面的 PASSWORD_MAP 即可
// 不同文件使用不同密码
var PASSWORD_MAP = {
 
};

// ========== 文件夹与文件配置 ==========
// 如需添加新文件，在对应文件夹的 files 数组里添加即可
var FOLDERS = [
  {
    name: 'time-miggle',
    displayName: '家教上课时间记录',
    locked: true,
    icon: '&#x1F512;',
    files: [
      { name: 'test-miggle.html', displayName: '上课时间记录系统' }
    ]
  },
  {
    name: 'homework',
    displayName: '数学知识以及内容',
    locked: false,
    icon: '&#x1F4C2;',
    files: [
      { name: 'admin.html', displayName: '数学知识以及内容' }
    ]
  },
  {
    name: 'short-work',
    displayName: '短学期课程总结',
    locked: false,
    icon: '&#x1F4C2;',
    files: [
      { name: 'admin.html',displayName: '短学期课程总结'}
    ]
  },
  {
    name: 'CET-4-words',
    displayName: '英语单词背诵',
    locked: false,
    icon: "&#x1F4C2;",
    files: [
      {name: 'cet-4.html',displayName: '英语单词背诵'}
    ]
  },
  {
  name: 'CET-4-words',
  displayName: '英语单词背诵记录时间表',
  locked: false,
  icon: "&#x1F4C2;",
  files: [
    {name: 'work-time.html',displayName: '英语单词背诵'}
  ]
}
];

// ========== 当前操作的密码验证目标 ==========
var currentPasswordTargetFile = null;

function isFileLocked(folderName, fileName) {
  var path = folderName + '/' + fileName;
  return PASSWORD_MAP.hasOwnProperty(path);
}

function getFilePassword(folderName, fileName) {
  var path = folderName + '/' + fileName;
  return PASSWORD_MAP[path] || null;
}

function showPasswordModal(folderName, fileName) {
  currentPasswordTargetFile = { folder: folderName, file: fileName };
  document.getElementById('passwordTargetName').textContent = fileName;
  document.getElementById('passwordInput').value = '';
  document.getElementById('passwordError').style.display = 'none';
  document.getElementById('passwordModal').style.display = '';
  setTimeout(function() {
    document.getElementById('passwordInput').focus();
  }, 150);
}

function hidePasswordModal() {
  document.getElementById('passwordModal').style.display = 'none';
  currentPasswordTargetFile = null;
}

function verifyPassword() {
  if (!currentPasswordTargetFile) return;

  var input = document.getElementById('passwordInput').value;
  var correct = getFilePassword(currentPasswordTargetFile.folder, currentPasswordTargetFile.file);

  if (input === correct) {
    hidePasswordModal();
    openFile(currentPasswordTargetFile.folder, currentPasswordTargetFile.file);
  } else {
    document.getElementById('passwordError').style.display = 'block';
    document.getElementById('passwordInput').value = '';
    document.getElementById('passwordInput').focus();
    document.getElementById('passwordInput').style.borderColor = '#dc2626';
    setTimeout(function() {
      document.getElementById('passwordInput').style.borderColor = '';
    }, 2000);
  }
}

document.addEventListener('keydown', function(e) {
  if (e.key === 'Enter') {
    var modal = document.getElementById('passwordModal');
    if (modal.style.display !== 'none') {
      verifyPassword();
    }
  }
});

function handleFileClick(folderName, fileName) {
  if (isFileLocked(folderName, fileName)) {
    showPasswordModal(folderName, fileName);
  } else {
    openFile(folderName, fileName);
  }
}

function openFile(folderName, fileName) {
  window.location.href = folderName + '/' + fileName;
}

function renderMain() {
  var container = document.getElementById('main');
  var html = '';

  for (var i = 0; i < FOLDERS.length; i++) {
    var folder = FOLDERS[i];
    html += '<div class="folder-card">';
    html += '<div class="folder-header">';
    html += '<div class="folder-icon ' + (folder.locked ? 'locked' : 'open') + '">' + folder.icon + '</div>';
    html += '<div class="folder-info">';
    html += '<h2>' + escapeHtml(folder.displayName) + '</h2>';
    html += '<span>' + folder.files.length + ' 个文件</span>';
    html += '</div>';
    if (folder.locked) {
      html += '<span class="lock-badge">&#x1F512; 密码保护</span>';
    }
    html += '</div>';

    html += '<div class="file-list">';
    if (folder.files.length === 0) {
      html += '<div class="empty-hint">暂无文件</div>';
    } else {
      for (var j = 0; j < folder.files.length; j++) {
        var file = folder.files[j];
        var locked = isFileLocked(folder.name, file.name);
        html += '<div class="file-item" onclick="handleFileClick(\'' +
          escapeJs(folder.name) + '\', \'' + escapeJs(file.name) + '\')">';
        html += '<div class="file-icon">' + (locked ? '&#x1F512;' : '&#x1F4C4;') + '</div>';
        html += '<div class="file-name">' + escapeHtml(file.displayName) + '</div>';
        if (locked) {
          html += '<span class="file-lock">&#x1F512; 需密码</span>';
        }
        html += '</div>';
      }
    }
    html += '</div>';
    html += '</div>';
  }

  container.innerHTML = html;
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function escapeJs(str) {
  if (!str) return '';
  return str.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

window.addEventListener('DOMContentLoaded', function() {
  renderMain();
});
