// 全局变量
let currentSettings = {
    // 输出设置
    statusFilename: '',
    openOverdueFilename: '',
    trackingOverdueFilename: '',
    outputDir: 'output',
    
    // 单项目问题单统计
    singleProjectColors: {
        open: '#FF0000',
        tracking: '#FFFF00',
        closed: '#808080'
    },
    singleProjectPieTitle: '',
    singleProjectBarTitle: '',
    
    // 问题单状态统计
    statusColors: {
        open: '#FF0000',
        tracking: '#FFFF00',
        closed: '#808080'
    },
    statusChartTitle: '',
    
    // open问题单超期统计
    openThresholds: [7, 15, 30],
    openColors: ['#FFFF00', '#FFA500', '#FF0000'],
    openChartTitle: '',
    
    // tracking问题单超期统计
    trackingThresholds: [7, 15, 30],
    trackingColors: ['#FFFF00', '#FFA500', '#FF0000'],
    trackingChartTitle: '',
    
    // 问题关闭率
    closureRateCustomSuffix: '',
    closureRateColors: {
        open: '#FF0000',
        tracking: '#FFFF00',
        closed: '#808080'
    }
};

// 默认设置
const DEFAULT_SETTINGS = {
    statusFilename: '',
    openOverdueFilename: '',
    trackingOverdueFilename: '',
    outputDir: 'output',
    
    singleProjectColors: {
        open: '#FF0000',
        tracking: '#FFFF00',
        closed: '#808080'
    },
    singleProjectPieTitle: '',
    singleProjectBarTitle: '',
    
    statusColors: {
        open: '#FF0000',
        tracking: '#FFFF00',
        closed: '#808080'
    },
    statusChartTitle: '',
    
    openThresholds: [7, 15, 30],
    openColors: ['#FFFF00', '#FFA500', '#FF0000'],
    openChartTitle: '',
    
    trackingThresholds: [7, 15, 30],
    trackingColors: ['#FFFF00', '#FFA500', '#FF0000'],
    trackingChartTitle: '',
    
    closureRateCustomSuffix: '',
    closureRateColors: {
        open: '#FF0000',
        tracking: '#FFFF00',
        closed: '#808080'
    }
};

const DEFAULT_COLOR_PALETTE_GROUPS = [
    {
        name: '灰阶',
        colors: ['#FFFFFF', '#F2F2F2', '#D9D9D9', '#BFBFBF', '#808080', '#595959', '#404040', '#000000']
    },
    {
        name: '标准色',
        colors: ['#C00000', '#FF0000', '#FFC000', '#FFFF00', '#92D050', '#00B050', '#00B0F0', '#0070C0', '#7030A0']
    },
    {
        name: '浅色',
        colors: ['#F4CCCC', '#FCE5CD', '#FFF2CC', '#D9EAD3', '#D0E0E3', '#CFE2F3', '#D9D2E9', '#EADCF8', '#FCE4D6']
    },
    {
        name: '深色',
        colors: ['#990000', '#E06666', '#F6B26B', '#FFD966', '#93C47D', '#76A5AF', '#6FA8DC', '#8E7CC3', '#C27BA0']
    }
];

const BUILTIN_COLOR_SCHEMES = {
    status: [
        {
            name: '默认配色一',
            colors: ['#F58726', '#F0C000', '#DCDFE4']
        },
        {
            name: '默认配色二（当前默认）',
            colors: ['#FF0000', '#FFFF00', '#808080']
        }
    ],
    threshold: [
        {
            name: '默认配色',
            colors: ['#FFFF00', '#FFA500', '#FF0000']
        }
    ]
};

const CUSTOM_COLOR_SCHEME_KEYS = {
    status: 'issueToolStatusColorSchemes',
    threshold: 'issueToolThresholdColorSchemes'
};

const VERSION_NOTICE_KEY = 'issueToolHideV17Notice';

// 设置页面状态跟踪
let settingsModified = false;
let savedSettings = null;

// 全局数据存储
let globalData = null;
let globalDataKey = '';
let closureRateCharts = [];
let closureRateRenderToken = 0;

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    // 设置Chart.js全局配置，提高图表渲染清晰度
    Chart.defaults.devicePixelRatio = 2;  // 提高设备像素比，让图表更清晰
    
    initTabs();
    initSubTabs();
    initUpload();
    initButtons();
    loadSettings();
    renderThresholds();
    initColorPalettes();
    initColorSchemeControls();
    document.addEventListener('click', closeColorPalettes);
    loadFileList();
    addLog('系统已启动，准备就绪', 'info');
    initStickyLog();
    initVersionNotice();
});

// 标签页切换
function initTabs() {
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            const currentTab = document.querySelector('.tab-btn.active').dataset.tab;
            
            // 如果当前在设置页面且有未保存的修改，提示用户
            if (currentTab === 'settings' && settingsModified && tabName !== 'settings') {
                const confirmLeave = confirm('您有未保存的设置修改，确定要离开设置页面吗？\n\n点击"确定"离开（修改将丢失）\n点击"取消"留在设置页面');
                
                if (!confirmLeave) {
                    return;
                }
                
                // 用户选择离开，恢复之前保存的设置
                if (savedSettings) {
                    currentSettings = JSON.parse(JSON.stringify(savedSettings));
                    renderThresholds();
                    loadSettings();
                }
                settingsModified = false;
            }
            
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(`${tabName}-tab`).classList.add('active');
            
            if (tabName === 'visualization') {
                loadVisualization();
            }
            
            // 切换到文件上传页面时，重新初始化粘性定位
            if (tabName === 'upload') {
                setTimeout(() => {
                    initStickyLog();
                }, 100);
            }
        });
    });
}

// 子标签页切换
function initSubTabs() {
    const subTabBtns = document.querySelectorAll('.sub-tab-btn');
    
    subTabBtns.forEach(btn => {
        btn.addEventListener('click', (event) => {
            event.preventDefault();
            const subtabName = btn.dataset.subtab;
            const parentTab = btn.closest('.tab-content');
            const restoreScroll = preserveCurrentScroll(parentTab);
            
            // 只在当前父标签页内切换子标签
            const siblingBtns = parentTab.querySelectorAll('.sub-tab-btn');
            const siblingContents = parentTab.querySelectorAll('.sub-tab-content');
            
            siblingBtns.forEach(b => b.classList.remove('active'));
            siblingContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(subtabName).classList.add('active');
            
            // 如果是数据可视化子标签，加载对应的图表
            if (subtabName.startsWith('viz-')) {
                if (renderCachedVisualizationSubTab()) {
                    restoreScroll();
                } else {
                    loadVisualization({ preserveScroll: true, scrollContainer: parentTab })
                        .finally(restoreScroll);
                }
            } else {
                restoreScroll();
            }
        });
    });
    
    // 为设置页面的保存和重置按钮绑定事件（因为现在有多个）
    document.querySelectorAll('.save-settings-btn').forEach(btn => {
        btn.addEventListener('click', saveSettings);
    });
    
    document.querySelectorAll('.reset-all-settings-btn').forEach(btn => {
        btn.addEventListener('click', resetAllSettings);
    });
}

function activateMainTab(tabName, options = {}) {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });

    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    const targetTab = document.getElementById(`${tabName}-tab`);
    if (targetTab) {
        targetTab.classList.add('active');
    }

    if (tabName === 'visualization' && options.loadVisualization !== false) {
        loadVisualization();
    }

    if (tabName === 'upload') {
        setTimeout(() => {
            initStickyLog();
        }, 100);
    }
}

function activateSubTab(subtabName, options = {}) {
    const targetContent = document.getElementById(subtabName);
    if (!targetContent) {
        return;
    }

    const parentTab = targetContent.closest('.tab-content');
    const shouldPreserveScroll = options.preserveScroll !== false;
    const restoreScroll = shouldPreserveScroll
        ? preserveCurrentScroll(parentTab)
        : () => {};
    parentTab.querySelectorAll('.sub-tab-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.subtab === subtabName);
    });
    parentTab.querySelectorAll('.sub-tab-content').forEach(content => {
        content.classList.toggle('active', content.id === subtabName);
    });

    if (subtabName.startsWith('viz-')) {
        if (renderCachedVisualizationSubTab()) {
            restoreScroll();
        } else {
            loadVisualization({ preserveScroll: shouldPreserveScroll, scrollContainer: parentTab })
                .finally(restoreScroll);
        }
    } else {
        restoreScroll();
    }
}

function goToSubTab(tabName, subtabName) {
    const currentTabBtn = document.querySelector('.tab-btn.active');
    const currentTab = currentTabBtn ? currentTabBtn.dataset.tab : '';

    if (currentTab === 'settings' && settingsModified && tabName !== 'settings') {
        const confirmLeave = confirm('您有未保存的设置修改，确定要离开设置页面吗？\n\n点击"确定"离开（修改将丢失）\n点击"取消"留在设置页面');

        if (!confirmLeave) {
            return;
        }

        if (savedSettings) {
            currentSettings = JSON.parse(JSON.stringify(savedSettings));
            renderThresholds();
            loadSettings();
        }
        settingsModified = false;
    }

    activateMainTab(tabName, { loadVisualization: false });
    activateSubTab(subtabName, { preserveScroll: false });
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// 初始化操作日志的粘性定位
function initStickyLog() {
    const uploadRight = document.querySelector('.upload-right');
    if (!uploadRight) {
        return;
    }

    uploadRight.classList.remove('sticky');
    uploadRight.style.width = '';
    uploadRight.style.left = '';
}

function initVersionNotice() {
    const overlay = document.getElementById('version-modal-overlay');
    const closeBtn = document.getElementById('version-modal-close');
    const okBtn = document.getElementById('version-modal-ok');
    const dontShowCheckbox = document.getElementById('version-modal-dont-show');

    if (!overlay || localStorage.getItem(VERSION_NOTICE_KEY) === 'true') {
        return;
    }

    function closeNotice() {
        if (dontShowCheckbox && dontShowCheckbox.checked) {
            localStorage.setItem(VERSION_NOTICE_KEY, 'true');
        }
        overlay.classList.remove('show');
        overlay.setAttribute('aria-hidden', 'true');
    }

    setTimeout(() => {
        overlay.classList.add('show');
        overlay.setAttribute('aria-hidden', 'false');
    }, 300);

    if (closeBtn) {
        closeBtn.addEventListener('click', closeNotice);
    }
    if (okBtn) {
        okBtn.addEventListener('click', closeNotice);
    }
    overlay.addEventListener('click', event => {
        if (event.target === overlay) {
            closeNotice();
        }
    });
}

// 初始化文件上传
function initUpload() {
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('file-input');
    const folderInput = document.getElementById('folder-input');
    const selectFileBtn = document.getElementById('select-file-btn');
    const selectFolderBtn = document.getElementById('select-folder-btn');
    
    selectFileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        fileInput.click();
    });
    
    selectFolderBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        folderInput.click();
    });
    
    fileInput.addEventListener('change', () => {
        handleFileSelection(fileInput.files);
        fileInput.value = '';
    });
    
    folderInput.addEventListener('change', () => {
        handleFileSelection(folderInput.files);
        folderInput.value = '';
    });
    
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        uploadArea.classList.add('drag-over');
    });
    
    uploadArea.addEventListener('dragleave', (e) => {
        e.preventDefault();
        e.stopPropagation();
        uploadArea.classList.remove('drag-over');
    });
    
    uploadArea.addEventListener('drop', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        uploadArea.classList.remove('drag-over');
        
        const items = e.dataTransfer.items;
        const files = [];
        
        if (items) {
            console.log(`拖拽了 ${items.length} 个项目`);
            
            // 使用 Promise.all 并行处理所有拖拽项
            const promises = [];
            for (let i = 0; i < items.length; i++) {
                const item = items[i].webkitGetAsEntry();
                if (item) {
                    console.log(`处理项目 ${i + 1}: ${item.name}, 是文件: ${item.isFile}`);
                    promises.push(traverseFileTree(item, files));
                }
            }
            
            // 等待所有文件处理完成
            await Promise.all(promises);
            
            console.log(`处理完成，共收集到 ${files.length} 个文件`);
            
            if (files.length > 0) {
                handleFileSelection(files);
            }
        } else {
            handleFileSelection(e.dataTransfer.files);
        }
    });
}

async function traverseFileTree(item, files) {
    return new Promise((resolve) => {
        if (item.isFile) {
            item.file((file) => {
                console.log(`读取文件: ${file.name}`);
                if (file.name.toLowerCase().endsWith('.xlsx')) {
                    files.push(file);
                    console.log(`添加文件: ${file.name}, 当前文件数: ${files.length}`);
                }
                resolve();
            }, (error) => {
                console.error('Error reading file:', error);
                resolve();
            });
        } else if (item.isDirectory) {
            const dirReader = item.createReader();
            dirReader.readEntries(async (entries) => {
                console.log(`目录 ${item.name} 包含 ${entries.length} 个项目`);
                // 使用 Promise.all 确保所有文件都处理完成
                await Promise.all(entries.map(entry => traverseFileTree(entry, files)));
                resolve();
            }, (error) => {
                console.error('Error reading directory:', error);
                resolve();
            });
        } else {
            resolve();
        }
    });
}

async function handleFileSelection(fileList) {
    const excelFiles = Array.from(fileList).filter(file => 
        file.name.toLowerCase().endsWith('.xlsx')
    );
    
    if (excelFiles.length === 0) {
        addLog('未找到Excel文件（.xlsx格式）', 'error');
        return;
    }
    
    addLog(`开始上传 ${excelFiles.length} 个Excel文件...`, 'info');
    
    const formData = new FormData();
    excelFiles.forEach(file => {
        formData.append('files[]', file);
    });
    
    try {
        const response = await fetch('/upload', {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.success) {
            data.results.forEach(result => {
                if (result.success) {
                    addLog(`✓ ${result.filename}: ${result.message}`, 'success');
                    (result.warnings || []).forEach(warning => {
                        addLog(`⚠ ${result.filename}: ${warning}`, 'warning');
                    });
                } else {
                    addLog(`✗ ${result.filename}: ${result.message}`, 'error');
                }
            });
            
            loadFileList();
        } else {
            addLog(`上传失败: ${data.message}`, 'error');
        }
    } catch (error) {
        addLog(`上传出错: ${error.message}`, 'error');
    }
}

// 初始化按钮事件
function initButtons() {
    document.getElementById('generate-status-btn').addEventListener('click', generateStatusReport);
    document.getElementById('generate-overdue-btn').addEventListener('click', generateOverdueReport);
    document.getElementById('clear-all-btn').addEventListener('click', clearAllFiles);
    
    // open阈值按钮
    document.getElementById('add-open-threshold-btn').addEventListener('click', () => addThreshold('open'));
    document.getElementById('reset-open-threshold-btn').addEventListener('click', () => resetThresholds('open'));
    
    // tracking阈值按钮
    document.getElementById('add-tracking-threshold-btn').addEventListener('click', () => addThreshold('tracking'));
    document.getElementById('reset-tracking-threshold-btn').addEventListener('click', () => resetThresholds('tracking'));
    
    // 板块重置按钮
    document.getElementById('reset-output-btn').addEventListener('click', resetOutputSettings);
    document.getElementById('reset-single-project-btn').addEventListener('click', resetSingleProjectSettings);
    document.getElementById('reset-status-btn').addEventListener('click', resetStatusSettings);
    document.getElementById('reset-open-section-btn').addEventListener('click', resetOpenSectionSettings);
    document.getElementById('reset-tracking-section-btn').addEventListener('click', resetTrackingSectionSettings);
    
    // 项目选择器
    document.getElementById('project-selector').addEventListener('change', (e) => {
        renderSingleProjectStats(e.target.value);
    });
    
    // 问题关闭率项目选择器
    document.getElementById('closure-rate-project-selector').addEventListener('change', (e) => {
        renderClosureRateStats(e.target.value);
    });
    
    // 问题关闭率重置按钮
    document.getElementById('reset-closure-rate-btn').addEventListener('click', resetClosureRateSettings);
}

// 生成状态统计报告
async function generateStatusReport() {
    const filename = currentSettings.statusFilename || '';
    const outputDir = currentSettings.outputDir || 'output';
    const chartTitle = currentSettings.statusChartTitle || '';
    
    addLog('正在生成状态统计报告...', 'info');
    
    try {
        const response = await fetch('/generate_status_report', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                filename: filename,
                output_dir: outputDir,
                chart_title: chartTitle,
                colors: currentSettings.statusColors
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            addLog(`✓ ${data.message}`, 'success');
            addLog(`文件路径: ${data.filepath}`, 'info');
        } else {
            addLog(`✗ ${data.message}`, 'error');
        }
    } catch (error) {
        addLog(`生成报告出错: ${error.message}`, 'error');
    }
}

// 生成超期统计报告
async function generateOverdueReport() {
    const openFilename = currentSettings.openOverdueFilename || '';
    const trackingFilename = currentSettings.trackingOverdueFilename || '';
    const outputDir = currentSettings.outputDir || 'output';
    const openChartTitle = currentSettings.openChartTitle || '';
    const trackingChartTitle = currentSettings.trackingChartTitle || '';
    
    addLog('正在生成超期统计报告...', 'info');
    
    try {
        const response = await fetch('/generate_overdue_report', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                open_filename: openFilename,
                tracking_filename: trackingFilename,
                output_dir: outputDir,
                open_thresholds: currentSettings.openThresholds,
                open_colors: currentSettings.openColors,
                open_chart_title: openChartTitle,
                tracking_thresholds: currentSettings.trackingThresholds,
                tracking_colors: currentSettings.trackingColors,
                tracking_chart_title: trackingChartTitle
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            addLog(`✓ ${data.message}`, 'success');
            addLog(`open问题单文件: ${data.open_filepath}`, 'info');
            addLog(`tracking问题单文件: ${data.tracking_filepath}`, 'info');
        } else {
            addLog(`✗ ${data.message}`, 'error');
        }
    } catch (error) {
        addLog(`生成报告出错: ${error.message}`, 'error');
    }
}

// 加载设置
function loadSettings() {
    const saved = localStorage.getItem('issueToolSettings');
    if (saved) {
        let loadedSettings = {};
        try {
            loadedSettings = JSON.parse(saved);
        } catch (error) {
            console.warn('已忽略损坏的设置缓存:', error);
            localStorage.removeItem('issueToolSettings');
        }
        
        currentSettings = {
            ...DEFAULT_SETTINGS,
            ...loadedSettings,
            singleProjectColors: {
                ...DEFAULT_SETTINGS.singleProjectColors,
                ...(loadedSettings.singleProjectColors || {})
            },
            statusColors: {
                ...DEFAULT_SETTINGS.statusColors,
                ...(loadedSettings.statusColors || {})
            },
            closureRateColors: {
                ...DEFAULT_SETTINGS.closureRateColors,
                ...(loadedSettings.closureRateColors || {})
            }
        };
        
        // 加载输出设置
        if (currentSettings.statusFilename) {
            document.getElementById('status-filename').value = currentSettings.statusFilename;
        }
        if (currentSettings.openOverdueFilename) {
            document.getElementById('open-overdue-filename').value = currentSettings.openOverdueFilename;
        }
        if (currentSettings.trackingOverdueFilename) {
            document.getElementById('tracking-overdue-filename').value = currentSettings.trackingOverdueFilename;
        }
        if (currentSettings.outputDir) {
            document.getElementById('output-dir').value = currentSettings.outputDir;
        }
        
        // 加载单项目问题单统计设置
        if (currentSettings.singleProjectColors) {
            document.getElementById('single-open-color').value = currentSettings.singleProjectColors.open;
            document.getElementById('single-tracking-color').value = currentSettings.singleProjectColors.tracking;
            document.getElementById('single-closed-color').value = currentSettings.singleProjectColors.closed;
        }
        if (currentSettings.singleProjectPieTitle) {
            document.getElementById('single-pie-title').value = currentSettings.singleProjectPieTitle;
        }
        if (currentSettings.singleProjectBarTitle) {
            document.getElementById('single-bar-title').value = currentSettings.singleProjectBarTitle;
        }
        
        // 加载问题单状态统计设置
        if (currentSettings.statusColors) {
            document.getElementById('status-open-color').value = currentSettings.statusColors.open;
            document.getElementById('status-tracking-color').value = currentSettings.statusColors.tracking;
            document.getElementById('status-closed-color').value = currentSettings.statusColors.closed;
        }
        if (currentSettings.statusChartTitle) {
            document.getElementById('status-chart-title').value = currentSettings.statusChartTitle;
        }
        
        // 加载open问题单超期统计设置
        if (currentSettings.openChartTitle) {
            document.getElementById('open-chart-title').value = currentSettings.openChartTitle;
        }
        
        // 加载tracking问题单超期统计设置
        if (currentSettings.trackingChartTitle) {
            document.getElementById('tracking-chart-title').value = currentSettings.trackingChartTitle;
        }
        
        // 加载问题关闭率设置
        if (currentSettings.closureRateCustomSuffix) {
            document.getElementById('closure-rate-custom-suffix').value = currentSettings.closureRateCustomSuffix;
        }
        if (currentSettings.closureRateColors) {
            document.getElementById('closure-rate-open-color').value = currentSettings.closureRateColors.open;
            document.getElementById('closure-rate-tracking-color').value = currentSettings.closureRateColors.tracking;
            document.getElementById('closure-rate-closed-color').value = currentSettings.closureRateColors.closed;
        }
    }
    
    savedSettings = JSON.parse(JSON.stringify(currentSettings));
    settingsModified = false;
    
    initSettingsChangeListeners();
    initColorPalettes();
    initColorSchemeControls();
}

// 渲染阈值设置
function renderThresholds() {
    renderThresholdGroup('open', currentSettings.openThresholds, currentSettings.openColors);
    renderThresholdGroup('tracking', currentSettings.trackingThresholds, currentSettings.trackingColors);
}

function renderThresholdGroup(type, thresholds, colors) {
    const container = document.getElementById(`${type}-threshold-group`);
    container.innerHTML = '';
    
    thresholds.forEach((threshold, index) => {
        const item = document.createElement('div');
        item.className = 'threshold-item';
        item.innerHTML = `
            <label>阈值${index + 1}（天）：</label>
            <input type="number" class="threshold-value" data-type="${type}" data-index="${index}" value="${threshold}" min="1">
            <label>颜色：</label>
            <input type="color" class="threshold-color" data-type="${type}" data-index="${index}" value="${colors[index]}">
            <button class="btn btn-danger btn-small delete-threshold-btn" data-type="${type}" data-index="${index}">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
                删除
            </button>
        `;
        container.appendChild(item);
    });
    
    // 只为当前容器内的删除按钮绑定事件
    container.querySelectorAll('.delete-threshold-btn').forEach(btn => {
        btn.addEventListener('click', () => deleteThreshold(btn.dataset.type, parseInt(btn.dataset.index)));
    });
    
    const addBtn = document.getElementById(`add-${type}-threshold-btn`);
    if (thresholds.length >= 3) {
        addBtn.disabled = true;
        addBtn.style.opacity = '0.5';
        addBtn.style.cursor = 'not-allowed';
    } else {
        addBtn.disabled = false;
        addBtn.style.opacity = '1';
        addBtn.style.cursor = 'pointer';
    }
    
    bindThresholdChangeListeners();
    initColorPalettes(container);
    initColorSchemeControls();
}

// 添加阈值
function addThreshold(type) {
    const thresholds = type === 'open' ? currentSettings.openThresholds : currentSettings.trackingThresholds;
    const colors = type === 'open' ? currentSettings.openColors : currentSettings.trackingColors;
    
    if (thresholds.length >= 3) {
        addLog('✗ 最多只能设置3个阈值', 'error');
        return;
    }
    
    const lastThreshold = thresholds[thresholds.length - 1] || 0;
    const newThreshold = lastThreshold + 7;
    
    const defaultColors = ['#FFFF00', '#FFA500', '#FF0000'];
    const newColor = defaultColors[thresholds.length % 3];
    
    thresholds.push(newThreshold);
    colors.push(newColor);
    
    renderThresholds();
    markSettingsAsModified();
    addLog(`✓ 已添加${type}阈值${thresholds.length}`, 'success');
}

// 删除阈值
function deleteThreshold(type, index) {
    const thresholds = type === 'open' ? currentSettings.openThresholds : currentSettings.trackingThresholds;
    const colors = type === 'open' ? currentSettings.openColors : currentSettings.trackingColors;
    
    if (thresholds.length <= 1) {
        addLog('✗ 至少需要保留1个阈值', 'error');
        return;
    }
    
    thresholds.splice(index, 1);
    colors.splice(index, 1);
    
    renderThresholds();
    markSettingsAsModified();
    addLog(`✓ 已删除${type}阈值${index + 1}`, 'success');
}

// 重置阈值
function resetThresholds(type) {
    if (!confirm(`确定要重置${type}阈值为默认设置吗？`)) {
        return;
    }
    
    if (type === 'open') {
        currentSettings.openThresholds = [...DEFAULT_SETTINGS.openThresholds];
        currentSettings.openColors = [...DEFAULT_SETTINGS.openColors];
    } else {
        currentSettings.trackingThresholds = [...DEFAULT_SETTINGS.trackingThresholds];
        currentSettings.trackingColors = [...DEFAULT_SETTINGS.trackingColors];
    }
    
    renderThresholds();
    markSettingsAsModified();
    addLog(`✓ 已重置${type}阈值为默认设置`, 'success');
}

// 保存设置
function saveSettings() {
    const openThresholds = [];
    const openColors = [];
    const trackingThresholds = [];
    const trackingColors = [];
    
    document.querySelectorAll('.threshold-value[data-type="open"]').forEach((input, index) => {
        const threshold = parseInt(input.value);
        const color = document.querySelectorAll('.threshold-color[data-type="open"]')[index].value;
        
        if (threshold > 0) {
            openThresholds.push(threshold);
            openColors.push(color);
        }
    });
    
    document.querySelectorAll('.threshold-value[data-type="tracking"]').forEach((input, index) => {
        const threshold = parseInt(input.value);
        const color = document.querySelectorAll('.threshold-color[data-type="tracking"]')[index].value;
        
        if (threshold > 0) {
            trackingThresholds.push(threshold);
            trackingColors.push(color);
        }
    });
    
    if (openThresholds.length === 0 || trackingThresholds.length === 0) {
        addLog('✗ 至少需要设置1个阈值', 'error');
        return;
    }
    
    for (let i = 1; i < openThresholds.length; i++) {
        if (openThresholds[i] <= openThresholds[i-1]) {
            addLog('✗ open阈值必须按升序排列', 'error');
            return;
        }
    }
    
    for (let i = 1; i < trackingThresholds.length; i++) {
        if (trackingThresholds[i] <= trackingThresholds[i-1]) {
            addLog('✗ tracking阈值必须按升序排列', 'error');
            return;
        }
    }
    
    // 收集输出设置
    currentSettings.statusFilename = document.getElementById('status-filename').value.trim();
    currentSettings.openOverdueFilename = document.getElementById('open-overdue-filename').value.trim();
    currentSettings.trackingOverdueFilename = document.getElementById('tracking-overdue-filename').value.trim();
    currentSettings.outputDir = document.getElementById('output-dir').value.trim();
    
    // 收集单项目问题单统计设置
    currentSettings.singleProjectColors = {
        open: document.getElementById('single-open-color').value,
        tracking: document.getElementById('single-tracking-color').value,
        closed: document.getElementById('single-closed-color').value
    };
    currentSettings.singleProjectPieTitle = document.getElementById('single-pie-title').value.trim();
    currentSettings.singleProjectBarTitle = document.getElementById('single-bar-title').value.trim();
    
    // 收集问题单状态统计设置
    currentSettings.statusColors = {
        open: document.getElementById('status-open-color').value,
        tracking: document.getElementById('status-tracking-color').value,
        closed: document.getElementById('status-closed-color').value
    };
    currentSettings.statusChartTitle = document.getElementById('status-chart-title').value.trim();
    
    // 收集open问题单超期统计设置
    currentSettings.openThresholds = openThresholds;
    currentSettings.openColors = openColors;
    currentSettings.openChartTitle = document.getElementById('open-chart-title').value.trim();
    
    // 收集tracking问题单超期统计设置
    currentSettings.trackingThresholds = trackingThresholds;
    currentSettings.trackingColors = trackingColors;
    currentSettings.trackingChartTitle = document.getElementById('tracking-chart-title').value.trim();
    
    // 收集问题关闭率设置
    currentSettings.closureRateCustomSuffix = document.getElementById('closure-rate-custom-suffix').value.trim();
    currentSettings.closureRateColors = {
        open: document.getElementById('closure-rate-open-color').value,
        tracking: document.getElementById('closure-rate-tracking-color').value,
        closed: document.getElementById('closure-rate-closed-color').value
    };
    
    localStorage.setItem('issueToolSettings', JSON.stringify(currentSettings));
    
    savedSettings = JSON.parse(JSON.stringify(currentSettings));
    settingsModified = false;
    
    // 显示保存成功提示
    showSaveSuccessToast();
    addLog('✓ 所有设置已保存', 'success');
}

// 显示保存成功提示框
function showSaveSuccessToast() {
    // 创建提示框
    const toast = document.createElement('div');
    toast.className = 'save-success-toast';
    toast.textContent = '保存成功';
    toast.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 20px 40px;
        border-radius: 10px;
        font-size: 18px;
        font-weight: bold;
        box-shadow: 0 10px 40px rgba(0, 0, 0, 0.3);
        z-index: 10000;
        animation: fadeInOut 3s ease-in-out;
    `;
    
    // 添加动画样式
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeInOut {
            0% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
            15% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            85% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
            100% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
        }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(toast);
    
    // 3秒后自动移除
    setTimeout(() => {
        document.body.removeChild(toast);
    }, 3000);
}

// 初始化设置变化监听器
function initSettingsChangeListeners() {
    // 输出设置
    const statusFilenameInput = document.getElementById('status-filename');
    const openOverdueFilenameInput = document.getElementById('open-overdue-filename');
    const trackingOverdueFilenameInput = document.getElementById('tracking-overdue-filename');
    const outputDirInput = document.getElementById('output-dir');
    
    if (statusFilenameInput) statusFilenameInput.addEventListener('input', markSettingsAsModified);
    if (openOverdueFilenameInput) openOverdueFilenameInput.addEventListener('input', markSettingsAsModified);
    if (trackingOverdueFilenameInput) trackingOverdueFilenameInput.addEventListener('input', markSettingsAsModified);
    if (outputDirInput) outputDirInput.addEventListener('input', markSettingsAsModified);
    
    // 单项目问题单统计设置
    const singleOpenColorInput = document.getElementById('single-open-color');
    const singleTrackingColorInput = document.getElementById('single-tracking-color');
    const singleClosedColorInput = document.getElementById('single-closed-color');
    const singlePieTitleInput = document.getElementById('single-pie-title');
    const singleBarTitleInput = document.getElementById('single-bar-title');
    
    if (singleOpenColorInput) singleOpenColorInput.addEventListener('change', markSettingsAsModified);
    if (singleTrackingColorInput) singleTrackingColorInput.addEventListener('change', markSettingsAsModified);
    if (singleClosedColorInput) singleClosedColorInput.addEventListener('change', markSettingsAsModified);
    if (singlePieTitleInput) singlePieTitleInput.addEventListener('input', markSettingsAsModified);
    if (singleBarTitleInput) singleBarTitleInput.addEventListener('input', markSettingsAsModified);
    
    // 问题单状态统计设置
    const statusOpenColorInput = document.getElementById('status-open-color');
    const statusTrackingColorInput = document.getElementById('status-tracking-color');
    const statusClosedColorInput = document.getElementById('status-closed-color');
    const statusChartTitleInput = document.getElementById('status-chart-title');
    
    if (statusOpenColorInput) statusOpenColorInput.addEventListener('change', markSettingsAsModified);
    if (statusTrackingColorInput) statusTrackingColorInput.addEventListener('change', markSettingsAsModified);
    if (statusClosedColorInput) statusClosedColorInput.addEventListener('change', markSettingsAsModified);
    if (statusChartTitleInput) statusChartTitleInput.addEventListener('input', markSettingsAsModified);
    
    // open问题单超期统计设置
    const openChartTitleInput = document.getElementById('open-chart-title');
    if (openChartTitleInput) openChartTitleInput.addEventListener('input', markSettingsAsModified);
    
    // tracking问题单超期统计设置
    const trackingChartTitleInput = document.getElementById('tracking-chart-title');
    if (trackingChartTitleInput) trackingChartTitleInput.addEventListener('input', markSettingsAsModified);
    
    // 问题关闭率设置
    const closureRateCustomSuffixInput = document.getElementById('closure-rate-custom-suffix');
    const closureRateOpenColorInput = document.getElementById('closure-rate-open-color');
    const closureRateTrackingColorInput = document.getElementById('closure-rate-tracking-color');
    const closureRateClosedColorInput = document.getElementById('closure-rate-closed-color');
    
    if (closureRateCustomSuffixInput) closureRateCustomSuffixInput.addEventListener('input', markSettingsAsModified);
    if (closureRateOpenColorInput) closureRateOpenColorInput.addEventListener('change', markSettingsAsModified);
    if (closureRateTrackingColorInput) closureRateTrackingColorInput.addEventListener('change', markSettingsAsModified);
    if (closureRateClosedColorInput) closureRateClosedColorInput.addEventListener('change', markSettingsAsModified);
}

function bindThresholdChangeListeners() {
    document.querySelectorAll('.threshold-value').forEach(input => {
        input.addEventListener('input', markSettingsAsModified);
    });
    
    document.querySelectorAll('.threshold-color').forEach(input => {
        input.addEventListener('change', markSettingsAsModified);
    });
}

function initColorPalettes(root = document) {
    root.querySelectorAll('input[type="color"]').forEach(input => {
        if (input.dataset.paletteInitialized === 'true') {
            updateColorPaletteState(input);
            return;
        }

        input.dataset.paletteInitialized = 'true';

        const palette = document.createElement('div');
        palette.className = 'color-palette';
        palette.setAttribute('aria-label', '默认色板');

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'color-palette-trigger';
        trigger.textContent = '默认色板';
        trigger.setAttribute('aria-haspopup', 'true');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.addEventListener('click', (event) => {
            event.stopPropagation();
            const shouldOpen = !palette.classList.contains('open');
            closeColorPalettes();
            if (shouldOpen) {
                positionColorPalette(palette);
            }
            palette.classList.toggle('open', shouldOpen);
            trigger.setAttribute('aria-expanded', String(shouldOpen));
        });
        palette.appendChild(trigger);

        const panel = document.createElement('div');
        panel.className = 'color-palette-panel';
        panel.addEventListener('click', event => event.stopPropagation());

        DEFAULT_COLOR_PALETTE_GROUPS.forEach(group => {
            const groupEl = document.createElement('div');
            groupEl.className = 'color-palette-group';

            const label = document.createElement('div');
            label.className = 'color-palette-group-label';
            label.textContent = group.name;
            groupEl.appendChild(label);

            const swatches = document.createElement('div');
            swatches.className = 'color-palette-swatches';

            group.colors.forEach(color => {
                const swatch = document.createElement('button');
                swatch.type = 'button';
                swatch.className = 'color-swatch';
                swatch.dataset.color = color;
                swatch.style.backgroundColor = color;
                swatch.title = color;
                swatch.setAttribute('aria-label', `选择颜色 ${color}`);
                swatch.addEventListener('click', () => {
                    input.value = color;
                    input.dispatchEvent(new Event('input', { bubbles: true }));
                    input.dispatchEvent(new Event('change', { bubbles: true }));
                    updateColorPaletteState(input);
                    closeColorPalettes();
                });
                swatches.appendChild(swatch);
            });

            groupEl.appendChild(swatches);
            panel.appendChild(groupEl);
        });

        palette.appendChild(panel);
        input.insertAdjacentElement('afterend', palette);

        palette.addEventListener('mouseenter', () => positionColorPalette(palette));
        palette.addEventListener('focusin', () => positionColorPalette(palette));
        input.addEventListener('input', () => updateColorPaletteState(input));
        input.addEventListener('change', () => updateColorPaletteState(input));
        updateColorPaletteState(input);
    });
}

function positionColorPalette(palette) {
    const panel = palette.querySelector('.color-palette-panel');
    const trigger = palette.querySelector('.color-palette-trigger');
    if (!panel || !trigger) {
        return;
    }

    palette.classList.remove('open-up');

    const previousDisplay = panel.style.display;
    const previousVisibility = panel.style.visibility;
    const previousPointerEvents = panel.style.pointerEvents;
    panel.style.display = 'block';
    panel.style.visibility = 'hidden';
    panel.style.pointerEvents = 'none';

    const triggerRect = trigger.getBoundingClientRect();
    const panelHeight = panel.offsetHeight;
    const gap = 8;
    const viewportPadding = 12;
    const spaceBelow = window.innerHeight - triggerRect.bottom - gap - viewportPadding;
    const spaceAbove = triggerRect.top - gap - viewportPadding;

    panel.style.display = previousDisplay;
    panel.style.visibility = previousVisibility;
    panel.style.pointerEvents = previousPointerEvents;

    if (spaceBelow < panelHeight && spaceAbove > spaceBelow) {
        palette.classList.add('open-up');
    }
}

function closeColorPalettes() {
    document.querySelectorAll('.color-palette.open').forEach(palette => {
        palette.classList.remove('open');
        palette.classList.remove('open-up');
        const trigger = palette.querySelector('.color-palette-trigger');
        if (trigger) {
            trigger.setAttribute('aria-expanded', 'false');
        }
    });
}

function updateColorPaletteState(input) {
    const palette = input.nextElementSibling;
    if (!palette || !palette.classList.contains('color-palette')) {
        return;
    }

    const currentColor = input.value.toLowerCase();
    palette.querySelectorAll('.color-swatch').forEach(swatch => {
        swatch.classList.toggle('active', swatch.dataset.color.toLowerCase() === currentColor);
    });
}

function refreshColorPalettes() {
    document.querySelectorAll('input[type="color"]').forEach(updateColorPaletteState);
}

function initColorSchemeControls(root = document) {
    root.querySelectorAll('.color-settings-group').forEach(group => {
        ensureColorSchemePanel(group, 'status');
    });

    root.querySelectorAll('.threshold-settings-group').forEach(group => {
        ensureColorSchemePanel(group, 'threshold');
    });

    renderAllColorSchemePanels();
}

function ensureColorSchemePanel(group, type) {
    if (group.dataset.schemeInitialized === 'true') {
        return;
    }

    group.dataset.schemeInitialized = 'true';
    const panel = document.createElement('div');
    panel.className = 'color-scheme-panel';
    panel.dataset.schemeType = type;

    const title = type === 'status' ? '状态配色方案' : '阈值配色方案';
    panel.innerHTML = `
        <div class="color-scheme-header">
            <span class="color-scheme-title">${title}</span>
            <button type="button" class="btn btn-secondary btn-small save-color-scheme-btn">保存当前为自定义配色</button>
        </div>
        <div class="color-scheme-list"></div>
    `;

    const insertBefore = group.querySelector('.threshold-controls') || group.querySelector('.threshold-group');
    if (insertBefore) {
        group.insertBefore(panel, insertBefore);
    } else {
        group.appendChild(panel);
    }

    panel.querySelector('.save-color-scheme-btn').addEventListener('click', () => saveCurrentColorScheme(group, type));
}

function renderAllColorSchemePanels() {
    document.querySelectorAll('.color-scheme-panel').forEach(panel => {
        renderColorSchemePanel(panel);
    });
}

function renderColorSchemePanel(panel) {
    const type = panel.dataset.schemeType;
    const list = panel.querySelector('.color-scheme-list');
    if (!list) {
        return;
    }

    const schemes = [
        ...BUILTIN_COLOR_SCHEMES[type].map((scheme, index) => ({ ...scheme, builtin: true, id: `builtin-${index}` })),
        ...loadCustomColorSchemes(type).map(scheme => ({ ...scheme, builtin: false }))
    ];

    list.innerHTML = '';
    schemes.forEach(scheme => {
        const item = document.createElement('div');
        item.className = 'color-scheme-item';
        item.innerHTML = `
            <div class="color-scheme-info">
                <span class="color-scheme-name">${escapeHtml(scheme.name)}</span>
                <div class="color-scheme-preview">
                    ${scheme.colors.map(color => `<span class="color-scheme-chip" style="background-color: ${color}" title="${color}"></span>`).join('')}
                </div>
            </div>
            <div class="color-scheme-actions">
                <button type="button" class="btn btn-primary btn-small apply-color-scheme-btn">应用配色</button>
                ${scheme.builtin ? '' : '<button type="button" class="btn btn-danger btn-small delete-color-scheme-btn">删除</button>'}
            </div>
        `;

        item.querySelector('.apply-color-scheme-btn').addEventListener('click', () => {
            const group = panel.closest(type === 'status' ? '.color-settings-group' : '.threshold-settings-group');
            applyColorScheme(group, type, scheme.colors);
        });

        const deleteBtn = item.querySelector('.delete-color-scheme-btn');
        if (deleteBtn) {
            deleteBtn.addEventListener('click', () => deleteCustomColorScheme(type, scheme.id));
        }

        list.appendChild(item);
    });
}

function applyColorScheme(group, type, colors) {
    const inputs = getColorSchemeInputs(group, type);
    if (inputs.length === 0) {
        return;
    }

    inputs.forEach((input, index) => {
        if (!colors[index]) {
            return;
        }
        input.value = colors[index];
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new Event('change', { bubbles: true }));
    });

    refreshColorPalettes();
    markSettingsAsModified();
    addLog(`✓ 已应用${type === 'status' ? '状态' : '阈值'}配色方案`, 'success');
}

function saveCurrentColorScheme(group, type) {
    const inputs = getColorSchemeInputs(group, type);
    if (inputs.length === 0) {
        addLog('✗ 当前区域没有可保存的颜色', 'error');
        return;
    }

    const fallbackColors = BUILTIN_COLOR_SCHEMES[type][0].colors;
    const colors = [0, 1, 2].map(index => inputs[index]?.value || fallbackColors[index]);
    const existing = loadCustomColorSchemes(type);
    const defaultName = `自定义配色${existing.length + 1}`;
    const name = prompt('请输入自定义配色名称：', defaultName);
    if (name === null) {
        return;
    }

    const trimmedName = name.trim();
    if (!trimmedName) {
        addLog('✗ 自定义配色名称不能为空', 'error');
        return;
    }

    existing.push({
        id: `custom-${Date.now()}`,
        name: trimmedName,
        colors
    });
    saveCustomColorSchemes(type, existing);
    renderAllColorSchemePanels();
    addLog(`✓ 已保存${type === 'status' ? '状态' : '阈值'}自定义配色：${trimmedName}`, 'success');
}

function deleteCustomColorScheme(type, schemeId) {
    if (!confirm('确定要删除这个自定义配色吗？')) {
        return;
    }

    const schemes = loadCustomColorSchemes(type).filter(scheme => scheme.id !== schemeId);
    saveCustomColorSchemes(type, schemes);
    renderAllColorSchemePanels();
    addLog('✓ 自定义配色已删除', 'success');
}

function getColorSchemeInputs(group, type) {
    if (!group) {
        return [];
    }

    const selector = type === 'threshold' ? '.threshold-color' : 'input[type="color"]';
    return Array.from(group.querySelectorAll(selector)).slice(0, 3);
}

function loadCustomColorSchemes(type) {
    try {
        const schemes = JSON.parse(localStorage.getItem(CUSTOM_COLOR_SCHEME_KEYS[type]) || '[]');
        return schemes.filter(scheme => {
            return scheme
                && typeof scheme.id === 'string'
                && typeof scheme.name === 'string'
                && Array.isArray(scheme.colors)
                && scheme.colors.length === 3
                && scheme.colors.every(isValidHexColor);
        });
    } catch (error) {
        return [];
    }
}

function saveCustomColorSchemes(type, schemes) {
    localStorage.setItem(CUSTOM_COLOR_SCHEME_KEYS[type], JSON.stringify(schemes));
}

function escapeHtml(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function isValidHexColor(value) {
    return /^#[0-9A-Fa-f]{6}$/.test(value);
}

function markSettingsAsModified() {
    settingsModified = true;
}

function preserveCurrentScroll(container) {
    const scrollX = window.scrollX || window.pageXOffset || 0;
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (container) {
        const containerTop = container.getBoundingClientRect().top + scrollY;
        const requiredHeight = scrollY + window.innerHeight - containerTop + 20;
        const currentMinHeight = parseFloat(container.style.minHeight) || 0;
        const targetMinHeight = Math.max(container.offsetHeight, currentMinHeight, requiredHeight);

        if (targetMinHeight > currentMinHeight) {
            container.style.minHeight = `${Math.ceil(targetMinHeight)}px`;
        }
    }

    return () => {
        window.scrollTo(scrollX, scrollY);
        requestAnimationFrame(() => window.scrollTo(scrollX, scrollY));
        setTimeout(() => window.scrollTo(scrollX, scrollY), 0);
        setTimeout(() => window.scrollTo(scrollX, scrollY), 150);
    };
}

function destroyChart(chartKey) {
    if (window[chartKey]) {
        window[chartKey].destroy();
        window[chartKey] = null;
    }
}

function destroyClosureRateCharts() {
    closureRateRenderToken++;
    closureRateCharts.forEach(chart => chart.destroy());
    closureRateCharts = [];
}

function clearSingleProjectStats() {
    destroyChart('projectStatusPieChart');
    destroyChart('projectAssigneeBarChart');
    document.querySelector('#single-project-table tbody').innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 20px; color: #999;">暂无数据，请先上传Excel文件</td></tr>';
}

function clearVisualizationState() {
    globalData = null;
    globalDataKey = '';
    destroyChart('statusChart');
    destroyChart('openOverdueChart');
    destroyChart('trackingOverdueChart');
    destroyChart('projectStatusPieChart');
    destroyChart('projectAssigneeBarChart');
    destroyClosureRateCharts();
    
    renderStatusTable({ projects: [], total: { open: 0, tracking: 0, closed: 0, total: 0 } });
    renderOverdueTable('open', [], currentSettings.openThresholds);
    renderOverdueTable('tracking', [], currentSettings.trackingThresholds);
    clearSingleProjectStats();
    updateProjectSelector([]);
    updateClosureRateProjectSelector({});
}

function getVisualizationDataKey() {
    return JSON.stringify({
        openThresholds: currentSettings.openThresholds,
        trackingThresholds: currentSettings.trackingThresholds
    });
}

function getActiveVisualizationSubTab() {
    return document.querySelector('#visualization-tab .sub-tab-content.active')?.id || '';
}

function renderActiveVisualizationSubTab(data = globalData) {
    if (!data || !data.success) {
        return false;
    }

    switch (getActiveVisualizationSubTab()) {
        case 'viz-single-project': {
            const selectedProject = updateProjectSelector(data.projects);
            if (selectedProject) {
                renderSingleProjectStats(selectedProject);
            } else {
                clearSingleProjectStats();
            }
            return true;
        }
        case 'viz-status':
            renderStatusChart(data.status_stats);
            renderStatusTable(data.status_stats);
            return true;
        case 'viz-open-overdue':
            renderOverdueChart('open', data.open_overdue_stats, data.open_thresholds);
            renderOverdueTable('open', data.open_overdue_stats, data.open_thresholds);
            return true;
        case 'viz-tracking-overdue':
            renderOverdueChart('tracking', data.tracking_overdue_stats, data.tracking_thresholds);
            renderOverdueTable('tracking', data.tracking_overdue_stats, data.tracking_thresholds);
            return true;
        case 'viz-closure-rate':
            updateClosureRateProjectSelector(data.closure_rate_stats);
            return true;
        default:
            return false;
    }
}

function renderCachedVisualizationSubTab() {
    if (!globalData || globalDataKey !== getVisualizationDataKey()) {
        return false;
    }

    return renderActiveVisualizationSubTab(globalData);
}

function refreshVisualizationAfterDataChange(clearOnly = false) {
    const isVisualizationActive = document.getElementById('visualization-tab')?.classList.contains('active');
    if (clearOnly) {
        clearVisualizationState();
    } else if (isVisualizationActive) {
        loadVisualization();
    } else {
        globalData = null;
        globalDataKey = '';
    }
}

// 加载可视化数据
async function loadVisualization(options = {}) {
    const restoreScroll = options.preserveScroll
        ? preserveCurrentScroll(options.scrollContainer || document.getElementById('visualization-tab'))
        : null;

    try {
        const params = new URLSearchParams();
        currentSettings.openThresholds.forEach(t => params.append('open_thresholds[]', t));
        currentSettings.trackingThresholds.forEach(t => params.append('tracking_thresholds[]', t));
        
        const response = await fetch(`/get_statistics?${params}`);
        const data = await response.json();
        
        if (data.success) {
            globalData = data;
            globalDataKey = getVisualizationDataKey();
            renderActiveVisualizationSubTab(data);
        } else {
            clearVisualizationState();
        }
    } catch (error) {
        addLog(`加载可视化数据出错: ${error.message}`, 'error');
        clearVisualizationState();
    } finally {
        if (restoreScroll) {
            restoreScroll();
        }
    }
}

// 更新项目选择器
function updateProjectSelector(projects) {
    const selector = document.getElementById('project-selector');
    const previousValue = selector.value;
    selector.innerHTML = '';
    
    if (!projects || projects.length === 0) {
        selector.innerHTML = '<option value="">暂无项目数据</option>';
        return '';
    }
    
    projects.forEach(project => {
        const option = document.createElement('option');
        option.value = project;
        option.textContent = project;
        selector.appendChild(option);
    });

    const selectedProject = projects.includes(previousValue) ? previousValue : projects[0];
    selector.value = selectedProject;
    return selectedProject;
}

// 渲染状态统计图表
function renderStatusChart(stats) {
    const ctx = document.getElementById('status-chart').getContext('2d');
    
    destroyChart('statusChart');
    
    if (!stats.projects || stats.projects.length === 0) {
        return;
    }
    
    const labels = stats.projects.map(p => p.project);
    const openData = stats.projects.map(p => p.open);
    const trackingData = stats.projects.map(p => p.tracking);
    const closedData = stats.projects.map(p => p.closed);
    
    const chartHeight = Math.max(150 + labels.length * 40);
    ctx.canvas.style.height = chartHeight + 'px';
    ctx.canvas.height = chartHeight;
    
    // 生成图表标题
    let chartTitle = currentSettings.statusChartTitle;
    if (!chartTitle) {
        if (stats.projects.length === 1) {
            chartTitle = `${stats.projects[0].project}项目问题单状态统计`;
        } else {
            chartTitle = '各项目问题单状态统计';
        }
    }
    
    window.statusChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'open',
                    data: openData,
                    backgroundColor: currentSettings.statusColors.open
                },
                {
                    label: 'tracking',
                    data: trackingData,
                    backgroundColor: currentSettings.statusColors.tracking
                },
                {
                    label: 'closed',
                    data: closedData,
                    backgroundColor: currentSettings.statusColors.closed
                }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: chartTitle,
                    font: { size: 20, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: {
                        font: { size: 14 },
                        padding: 15
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: '问题单数量',
                        font: { size: 15, weight: 'bold' }
                    },
                    ticks: {
                        font: { size: 13 }
                    }
                },
                y: {
                    stacked: true,
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: '项目',
                        font: { size: 15, weight: 'bold' }
                    },
                    ticks: {
                        font: { size: 13 }
                    }
                }
            }
        },
        plugins: [{
            afterDatasetsDraw: function(chart) {
                const ctx = chart.ctx;
                chart.data.datasets.forEach(function(dataset, i) {
                    const meta = chart.getDatasetMeta(i);
                    if (!meta.hidden) {
                        meta.data.forEach(function(element, index) {
                            const data = dataset.data[index];
                            if (data > 0) {
                                ctx.fillStyle = '#000';
                                ctx.font = 'bold 14px Arial';
                                ctx.textAlign = 'center';
                                ctx.textBaseline = 'middle';
                                
                                const x = element.x;
                                const y = element.y;
                                const base = element.base;
                                const centerX = (x + base) / 2;
                                
                                ctx.fillText(data, centerX, y);
                            }
                        });
                    }
                });
            }
        }]
    });
}

// 渲染状态统计表格
function renderStatusTable(stats) {
    const tbody = document.querySelector('#status-table tbody');
    tbody.innerHTML = '';
    
    if (!stats.projects || stats.projects.length === 0) {
        const row = tbody.insertRow();
        const cell = row.insertCell(0);
        cell.colSpan = 5;
        cell.textContent = '暂无数据，请先上传Excel文件';
        cell.style.textAlign = 'center';
        cell.style.padding = '20px';
        cell.style.color = '#999';
        return;
    }
    
    stats.projects.forEach(project => {
        const row = tbody.insertRow();
        row.insertCell(0).textContent = project.project;
        row.insertCell(1).textContent = project.open;
        row.insertCell(2).textContent = project.tracking;
        row.insertCell(3).textContent = project.closed;
        row.insertCell(4).textContent = project.total;
    });
    
    const totalRow = tbody.insertRow();
    totalRow.style.fontWeight = 'bold';
    totalRow.style.background = '#ffffcc';
    const totalCells = [
        totalRow.insertCell(0),
        totalRow.insertCell(1),
        totalRow.insertCell(2),
        totalRow.insertCell(3),
        totalRow.insertCell(4)
    ];
    totalCells[0].textContent = '总计';
    totalCells[1].textContent = stats.total.open;
    totalCells[2].textContent = stats.total.tracking;
    totalCells[3].textContent = stats.total.closed;
    totalCells[4].textContent = stats.total.total;
    
    totalCells.forEach(cell => {
        cell.style.textAlign = 'center';
    });
}

// 渲染超期统计图表
function renderOverdueChart(type, stats, thresholds) {
    const chartId = type === 'open' ? 'open-overdue-chart' : 'tracking-overdue-chart';
    const ctx = document.getElementById(chartId).getContext('2d');
    
    const chartKey = type === 'open' ? 'openOverdueChart' : 'trackingOverdueChart';
    destroyChart(chartKey);
    
    if (!stats || stats.length === 0) {
        return;
    }
    
    stats.sort((a, b) => {
        if (a.project !== b.project) {
            return a.project.localeCompare(b.project);
        }
        return a.assignee.localeCompare(b.assignee);
    });
    
    const projectGroups = {};
    stats.forEach(stat => {
        if (!projectGroups[stat.project]) {
            projectGroups[stat.project] = [];
        }
        projectGroups[stat.project].push(stat);
    });
    
    const sortedProjects = Object.keys(projectGroups).sort((a, b) => a.localeCompare(b));
    
    const labels = [];
    const labelTypes = [];
    const dataMapping = [];
    
    let dataIndex = 0;
    sortedProjects.forEach(project => {
        const assignees = projectGroups[project];
        
        labels.push(project);
        labelTypes.push('project');
        dataMapping.push(-1);
        
        assignees.forEach(assignee => {
            labels.push(`    ${assignee.assignee}`);
            labelTypes.push('assignee');
            dataMapping.push(dataIndex);
            dataIndex++;
        });
    });
    
    const colors = type === 'open' ? currentSettings.openColors : currentSettings.trackingColors;
    const datasets = thresholds.map((threshold, index) => {
        const data = [];
        labels.forEach((label, idx) => {
            const mappingIdx = dataMapping[idx];
            if (mappingIdx === -1) {
                data.push(null);
            } else {
                data.push(stats[mappingIdx].counts[threshold] || 0);
            }
        });
        
        return {
            label: `>=${threshold}天`,
            data: data,
            backgroundColor: colors[index]
        };
    });
    
    const chartHeight = Math.max(150 + labels.length * 30);
    ctx.canvas.style.height = chartHeight + 'px';
    ctx.canvas.height = chartHeight;
    
    // 生成图表标题
    let chartTitle = type === 'open' ? currentSettings.openChartTitle : currentSettings.trackingChartTitle;
    if (!chartTitle) {
        if (sortedProjects.length === 1) {
            chartTitle = `${sortedProjects[0]}项目${type}问题单超期统计`;
        } else {
            chartTitle = `各项目${type}问题单超期统计`;
        }
    }
    
    window[chartKey] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: datasets
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: chartTitle,
                    font: { size: 20, weight: 'bold' }
                },
                legend: {
                    position: 'top',
                    labels: {
                        font: { size: 14 },
                        padding: 15
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: '问题单数量',
                        font: { size: 15, weight: 'bold' }
                    },
                    ticks: {
                        font: { size: 13 }
                    }
                },
                y: {
                    stacked: true,
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: '项目 - 责任人',
                        font: { size: 15, weight: 'bold' }
                    },
                    ticks: {
                        callback: function(value, index, ticks) {
                            return labels[index];
                        },
                        font: function(context) {
                            const labelType = labelTypes[context.index];
                            if (labelType === 'project') {
                                return {
                                    weight: 'bold',
                                    size: 14
                                };
                            }
                            return {
                                size: 13
                            };
                        }
                    }
                }
            }
        },
        plugins: [{
            afterDatasetsDraw: function(chart) {
                const ctx = chart.ctx;
                chart.data.datasets.forEach(function(dataset, i) {
                    const meta = chart.getDatasetMeta(i);
                    if (!meta.hidden) {
                        meta.data.forEach(function(element, index) {
                            const data = dataset.data[index];
                            if (data > 0) {
                                ctx.fillStyle = '#000';
                                ctx.font = 'bold 14px Arial';
                                ctx.textAlign = 'center';
                                ctx.textBaseline = 'middle';
                                
                                const x = element.x;
                                const y = element.y;
                                const base = element.base;
                                const centerX = (x + base) / 2;
                                
                                ctx.fillText(data, centerX, y);
                            }
                        });
                    }
                });
            }
        }]
    });
}

// 渲染超期统计表格
function renderOverdueTable(type, stats, thresholds) {
    const tableId = type === 'open' ? 'open-overdue-table' : 'tracking-overdue-table';
    const thead = document.getElementById(`${tableId.replace('-table', '-table-head')}`);
    const tbody = document.querySelector(`#${tableId} tbody`);
    
    thead.innerHTML = `
        <tr>
            <th rowspan="2">项目</th>
            <th rowspan="2">责任人</th>
            <th colspan="${thresholds.length}">${type}问题单数量</th>
        </tr>
        <tr>
            ${thresholds.map(t => `<th>>=${t}天</th>`).join('')}
        </tr>
    `;
    
    tbody.innerHTML = '';
    
    if (!stats || stats.length === 0) {
        const row = tbody.insertRow();
        const cell = row.insertCell(0);
        cell.colSpan = 2 + thresholds.length;
        cell.textContent = '暂无数据，请先上传Excel文件';
        cell.style.textAlign = 'center';
        cell.style.padding = '20px';
        cell.style.color = '#999';
        return;
    }
    
    stats.sort((a, b) => {
        if (a.project !== b.project) {
            return a.project.localeCompare(b.project);
        }
        return a.assignee.localeCompare(b.assignee);
    });
    
    const projectGroups = {};
    stats.forEach(stat => {
        if (!projectGroups[stat.project]) {
            projectGroups[stat.project] = [];
        }
        projectGroups[stat.project].push(stat);
    });
    
    const sortedProjects = Object.keys(projectGroups).sort((a, b) => a.localeCompare(b));
    
    sortedProjects.forEach(project => {
        const assignees = projectGroups[project];
        const rowspan = assignees.length;
        
        assignees.forEach((stat, index) => {
            const row = tbody.insertRow();
            
            if (index === 0) {
                const projectCell = row.insertCell(0);
                projectCell.textContent = stat.project;
                projectCell.rowSpan = rowspan;
                projectCell.style.verticalAlign = 'middle';
                projectCell.style.textAlign = 'center';
            }
            
            const assigneeCell = row.insertCell(index === 0 ? 1 : 0);
            assigneeCell.textContent = stat.assignee;
            assigneeCell.style.textAlign = 'center';
            
            thresholds.forEach(threshold => {
                const cell = row.insertCell();
                cell.textContent = stat.counts[threshold] || 0;
                cell.style.textAlign = 'center';
            });
        });
    });
}

// 渲染单项目统计
function renderSingleProjectStats(projectName) {
    if (!globalData || !globalData.single_project_stats || !globalData.single_project_stats[projectName]) {
        clearSingleProjectStats();
        return;
    }
    
    const projectData = globalData.single_project_stats[projectName];
    
    // 渲染圆环图
    renderProjectStatusPieChart(projectName, projectData.total);
    
    // 渲染堆叠柱状图
    renderProjectAssigneeBarChart(projectName, projectData.assignees);
    
    // 渲染表格
    renderSingleProjectTable(projectData.assignees, projectData.total);
}

// 渲染项目状态圆环图
function renderProjectStatusPieChart(projectName, total) {
    const ctx = document.getElementById('project-status-pie-chart').getContext('2d');
    
    destroyChart('projectStatusPieChart');
    
    const totalCount = total.open + total.tracking + total.closed;
    
    // 生成图表标题
    let chartTitle;
    if (currentSettings.singleProjectPieTitle) {
        chartTitle = `${projectName}-${currentSettings.singleProjectPieTitle}`;
    } else {
        chartTitle = `${projectName}-问题单状态分布`;
    }
    
    window.projectStatusPieChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['open', 'tracking', 'closed'],
            datasets: [{
                data: [total.open, total.tracking, total.closed],
                backgroundColor: [
                    currentSettings.singleProjectColors.open,
                    currentSettings.singleProjectColors.tracking,
                    currentSettings.singleProjectColors.closed
                ]
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                title: {
                    display: true,
                    text: chartTitle,
                    font: { size: 18, weight: 'bold' }
                },
                legend: {
                    position: 'bottom',
                    labels: {
                        font: { size: 14 },
                        padding: 12
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            
                            // Calculate visible total dynamically
                            let visibleTotal = 0;
                            const chart = context.chart;
                            const meta = chart.getDatasetMeta(0);
                            meta.data.forEach(function(element, index) {
                                const hidden = chart.legend.legendItems[index].hidden;
                                if (!hidden) {
                                    visibleTotal += chart.data.datasets[0].data[index];
                                }
                            });
                            
                            const percentage = visibleTotal > 0 ? ((value / visibleTotal) * 100).toFixed(1) : 0;
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    },
                    bodyFont: {
                        size: 14
                    }
                }
            }
        },
        plugins: [{
            afterDatasetsDraw: function(chart) {
                const ctx = chart.ctx;
                const chartArea = chart.chartArea;
                const meta = chart.getDatasetMeta(0);
                
                // Calculate visible total for percentage recalculation
                let visibleTotal = 0;
                meta.data.forEach(function(element, index) {
                    // Check if the data point is visible (not hidden by legend click)
                    const hidden = chart.legend.legendItems[index].hidden;
                    if (!hidden) {
                        visibleTotal += chart.data.datasets[0].data[index];
                    }
                });
                
                meta.data.forEach(function(element, index) {
                    // Skip hidden elements (hidden by legend click)
                    const hidden = chart.legend.legendItems[index].hidden;
                    if (hidden) {
                        return;
                    }
                    
                    const data = chart.data.datasets[0].data[index];
                    if (data > 0) {
                        const percentage = visibleTotal > 0 ? ((data / visibleTotal) * 100).toFixed(1) : 0;
                        
                        // 计算标签位置
                        const angle = (element.startAngle + element.endAngle) / 2;
                        const radius = (element.innerRadius + element.outerRadius) / 2;
                        const x = element.x + Math.cos(angle) * radius;
                        const y = element.y + Math.sin(angle) * radius;
                        
                        ctx.fillStyle = '#000';
                        ctx.font = 'bold 15px Arial';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        
                        // 显示数量和百分比
                        ctx.fillText(`${data}`, x, y - 10);
                        ctx.font = 'bold 13px Arial';
                        ctx.fillText(`(${percentage}%)`, x, y + 10);
                    }
                });
            }
        }]
    });
}

// 渲染项目责任人堆叠柱状图
function renderProjectAssigneeBarChart(projectName, assignees) {
    const ctx = document.getElementById('project-assignee-bar-chart').getContext('2d');
    
    destroyChart('projectAssigneeBarChart');
    
    const labels = Object.keys(assignees).sort();
    const openData = labels.map(assignee => assignees[assignee].open);
    const trackingData = labels.map(assignee => assignees[assignee].tracking);
    const closedData = labels.map(assignee => assignees[assignee].closed);
    
    // 动态计算图表高度：每个责任人40px，最小150px
    const chartHeight = Math.max(150, labels.length * 40);
    ctx.canvas.style.height = chartHeight + 'px';
    ctx.canvas.height = chartHeight;
    
    // 生成图表标题
    let chartTitle;
    if (currentSettings.singleProjectBarTitle) {
        chartTitle = `${projectName}-${currentSettings.singleProjectBarTitle}`;
    } else {
        chartTitle = `${projectName}-各负责人问题单统计`;
    }
    
    window.projectAssigneeBarChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'open',
                    data: openData,
                    backgroundColor: currentSettings.singleProjectColors.open
                },
                {
                    label: 'tracking',
                    data: trackingData,
                    backgroundColor: currentSettings.singleProjectColors.tracking
                },
                {
                    label: 'closed',
                    data: closedData,
                    backgroundColor: currentSettings.singleProjectColors.closed
                }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: chartTitle,
                    font: { size: 18, weight: 'bold' }
                },
                legend: {
                    position: 'bottom',
                    labels: {
                        font: { size: 14 },
                        padding: 12
                    }
                },
                tooltip: {
                    bodyFont: {
                        size: 14
                    }
                }
            },
            scales: {
                x: {
                    stacked: true,
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: '问题单数量',
                        font: { size: 15, weight: 'bold' }
                    },
                    ticks: {
                        font: { size: 13 }
                    }
                },
                y: {
                    stacked: true,
                    grid: {
                        display: false
                    },
                    title: {
                        display: true,
                        text: '责任人',
                        font: { size: 15, weight: 'bold' }
                    },
                    ticks: {
                        font: { size: 13 }
                    }
                }
            }
        },
        plugins: [{
            afterDatasetsDraw: function(chart) {
                const ctx = chart.ctx;
                chart.data.datasets.forEach(function(dataset, i) {
                    const meta = chart.getDatasetMeta(i);
                    if (!meta.hidden) {
                        meta.data.forEach(function(element, index) {
                            const data = dataset.data[index];
                            if (data > 0) {
                                ctx.fillStyle = '#000';
                                ctx.font = 'bold 15px Arial';
                                ctx.textAlign = 'center';
                                ctx.textBaseline = 'middle';
                                
                                const x = element.x;
                                const y = element.y;
                                const base = element.base;
                                const centerX = (x + base) / 2;
                                
                                ctx.fillText(data, centerX, y);
                            }
                        });
                    }
                });
            }
        }]
    });
}

// 渲染单项目表格
function renderSingleProjectTable(assignees, total) {
    const tbody = document.querySelector('#single-project-table tbody');
    tbody.innerHTML = '';
    
    const sortedAssignees = Object.keys(assignees).sort();
    
    sortedAssignees.forEach(assignee => {
        const stats = assignees[assignee];
        const row = tbody.insertRow();
        row.insertCell(0).textContent = assignee;
        row.insertCell(1).textContent = stats.open;
        row.insertCell(2).textContent = stats.tracking;
        row.insertCell(3).textContent = stats.closed;
        row.insertCell(4).textContent = stats.open + stats.tracking + stats.closed;
    });
    
    const totalRow = tbody.insertRow();
    totalRow.style.fontWeight = 'bold';
    totalRow.style.background = '#ffffcc';
    const totalCells = [
        totalRow.insertCell(0),
        totalRow.insertCell(1),
        totalRow.insertCell(2),
        totalRow.insertCell(3),
        totalRow.insertCell(4)
    ];
    totalCells[0].textContent = '总计';
    totalCells[1].textContent = total.open;
    totalCells[2].textContent = total.tracking;
    totalCells[3].textContent = total.closed;
    totalCells[4].textContent = total.total;
    
    totalCells.forEach(cell => {
        cell.style.textAlign = 'center';
    });
}

// 导出单个板块
async function exportSection(sectionId, title, format = 'pdf') {
    addLog(`正在生成${title}的${format.toUpperCase()}...`, 'info');
    
    try {
        const section = document.getElementById(sectionId);
        if (!section) {
            throw new Error('找不到指定的板块');
        }
        
        const container = document.createElement('div');
        container.style.backgroundColor = '#ffffff';
        container.style.padding = '30px';
        container.style.width = '1400px';
        container.style.fontFamily = '"Microsoft YaHei", "SimHei", Arial, sans-serif';
        
        const titleElement = document.createElement('h2');
        titleElement.textContent = title;
        titleElement.style.textAlign = 'center';
        titleElement.style.fontSize = '28px';
        titleElement.style.fontWeight = 'bold';
        titleElement.style.marginBottom = '25px';
        titleElement.style.color = '#333';
        container.appendChild(titleElement);
        
        const sectionClone = section.cloneNode(true);
        
        // 复制canvas内容（处理高分辨率图表）
        const canvases = section.querySelectorAll('canvas');
        const clonedCanvases = sectionClone.querySelectorAll('canvas');
        canvases.forEach((canvas, index) => {
            if (clonedCanvases[index]) {
                const clonedCanvas = clonedCanvases[index];
                // 设置克隆canvas的实际像素尺寸与原始canvas一致
                clonedCanvas.width = canvas.width;
                clonedCanvas.height = canvas.height;
                // 保持显示尺寸
                clonedCanvas.style.width = canvas.style.width || canvas.offsetWidth + 'px';
                clonedCanvas.style.height = canvas.style.height || canvas.offsetHeight + 'px';
                const ctx = clonedCanvas.getContext('2d');
                ctx.drawImage(canvas, 0, 0);
            }
        });
        
        // 处理表格样式
        const tables = sectionClone.querySelectorAll('table');
        tables.forEach(table => {
            const styledTable = cloneTableWithStyles(table);
            table.parentNode.replaceChild(styledTable, table);
        });
        
        container.appendChild(sectionClone);
        
        container.style.position = 'absolute';
        container.style.left = '-9999px';
        container.style.top = '0';
        document.body.appendChild(container);
        
        await new Promise(resolve => setTimeout(resolve, 200));
        
        const canvas = await html2canvas(container, {
            scale: 2,  
            backgroundColor: '#ffffff',
            logging: false,
            useCORS: true,
            allowTaint: false,
            imageTimeout: 0,
            removeContainer: false,
            windowWidth: container.scrollWidth,
            windowHeight: container.scrollHeight
        });
        
        document.body.removeChild(container);
        
        if (format === 'pdf') {
            const imgDataUrl = canvas.toDataURL('image/png', 1.0);
            const img = new Image();
            img.src = imgDataUrl;
            
            await new Promise((resolve, reject) => {
                img.onload = resolve;
                img.onerror = reject;
            });
            
            const { jsPDF } = window.jspdf;
            
            const imgWidth = img.width;
            const imgHeight = img.height;
            const imgRatio = imgHeight / imgWidth;
            
            // A4 尺寸
            const a4Width = 210;
            const a4Height = 297;
            
            // 根据图片比例决定PDF方向
            const isLandscape = imgWidth > imgHeight;
            const pdfWidth = isLandscape ? a4Height : a4Width;   // 横向时宽度是297
            const pdfHeight = isLandscape ? a4Width : a4Height;  // 横向时高度是210
            
            // 图片宽度填满PDF宽度（留少量边距）
            const margin = 10;  // 左右边距各10mm
            const finalWidth = pdfWidth - margin * 2;
            const finalHeight = finalWidth * imgRatio;
            
            const pdf = new jsPDF({
                orientation: isLandscape ? 'l' : 'p',
                unit: 'mm',
                format: 'a4'
            });
            
            // 水平居中，垂直放在顶部（留少量上边距）
            const xOffset = margin;
            const yOffset = margin;  // 顶部边距10mm
            
            pdf.addImage(imgDataUrl, 'PNG', xOffset, yOffset, finalWidth, finalHeight, undefined, 'MEDIUM');
            pdf.save(`${title}.pdf`);
        } else {
            const imgDataUrl = canvas.toDataURL('image/png', 1.0);
            const link = document.createElement('a');
            link.download = `${title}.png`;
            link.href = imgDataUrl;
            link.click();
        }
        
        addLog(`✓ ${title}的${format.toUpperCase()}导出成功`, 'success');
    } catch (error) {
        addLog(`✗ ${title}的${format.toUpperCase()}导出失败: ${error.message}`, 'error');
        console.error('导出错误:', error);
    }
}

function cloneTableWithStyles(table) {
    const tableClone = table.cloneNode(true);
    
    tableClone.style.width = '100%';
    tableClone.style.borderCollapse = 'collapse';
    tableClone.style.fontSize = '14px';
    tableClone.style.tableLayout = 'fixed';
    
    const theadClone = tableClone.querySelector('thead');
    if (theadClone) {
        theadClone.style.display = 'table-header-group';
        theadClone.style.visibility = 'visible';
        
        const headerRows = theadClone.querySelectorAll('tr');
        headerRows.forEach(row => {
            row.style.display = 'table-row';
            row.style.visibility = 'visible';
            row.style.height = 'auto';
        });
    }
    
    const allCells = tableClone.querySelectorAll('th, td');
    allCells.forEach(cell => {
        cell.style.padding = '12px';
        cell.style.border = '1px solid #ddd';
        cell.style.textAlign = 'center';
        cell.style.verticalAlign = 'middle';
        cell.style.whiteSpace = 'nowrap';
        cell.style.overflow = 'visible';
        cell.style.position = 'relative';
        cell.style.zIndex = '1';
        cell.style.display = 'table-cell';
        cell.style.visibility = 'visible';
        
        if (cell.tagName === 'TH') {
            cell.style.backgroundColor = '#667eea';
            cell.style.color = '#ffffff';
            cell.style.fontWeight = 'bold';
        }
    });
    
    const rowspanCells = tableClone.querySelectorAll('td[rowspan], th[rowspan]');
    rowspanCells.forEach(cell => {
        cell.style.backgroundColor = cell.style.backgroundColor || '#fff';
        cell.style.zIndex = '2';
    });
    
    const colspanCells = tableClone.querySelectorAll('td[colspan], th[colspan]');
    colspanCells.forEach(cell => {
        cell.style.display = 'table-cell';
        cell.style.visibility = 'visible';
    });
    
    return tableClone;
}

// 更新日志功能
function showChangelogDetail(version) {
    const changelogSection = document.getElementById('changelog-section');
    const changelogTitle = document.getElementById('changelog-title');
    const changelogList = document.querySelector('.changelog-list');
    const changelogDetail = document.getElementById('changelog-detail');
    const detailContent = document.getElementById('changelog-detail-content');
    
    // 隐藏整个section容器（包括灰色背景）
    changelogSection.style.display = 'none';
    changelogDetail.style.display = 'block';
    
    // 根据版本生成内容
    let content = '';
    let title = '';
    
    if (version === 'v1.7') {
        title = 'V1.7 更新内容';
        content = `
            <h2>
                ${title}
                <button class="btn btn-secondary btn-small changelog-back-btn" onclick="backToChangelogList()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    返回
                </button>
            </h2>
            <p class="changelog-date">发布日期：2026年4月26日</p>
            
            <h3>操作提示与文件占用修复</h3>
            <ul>
                <li>在"文件上传"界面新增醒目的上传前提示，提醒用户后台窗口不能关闭、上传文件需处于未加密状态</li>
                <li>修复上传文件后通过 Web 界面删除或清空文件时可能出现 Windows 文件占用的问题</li>
                <li>优化 Excel 文件解析和上传流关闭逻辑，减少文件句柄残留</li>
            </ul>
            
            <h3>可视化与设置双向跳转</h3>
            <ul>
                <li>在数据可视化各子标签页新增"前往设置"入口，可直接跳转到对应设置页面</li>
                <li>在设置各子标签页新增"查看可视化"入口，可直接跳转到对应可视化页面</li>
                <li>从设置页离开时保留未保存修改提示，避免误丢配置</li>
            </ul>
            
            <h3>颜色与配色方案增强</h3>
            <ul>
                <li>颜色设置保留原颜色框，同时新增"默认色板"控件，支持悬停或点击展开选择颜色</li>
                <li>默认色板按灰阶、标准色、浅色、深色分组排列，并支持底部空间不足时自动向上展开</li>
                <li>状态颜色设置新增两套默认配色：默认配色一和默认配色二（当前默认）</li>
                <li>阈值设置新增一套默认配色，即当前默认阈值配色</li>
                <li>支持将当前三色组合保存为自定义配色，状态配色在所有状态颜色区域通用，阈值配色在所有阈值区域通用</li>
            </ul>
            
            <h3>打包与说明更新</h3>
            <ul>
                <li>同步更新关于页面、README、打包说明和打包脚本中的版本信息</li>
                <li>发布包版本更新为 V1.7</li>
            </ul>
        `;
    } else if (version === 'v1.6') {
        title = 'V1.6 更新内容';
        content = `
            <h2>
                ${title}
                <button class="btn btn-secondary btn-small changelog-back-btn" onclick="backToChangelogList()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    返回
                </button>
            </h2>
            <p class="changelog-date">发布日期：2026年1月16日</p>
            
            <h3>BUG修复</h3>
            <ul>
                <li><strong>圆环图交互功能修复：</strong>
                    <ul>
                        <li>修复点击图例隐藏某个状态后，数据标签(数字和百分比)仍然显示的问题</li>
                        <li>修复隐藏状态后，剩余可见数据的百分比未重新计算的问题</li>
                        <li>修复鼠标悬停tooltip中显示的百分比未动态更新的问题</li>
                        <li>现在隐藏某个状态后，对应的数据标签会正确隐藏，百分比基于可见数据重新计算</li>
                        <li>tooltip中的百分比与图表上直接显示的百分比保持一致</li>
                    </ul>
                </li>
                <li><strong>拖拽上传多文件修复：</strong>
                    <ul>
                        <li>修复拖拽方式上传多个文件时，只会上传第一个文件的问题</li>
                        <li>优化文件遍历逻辑，使用Promise.all并行处理所有拖拽项</li>
                        <li>现在拖拽多个文件或文件夹时，可以正确上传所有Excel文件</li>
                        <li>通过选择目录上传功能保持正常</li>
                    </ul>
                </li>
                <li><strong>打包文件被杀毒软件拦截修复：</strong>
                    <ul>
                        <li>修复打包的可执行文件被公司杀毒软件拦截的问题</li>
                        <li>优化打包配置，提高可执行文件的安全性和兼容性</li>
                        <li>确保打包后的程序可以在企业环境中正常运行</li>
                    </ul>
                </li>
            </ul>
            
            <h3>技术改进</h3>
            <ul>
                <li>优化Chart.js图例点击事件处理逻辑</li>
                <li>使用chart.legend.legendItems[index].hidden正确检查数据可见性</li>
                <li>改进tooltip回调函数，动态计算可见数据总和</li>
                <li>优化文件拖拽处理的异步逻辑</li>
            </ul>
            
            <h3>用户体验改进</h3>
            <ul>
                <li>圆环图交互功能更加直观和准确</li>
                <li>拖拽上传多文件更加可靠</li>
                <li>打包程序在企业环境中运行更加稳定</li>
            </ul>
        `;
    } else if (version === 'v1.5') {
        title = 'V1.5 更新内容';
        content = `
            <h2>
                ${title}
                <button class="btn btn-secondary btn-small changelog-back-btn" onclick="backToChangelogList()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    返回
                </button>
            </h2>
            <p class="changelog-date">发布日期：2026年1月15日</p>
            
            <h3>图表导出清晰度大幅提升</h3>
            <ul>
                <li><strong>Chart.js 渲染分辨率优化：</strong>
                    <ul>
                        <li>设置 Chart.js 全局 devicePixelRatio 为 2，图表本身以 2 倍分辨率渲染</li>
                        <li>修复 canvas 复制逻辑，确保高分辨率图表像素数据完整保留</li>
                        <li>图表清晰度接近表格文字清晰度</li>
                    </ul>
                </li>
                <li><strong>PDF 图像质量优化：</strong>
                    <ul>
                        <li>将 PDF 图像压缩模式从 'FAST' 改为 'NONE'</li>
                        <li>保持最高图像质量，无损压缩</li>
                    </ul>
                </li>
            </ul>
            
            <h3>PDF 布局优化</h3>
            <ul>
                <li><strong>位置调整：</strong>
                    <ul>
                        <li>图表和表格从左下角移至顶部</li>
                        <li>上边距 10mm，左右边距各 10mm</li>
                    </ul>
                </li>
                <li><strong>宽度优化：</strong>
                    <ul>
                        <li>图表宽度填满 PDF 整个横向宽度（扣除边距）</li>
                        <li>自动根据图片宽高比选择 PDF 方向（横向/纵向）</li>
                        <li>充分利用 PDF 页面空间</li>
                    </ul>
                </li>
            </ul>
            
            <h3>离线环境支持</h3>
            <ul>
                <li><strong>本地 JS 库：</strong>
                    <ul>
                        <li>将 Chart.js、html2canvas、jsPDF 等库从 CDN 改为本地加载</li>
                        <li>库文件存放在 static/js/vendor/ 目录</li>
                        <li>解决内网环境无法访问 CDN 导致图表无法显示的问题</li>
                    </ul>
                </li>
                <li><strong>完全离线运行：</strong>
                    <ul>
                        <li>工具可在完全断网的环境下正常使用</li>
                        <li>所有功能不依赖外部网络资源</li>
                        <li>打包后可直接分发给内网用户</li>
                    </ul>
                </li>
            </ul>
            
            <h3>技术改进</h3>
            <ul>
                <li>优化 canvas 克隆逻辑，正确处理高分辨率图表的像素尺寸</li>
                <li>改进 PDF 方向自动判断算法，根据内容宽高比智能选择</li>
                <li>统一图表和表格的清晰度标准</li>
            </ul>
            
            <h3>用户体验改进</h3>
            <ul>
                <li>导出的 PDF 和 PNG 文件更清晰，适合打印和演示</li>
                <li>PDF 布局更合理，内容充分展示</li>
                <li>内网用户可正常使用所有功能</li>
            </ul>
        `;
    } else if (version === 'v1.4') {
        title = 'V1.4 更新内容';
        content = `
            <h2>
                ${title}
                <button class="btn btn-secondary btn-small changelog-back-btn" onclick="backToChangelogList()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    返回
                </button>
            </h2>
            <p class="changelog-date">发布日期：2026年1月10日</p>
            
            <h3>界面优化</h3>
            <ul>
                <li><strong>数据可视化子标签导航：</strong>
                    <ul>
                        <li>将原来需要滚动查看的5个统计板块改为子标签切换方式</li>
                        <li>点击"数据可视化"后，下方显示5个子标签：单项目问题单统计、问题单状态统计、open问题单超期统计、tracking问题单超期统计、问题关闭率</li>
                        <li>点击子标签即可切换查看对应的统计内容，无需滚动页面</li>
                        <li>提升用户操作效率和体验</li>
                    </ul>
                </li>
                <li><strong>设置界面子标签导航：</strong>
                    <ul>
                        <li>将原来需要滚动查看的6个设置板块改为子标签切换方式</li>
                        <li>点击"设置"后，下方显示6个子标签：输出设置、单项目问题单统计、问题单状态统计、open问题单超期统计、tracking问题单超期统计、问题关闭率</li>
                        <li>每个子标签页面都包含"重置全部设置"和"保存所有设置"按钮，方便用户操作</li>
                        <li>设置项分类更清晰，查找和修改更便捷</li>
                    </ul>
                </li>
            </ul>
            
            <h3>用户体验改进</h3>
            <ul>
                <li>子标签采用渐变色高亮显示当前选中状态</li>
                <li>子标签支持响应式布局，在移动端自动调整为垂直排列</li>
                <li>切换子标签时保持平滑的动画过渡效果</li>
                <li>数据可视化切换子标签时自动加载对应图表数据</li>
            </ul>
            
            <h3>向后兼容性</h3>
            <ul>
                <li>所有原有功能保持不变，仅优化界面布局</li>
                <li>设置数据完全兼容V1.3及之前版本</li>
                <li>导出功能、报告生成功能不受影响</li>
            </ul>
        `;
    } else if (version === 'v1.3') {
        title = 'V1.3 更新内容';
        content = `
            <h2>
                ${title}
                <button class="btn btn-secondary btn-small changelog-back-btn" onclick="backToChangelogList()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    返回
                </button>
            </h2>
            <p class="changelog-date">发布日期：2026年1月9日</p>
            
            <h3>新增功能</h3>
            <ul>
                <li><strong>问题关闭率统计：</strong>
                    <ul>
                        <li>按问题级别（提示、一般、严重、致命）统计问题关闭情况</li>
                        <li>使用圆环图展示各级别问题的open、tracking、closed状态分布</li>
                        <li>支持项目选择，查看不同项目的问题关闭率</li>
                        <li>自动计算各状态的数量和百分比</li>
                        <li>提供详细的表格数据展示</li>
                    </ul>
                </li>
                <li><strong>问题关闭率自定义标题：</strong>
                    <ul>
                        <li>可为提示、一般、严重、致命四个级别分别设置自定义标题</li>
                        <li>标题格式为"xx项目-问题级别【自定义内容】"</li>
                        <li>留空则使用默认标题格式</li>
                    </ul>
                </li>
                <li><strong>设置保存成功提示：</strong>
                    <ul>
                        <li>保存设置后弹出"保存成功"提示框</li>
                        <li>提示框3秒后自动消失</li>
                        <li>使用渐变背景和动画效果，提升用户体验</li>
                    </ul>
                </li>
            </ul>
            
            <h3>功能优化</h3>
            <ul>
                <li><strong>自定义标题设置优化：</strong>
                    <ul>
                        <li>单项目问题单统计标题保持"xx项目-"为固定前缀</li>
                        <li>用户只需输入标题后缀内容</li>
                        <li>提示文本更加清晰明确</li>
                    </ul>
                </li>
                <li><strong>堆叠柱状图样式优化：</strong>
                    <ul>
                        <li>移除背景方格，使图表更简洁</li>
                        <li>保留X轴和Y轴线条</li>
                        <li>数据标签清晰可见</li>
                    </ul>
                </li>
            </ul>
            
            <h3>向后兼容性</h3>
            <ul>
                <li><strong>兼容旧版本数据：</strong>
                    <ul>
                        <li>能够读取V1.0、V1.1、V1.2版本保存的配置文件</li>
                        <li>能够处理不包含"问题级别"列的旧格式Excel文件</li>
                        <li>旧格式文件跳过问题关闭率统计，其他功能正常使用</li>
                        <li>新增功能使用默认配置，不影响现有功能</li>
                    </ul>
                </li>
                <li><strong>Excel文件格式：</strong>
                    <ul>
                        <li>"问题级别"列为可选列</li>
                        <li>问题级别值应为：提示、一般、严重、致命</li>
                        <li>其他值或空值将被跳过，不影响其他统计</li>
                    </ul>
                </li>
            </ul>
            
            <h3>用户体验改进</h3>
            <ul>
                <li>问题关闭率圆环图自动居中显示</li>
                <li>一行最多显示4个圆环图，超过自动换行</li>
                <li>不存在问题级别数据时显示友好提示</li>
                <li>设置界面新增问题关闭率板块重置功能</li>
                <li>全局重置功能包含问题关闭率设置</li>
            </ul>
        `;
    } else if (version === 'v1.2') {
        title = 'V1.2 更新内容';
        content = `
            <h2>
                ${title}
                <button class="btn btn-secondary btn-small changelog-back-btn" onclick="backToChangelogList()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    返回
                </button>
            </h2>
            <p class="changelog-date">发布日期：2026年1月8日</p>
            
            <h3>设置界面全面优化</h3>
            <ul>
                <li><strong>输出设置优化：</strong>
                    <ul>
                        <li>文件名设置分离：将超期统计报告文件名拆分为open和tracking两个独立设置</li>
                        <li>提示文本优化：明确区分单项目和多项目的命名规则</li>
                    </ul>
                </li>
                <li><strong>新增单项目问题单统计设置板块：</strong>
                    <ul>
                        <li>可自定义圆环图和柱状图标题</li>
                        <li>独立的状态颜色设置</li>
                        <li>仅与可视化界面中的单项目统计关联</li>
                    </ul>
                </li>
                <li><strong>问题单状态统计设置优化：</strong>
                    <ul>
                        <li>可自定义柱状图标题</li>
                        <li>独立的状态颜色设置</li>
                        <li>与可视化界面和Excel文件关联</li>
                    </ul>
                </li>
                <li><strong>超期统计设置优化：</strong>
                    <ul>
                        <li>open和tracking分别可自定义图表标题</li>
                        <li>独立的阈值和颜色设置</li>
                    </ul>
                </li>
            </ul>
            
            <h3>新增板块重置功能</h3>
            <ul>
                <li><strong>输出设置重置：</strong>清空文件名，恢复默认输出目录</li>
                <li><strong>单项目统计重置：</strong>清空标题，恢复默认颜色</li>
                <li><strong>状态统计重置：</strong>清空标题，恢复默认颜色</li>
                <li><strong>open超期统计重置：</strong>清空标题，恢复默认阈值和颜色</li>
                <li><strong>tracking超期统计重置：</strong>清空标题，恢复默认阈值和颜色</li>
                <li>重置按钮位于板块标题右侧，清晰表明作用范围</li>
                <li>重置前弹出确认对话框，防止误操作</li>
            </ul>
            
            <h3>新增全局重置功能</h3>
            <ul>
                <li>在设置页面底部新增"重置全部设置"按钮</li>
                <li>一键重置所有板块的全部设置</li>
                <li>使用警告色突出显示</li>
                <li>重置前弹出二次确认对话框</li>
            </ul>
            
            <h3>UI布局优化</h3>
            <ul>
                <li><strong>视觉层次优化：</strong>
                    <ul>
                        <li>板块标题和重置按钮水平排列</li>
                        <li>为颜色设置和阈值设置添加子标题和分隔线</li>
                        <li>优化间距：板块间距35px，设置项间距25px</li>
                    </ul>
                </li>
                <li><strong>设置项排序优化：</strong>
                    <ul>
                        <li>图表标题设置移到颜色设置前面</li>
                        <li>相关设置项归类在一起，层次清晰</li>
                    </ul>
                </li>
                <li><strong>按钮布局优化：</strong>
                    <ul>
                        <li>阈值控制按钮水平排列</li>
                        <li>底部操作按钮右对齐</li>
                    </ul>
                </li>
            </ul>
            
            <h3>BUG修复</h3>
            <ul>
                <li><strong>阈值删除BUG：</strong>修复了open问题单超期统计中删除阈值时导致多个阈值被删除的问题</li>
            </ul>
            
            <h3>交互体验改进</h3>
            <ul>
                <li>所有重置操作都需要确认，防止误操作</li>
                <li>操作完成后在日志中显示成功消息</li>
                <li>重要设置项优先展示，符合用户认知习惯</li>
            </ul>
        `;
    } else if (version === 'v1.1') {
        title = 'V1.1 更新内容';
        content = `
            <h2>
                ${title}
                <button class="btn btn-secondary btn-small changelog-back-btn" onclick="backToChangelogList()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    返回
                </button>
            </h2>
            <p class="changelog-date">发布日期：2026年1月6日</p>
            
            <h3>新增功能</h3>
            <ul>
                <li><strong>tracking问题单超期统计：</strong>新增tracking状态问题单的超期统计报告生成和可视化展示</li>
                <li><strong>单项目问题单统计：</strong>支持查看单个项目的详细问题分布，包括圆环图和堆叠柱状图</li>
                <li><strong>分板块导出：</strong>每个统计板块可单独导出为PDF或PNG格式</li>
                <li><strong>增强的设置界面：</strong>
                    <ul>
                        <li>新增状态颜色设置，可自定义open、tracking、closed的显示颜色</li>
                        <li>分别设置open和tracking问题单的超期阈值和颜色</li>
                        <li>设置持久化保存到本地存储</li>
                    </ul>
                </li>
                <li><strong>更新日志界面：</strong>查看工具的版本更新历史和详细更新内容</li>
            </ul>
            
            <h3>功能改进</h3>
            <ul>
                <li>优化了数据可视化界面的布局和交互</li>
                <li>改进了颜色一致性，所有图表使用统一的颜色方案</li>
                <li>增强了用户界面的美观性和易用性</li>
            </ul>
            
            <h3>向后兼容</h3>
            <ul>
                <li>完全兼容V1.0版本的所有功能</li>
                <li>保持原有的Excel文件解析逻辑</li>
                <li>保持原有的报告格式和内容</li>
            </ul>
        `;
    } else if (version === 'v1.0') {
        title = 'V1.0 初始版本';
        content = `
            <h2>
                ${title}
                <button class="btn btn-secondary btn-small changelog-back-btn" onclick="backToChangelogList()">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="19" y1="12" x2="5" y2="12"></line>
                        <polyline points="12 19 5 12 12 5"></polyline>
                    </svg>
                    返回
                </button>
            </h2>
            <p class="changelog-date">发布日期：2025年12月25日</p>
            
            <h3>核心功能</h3>
            <ul>
                <li><strong>Excel文件上传：</strong>支持拖拽或点击选择单个或多个Excel文件</li>
                <li><strong>自动识别项目：</strong>从文件名或表格内容中自动提取项目名称</li>
                <li><strong>状态统计：</strong>统计各项目中open、tracking、closed状态的问题单数量</li>
                <li><strong>open超期统计：</strong>按责任人统计超期的open问题单</li>
                <li><strong>Excel报告生成：</strong>生成包含表格和图表的Excel统计报告</li>
                <li><strong>Web可视化：</strong>在浏览器中直接查看统计图表和表格</li>
                <li><strong>导出功能：</strong>支持将可视化结果导出为PDF或PNG图片</li>
                <li><strong>自定义设置：</strong>支持自定义文件名、输出目录、超期阈值和颜色</li>
            </ul>
        `;
    }
    
    detailContent.innerHTML = content;
}

function backToChangelogList() {
    const changelogSection = document.getElementById('changelog-section');
    const changelogTitle = document.getElementById('changelog-title');
    const changelogList = document.querySelector('.changelog-list');
    const changelogDetail = document.getElementById('changelog-detail');
    
    // 显示整个section容器
    changelogSection.style.display = 'block';
    changelogDetail.style.display = 'none';
}

// 添加日志
function addLog(message, type = 'info') {
    const logContent = document.getElementById('log-content');
    const entry = document.createElement('div');
    entry.className = `log-entry ${type}`;
    
    const timestamp = new Date().toLocaleTimeString('zh-CN');
    entry.textContent = `[${timestamp}] ${message}`;
    
    logContent.appendChild(entry);
    logContent.scrollTop = logContent.scrollHeight;
}

// 加载文件列表
async function loadFileList() {
    try {
        const response = await fetch('/get_uploaded_files');
        const data = await response.json();
        
        if (data.success) {
            renderFileList(data.files);
        }
    } catch (error) {
        console.error('加载文件列表失败:', error);
    }
}

// 渲染文件列表
function renderFileList(files) {
    const fileList = document.getElementById('file-list');
    
    if (files.length === 0) {
        fileList.innerHTML = '<p class="empty-hint">暂无上传的文件</p>';
        return;
    }
    
    fileList.innerHTML = '';
    
    files.forEach(file => {
        const fileItem = document.createElement('div');
        fileItem.className = 'file-item';
        
        const issueCountText = file.issue_count > 0 ? file.issue_count : '未解析';
        const fileInfo = document.createElement('div');
        fileInfo.className = 'file-info';
        
        const fileIcon = document.createElement('div');
        fileIcon.className = 'file-icon';
        fileIcon.textContent = '📄';
        
        const fileDetails = document.createElement('div');
        fileDetails.className = 'file-details';
        
        const fileName = document.createElement('div');
        fileName.className = 'file-name';
        fileName.textContent = file.filename;
        
        const fileMeta = document.createElement('div');
        fileMeta.className = 'file-meta';
        fileMeta.textContent = `项目: ${file.project_name} | 问题单数: ${issueCountText}`;
        
        fileDetails.appendChild(fileName);
        fileDetails.appendChild(fileMeta);
        fileInfo.appendChild(fileIcon);
        fileInfo.appendChild(fileDetails);
        
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn btn-danger btn-small delete-file-btn';
        deleteBtn.dataset.filename = file.filename;
        deleteBtn.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
            </svg>
        `;
        
        fileItem.appendChild(fileInfo);
        fileItem.appendChild(deleteBtn);
        
        fileList.appendChild(fileItem);
    });
    
    document.querySelectorAll('.delete-file-btn').forEach(btn => {
        btn.addEventListener('click', () => deleteFile(btn.dataset.filename));
    });
}

// 删除单个文件
async function deleteFile(filename) {
    try {
        const response = await fetch('/delete_file', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ filename: filename })
        });
        
        const data = await response.json();
        
        if (data.success) {
            addLog(`✓ ${data.message}`, 'success');
            loadFileList();
            refreshVisualizationAfterDataChange();
        } else {
            addLog(`✗ ${data.message}`, 'error');
        }
    } catch (error) {
        addLog(`删除文件出错: ${error.message}`, 'error');
    }
}

// 清空所有文件
async function clearAllFiles() {
    if (!confirm('确定要清空所有上传的文件和数据吗？此操作不可恢复！')) {
        return;
    }
    
    try {
        const response = await fetch('/clear_all_files', {
            method: 'POST'
        });
        
        const data = await response.json();
        
        if (data.success) {
            addLog(`✓ ${data.message}`, 'success');
            loadFileList();
            refreshVisualizationAfterDataChange(true);
        } else {
            addLog(`✗ ${data.message}`, 'error');
        }
    } catch (error) {
        addLog(`清空文件出错: ${error.message}`, 'error');
    }
}

// 重置输出设置
function resetOutputSettings() {
    if (!confirm('确定要重置输出设置为默认值吗？')) {
        return;
    }
    
    document.getElementById('status-filename').value = '';
    document.getElementById('open-overdue-filename').value = '';
    document.getElementById('tracking-overdue-filename').value = '';
    document.getElementById('output-dir').value = 'output';
    
    currentSettings.statusFilename = '';
    currentSettings.openOverdueFilename = '';
    currentSettings.trackingOverdueFilename = '';
    currentSettings.outputDir = 'output';
    
    markSettingsAsModified();
    addLog('✓ 输出设置已重置为默认值', 'success');
}

// 重置单项目问题单统计设置
function resetSingleProjectSettings() {
    if (!confirm('确定要重置单项目问题单统计设置为默认值吗？')) {
        return;
    }
    
    document.getElementById('single-pie-title').value = '';
    document.getElementById('single-bar-title').value = '';
    document.getElementById('single-open-color').value = DEFAULT_SETTINGS.singleProjectColors.open;
    document.getElementById('single-tracking-color').value = DEFAULT_SETTINGS.singleProjectColors.tracking;
    document.getElementById('single-closed-color').value = DEFAULT_SETTINGS.singleProjectColors.closed;
    
    currentSettings.singleProjectPieTitle = '';
    currentSettings.singleProjectBarTitle = '';
    currentSettings.singleProjectColors = { ...DEFAULT_SETTINGS.singleProjectColors };
    
    refreshColorPalettes();
    markSettingsAsModified();
    addLog('✓ 单项目问题单统计设置已重置为默认值', 'success');
}

// 重置问题单状态统计设置
function resetStatusSettings() {
    if (!confirm('确定要重置问题单状态统计设置为默认值吗？')) {
        return;
    }
    
    document.getElementById('status-chart-title').value = '';
    document.getElementById('status-open-color').value = DEFAULT_SETTINGS.statusColors.open;
    document.getElementById('status-tracking-color').value = DEFAULT_SETTINGS.statusColors.tracking;
    document.getElementById('status-closed-color').value = DEFAULT_SETTINGS.statusColors.closed;
    
    currentSettings.statusChartTitle = '';
    currentSettings.statusColors = { ...DEFAULT_SETTINGS.statusColors };
    
    refreshColorPalettes();
    markSettingsAsModified();
    addLog('✓ 问题单状态统计设置已重置为默认值', 'success');
}

// 重置open问题单超期统计设置
function resetOpenSectionSettings() {
    if (!confirm('确定要重置open问题单超期统计设置为默认值吗？')) {
        return;
    }
    
    document.getElementById('open-chart-title').value = '';
    
    currentSettings.openChartTitle = '';
    currentSettings.openThresholds = [...DEFAULT_SETTINGS.openThresholds];
    currentSettings.openColors = [...DEFAULT_SETTINGS.openColors];
    
    renderThresholds();
    markSettingsAsModified();
    addLog('✓ open问题单超期统计设置已重置为默认值', 'success');
}

// 重置tracking问题单超期统计设置
function resetTrackingSectionSettings() {
    if (!confirm('确定要重置tracking问题单超期统计设置为默认值吗？')) {
        return;
    }
    
    document.getElementById('tracking-chart-title').value = '';
    
    currentSettings.trackingChartTitle = '';
    currentSettings.trackingThresholds = [...DEFAULT_SETTINGS.trackingThresholds];
    currentSettings.trackingColors = [...DEFAULT_SETTINGS.trackingColors];
    
    renderThresholds();
    markSettingsAsModified();
    addLog('✓ tracking问题单超期统计设置已重置为默认值', 'success');
}

// 重置全部设置
function resetAllSettings() {
    if (!confirm('确定要重置全部设置为默认值吗？此操作将清空所有自定义设置！')) {
        return;
    }
    
    // 重置所有设置为默认值
    currentSettings = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    
    // 更新所有输入框
    document.getElementById('status-filename').value = '';
    document.getElementById('open-overdue-filename').value = '';
    document.getElementById('tracking-overdue-filename').value = '';
    document.getElementById('output-dir').value = 'output';
    
    document.getElementById('single-pie-title').value = '';
    document.getElementById('single-bar-title').value = '';
    document.getElementById('single-open-color').value = DEFAULT_SETTINGS.singleProjectColors.open;
    document.getElementById('single-tracking-color').value = DEFAULT_SETTINGS.singleProjectColors.tracking;
    document.getElementById('single-closed-color').value = DEFAULT_SETTINGS.singleProjectColors.closed;
    
    document.getElementById('status-chart-title').value = '';
    document.getElementById('status-open-color').value = DEFAULT_SETTINGS.statusColors.open;
    document.getElementById('status-tracking-color').value = DEFAULT_SETTINGS.statusColors.tracking;
    document.getElementById('status-closed-color').value = DEFAULT_SETTINGS.statusColors.closed;
    
    document.getElementById('open-chart-title').value = '';
    document.getElementById('tracking-chart-title').value = '';
    
    document.getElementById('closure-rate-custom-suffix').value = '';
    document.getElementById('closure-rate-open-color').value = DEFAULT_SETTINGS.closureRateColors.open;
    document.getElementById('closure-rate-tracking-color').value = DEFAULT_SETTINGS.closureRateColors.tracking;
    document.getElementById('closure-rate-closed-color').value = DEFAULT_SETTINGS.closureRateColors.closed;
    
    // 重新渲染阈值
    renderThresholds();
    refreshColorPalettes();
    
    markSettingsAsModified();
    addLog('✓ 全部设置已重置为默认值', 'success');
}

// V1.3新增：问题关闭率统计功能

// 更新

// 渲染问题关闭率统计
function renderClosureRateStats(projectName) {
    if (!globalData || !globalData.closure_rate_stats || !globalData.closure_rate_stats[projectName]) {
        destroyClosureRateCharts();
        // 清空显示
        document.getElementById('closure-rate-charts').innerHTML = '<p class="empty-hint">该项目暂无问题级别数据</p>';
        document.querySelector('#closure-rate-table tbody').innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 20px; color: #999;">该项目暂无问题级别数据</td></tr>';
        return;
    }
    
    const levelStats = globalData.closure_rate_stats[projectName];
    
    // 渲染圆环图
    renderClosureRateCharts(projectName, levelStats);
    
    // 渲染表格
    renderClosureRateTable(levelStats);
}

// 渲染问题关闭率圆环图
function renderClosureRateCharts(projectName, levelStats) {
    const container = document.getElementById('closure-rate-charts');
    destroyClosureRateCharts();
    container.innerHTML = '';
    const renderToken = closureRateRenderToken;
    
    const levelOrder = ['提示', '一般', '严重', '致命'];
    const levelKeys = {
        '提示': 'tip',
        '一般': 'normal',
        '严重': 'serious',
        '致命': 'fatal'
    };
    
    const existingLevels = levelOrder.filter(level => levelStats[level]);
    
    if (existingLevels.length === 0) {
        container.innerHTML = '<p class="empty-hint">该项目暂无问题级别数据</p>';
        return;
    }
    
    // 创建图表容器
    const chartsWrapper = document.createElement('div');
    chartsWrapper.className = 'closure-rate-charts-wrapper';
    chartsWrapper.style.display = 'flex';
    chartsWrapper.style.flexWrap = 'wrap';
    chartsWrapper.style.justifyContent = 'center';
    chartsWrapper.style.gap = '20px';
    chartsWrapper.style.marginBottom = '20px';
    
    existingLevels.forEach(level => {
        const stats = levelStats[level];
        const total = stats.open + stats.tracking + stats.closed;
        
        if (total === 0) return;
        
        const chartDiv = document.createElement('div');
        chartDiv.className = 'closure-rate-chart-item';
        chartDiv.style.flex = '0 0 calc(50% - 20px)';
        chartDiv.style.minWidth = '250px';
        chartDiv.style.maxWidth = '350px';
        
        const canvas = document.createElement('canvas');
        canvas.id = `closure-rate-${level}-chart`;
        chartDiv.appendChild(canvas);
        chartsWrapper.appendChild(chartDiv);
        
        // 生成图表标题
        let chartTitle;
        if (currentSettings.closureRateCustomSuffix) {
            chartTitle = `${projectName}-${level}${currentSettings.closureRateCustomSuffix}`;
        } else {
            chartTitle = `${projectName}-${level}问题关闭率`;
        }
        
        // 创建圆环图
        setTimeout(() => {
            if (renderToken !== closureRateRenderToken || !canvas.isConnected) {
                return;
            }
            const ctx = canvas.getContext('2d');
            const chart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: ['open', 'tracking', 'closed'],
                    datasets: [{
                        data: [stats.open, stats.tracking, stats.closed],
                        backgroundColor: [
                            currentSettings.closureRateColors.open,
                            currentSettings.closureRateColors.tracking,
                            currentSettings.closureRateColors.closed
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: true,
                    plugins: {
                        title: {
                            display: true,
                            text: chartTitle,
                            font: { size: 18, weight: 'bold' }
                        },
                        legend: {
                            position: 'bottom',
                            labels: {
                                font: { size: 14 },
                                padding: 12
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.parsed || 0;
                                    
                                    // Calculate visible total dynamically
                                    let visibleTotal = 0;
                                    const chart = context.chart;
                                    const meta = chart.getDatasetMeta(0);
                                    meta.data.forEach(function(element, index) {
                                        const hidden = chart.legend.legendItems[index].hidden;
                                        if (!hidden) {
                                            visibleTotal += chart.data.datasets[0].data[index];
                                        }
                                    });
                                    
                                    const percentage = visibleTotal > 0 ? ((value / visibleTotal) * 100).toFixed(1) : 0;
                                    return `${label}: ${value} (${percentage}%)`;
                                }
                            },
                            bodyFont: {
                                size: 14
                            }
                        }
                    }
                },
                plugins: [{
                    afterDatasetsDraw: function(chart) {
                        const ctx = chart.ctx;
                        const chartArea = chart.chartArea;
                        const meta = chart.getDatasetMeta(0);
                        
                        // Calculate visible total for percentage recalculation
                        let visibleTotal = 0;
                        meta.data.forEach(function(element, index) {
                            // Check if the data point is visible (not hidden by legend click)
                            const hidden = chart.legend.legendItems[index].hidden;
                            if (!hidden) {
                                visibleTotal += chart.data.datasets[0].data[index];
                            }
                        });
                        
                        meta.data.forEach(function(element, index) {
                            // Skip hidden elements (hidden by legend click)
                            const hidden = chart.legend.legendItems[index].hidden;
                            if (hidden) {
                                return;
                            }
                            
                            const data = chart.data.datasets[0].data[index];
                            if (data > 0) {
                                const percentage = visibleTotal > 0 ? ((data / visibleTotal) * 100).toFixed(1) : 0;
                                
                                const angle = (element.startAngle + element.endAngle) / 2;
                                const radius = (element.innerRadius + element.outerRadius) / 2;
                                const x = element.x + Math.cos(angle) * radius;
                                const y = element.y + Math.sin(angle) * radius;
                                
                                ctx.fillStyle = '#000';
                                ctx.font = 'bold 15px Arial';
                                ctx.textAlign = 'center';
                                ctx.textBaseline = 'middle';
                                
                                ctx.fillText(`${data}`, x, y - 10);
                                ctx.font = 'bold 13px Arial';
                                ctx.fillText(`(${percentage}%)`, x, y + 10);
                            }
                        });
                    }
                }]
            });
            closureRateCharts.push(chart);
        }, 100);
    });
    
    container.appendChild(chartsWrapper);
}

// 渲染问题关闭率表格
function renderClosureRateTable(levelStats) {
    const tbody = document.querySelector('#closure-rate-table tbody');
    tbody.innerHTML = '';
    
    const levelOrder = ['提示', '一般', '严重', '致命'];
    let totalOpen = 0;
    let totalTracking = 0;
    let totalClosed = 0;
    
    levelOrder.forEach(level => {
        if (levelStats[level]) {
            const stats = levelStats[level];
            const row = tbody.insertRow();
            row.insertCell(0).textContent = level;
            row.insertCell(1).textContent = stats.open;
            row.insertCell(2).textContent = stats.tracking;
            row.insertCell(3).textContent = stats.closed;
            row.insertCell(4).textContent = stats.open + stats.tracking + stats.closed;
            
            totalOpen += stats.open;
            totalTracking += stats.tracking;
            totalClosed += stats.closed;
        }
    });
    
    // 添加总计行
    const totalRow = tbody.insertRow();
    totalRow.style.fontWeight = 'bold';
    totalRow.style.background = '#ffffcc';
    const totalCells = [
        totalRow.insertCell(0),
        totalRow.insertCell(1),
        totalRow.insertCell(2),
        totalRow.insertCell(3),
        totalRow.insertCell(4)
    ];
    totalCells[0].textContent = '总计';
    totalCells[1].textContent = totalOpen;
    totalCells[2].textContent = totalTracking;
    totalCells[3].textContent = totalClosed;
    totalCells[4].textContent = totalOpen + totalTracking + totalClosed;
    
    totalCells.forEach(cell => {
        cell.style.textAlign = 'center';
    });
}

// 更新问题关闭率项目选择器
function updateClosureRateProjectSelector(closureRateStats) {
    const selector = document.getElementById('closure-rate-project-selector');
    const previousValue = selector.value;
    selector.innerHTML = '';
    
    const projects = Object.keys(closureRateStats || {});
    
    if (projects.length === 0) {
        destroyClosureRateCharts();
        selector.innerHTML = '<option value="">暂无问题级别数据</option>';
        document.getElementById('closure-rate-charts').innerHTML = '<p class="empty-hint">暂无问题级别数据，请确保Excel文件包含"问题级别"列</p>';
        document.querySelector('#closure-rate-table tbody').innerHTML = '<tr><td colspan="5" style="text-align: center; padding: 20px; color: #999;">暂无问题级别数据</td></tr>';
        return '';
    }
    
    projects.forEach(project => {
        const option = document.createElement('option');
        option.value = project;
        option.textContent = project;
        selector.appendChild(option);
    });
    
    const selectedProject = projects.includes(previousValue) ? previousValue : projects[0];
    selector.value = selectedProject;
    renderClosureRateStats(selectedProject);
    return selectedProject;
}

// 重置问题关闭率设置
function resetClosureRateSettings() {
    if (!confirm('确定要重置问题关闭率设置为默认值吗？')) {
        return;
    }
    
    document.getElementById('closure-rate-custom-suffix').value = '';
    document.getElementById('closure-rate-open-color').value = DEFAULT_SETTINGS.closureRateColors.open;
    document.getElementById('closure-rate-tracking-color').value = DEFAULT_SETTINGS.closureRateColors.tracking;
    document.getElementById('closure-rate-closed-color').value = DEFAULT_SETTINGS.closureRateColors.closed;
    
    currentSettings.closureRateCustomSuffix = '';
    currentSettings.closureRateColors = { ...DEFAULT_SETTINGS.closureRateColors };
    
    refreshColorPalettes();
    markSettingsAsModified();
    addLog('✓ 问题关闭率设置已重置为默认值', 'success');
}
