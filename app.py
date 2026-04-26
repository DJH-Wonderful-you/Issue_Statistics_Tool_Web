from flask import Flask, render_template, request, jsonify, send_file
import os
import sys
import re
from datetime import date, datetime
from openpyxl import Workbook, load_workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.chart.label import DataLabelList
from openpyxl.utils import get_column_letter
import copy
import json
import webbrowser
import threading
import gc
import time

# 获取应用路径（支持打包后的路径）
if getattr(sys, 'frozen', False):
    # 打包后的路径
    application_path = sys._MEIPASS
    # 工作目录设置为可执行文件所在目录
    os.chdir(os.path.dirname(sys.executable))
else:
    # 开发环境路径
    application_path = os.path.dirname(os.path.abspath(__file__))

# 创建Flask应用，指定template和static路径
app = Flask(__name__,
            template_folder=os.path.join(application_path, 'templates'),
            static_folder=os.path.join(application_path, 'static'))

app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['OUTPUT_FOLDER'] = 'output'
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max file size

ALLOWED_EXCEL_EXTENSIONS = {'.xlsx'}
VALID_STATUSES = {'open', 'tracking', 'closed'}

# 确保必要的文件夹存在
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['OUTPUT_FOLDER'], exist_ok=True)

# 全局变量存储解析后的数据
parsed_data = []
parsed_data_lock = threading.RLock()

def is_allowed_excel_file(filename):
    """Return True for workbook formats this app can actually parse."""
    _, ext = os.path.splitext(str(filename or ''))
    return ext.lower() in ALLOWED_EXCEL_EXTENSIONS

def normalize_upload_filename(filename):
    """Keep readable filenames, including Chinese text, while removing unsafe parts."""
    if not filename:
        raise ValueError('文件名不能为空')
    
    # Browser uploads normally send a basename, but folder uploads and some clients can include paths.
    basename = str(filename).replace('\\', '/').split('/')[-1]
    basename = sanitize_filename(basename)
    basename = re.sub(r'[\x00-\x1f]', '_', basename).strip().rstrip('.')
    
    if not basename:
        raise ValueError('文件名无效')
    if not is_allowed_excel_file(basename):
        raise ValueError('文件格式不正确，仅支持.xlsx格式')
    
    stem, _ = os.path.splitext(basename)
    if not stem.strip():
        raise ValueError('文件名无效')
    
    return basename

def safe_join_storage(folder, filename, allowed_extensions=None):
    """Build a path inside a storage folder and reject traversal or absolute paths."""
    if not filename:
        raise ValueError('文件名不能为空')
    
    filename = str(filename).strip()
    if (
        not filename
        or filename in {'.', '..'}
        or '/' in filename
        or '\\' in filename
        or '\x00' in filename
        or os.path.isabs(filename)
        or os.path.basename(filename) != filename
        or sanitize_filename(filename) != filename
        or filename.endswith('.')
    ):
        raise ValueError('文件名不合法')
    
    stem, ext = os.path.splitext(filename)
    if not stem.strip():
        raise ValueError('文件名不合法')
    if allowed_extensions and ext.lower() not in allowed_extensions:
        raise ValueError('文件格式不正确，仅支持.xlsx格式')
    
    base_dir = os.path.abspath(folder)
    filepath = os.path.abspath(os.path.join(base_dir, filename))
    if os.path.commonpath([base_dir, filepath]) != base_dir:
        raise ValueError('文件路径不合法')
    
    return filepath

def build_report_filename(base_name):
    """Create a safe .xlsx report filename from user input or project data."""
    filename = sanitize_filename(str(base_name or '').strip())
    filename = re.sub(r'[\x00-\x1f]', '_', filename).strip().rstrip('.')
    
    if not filename:
        filename = 'report'
    if not filename.lower().endswith('.xlsx'):
        filename += '.xlsx'
    
    safe_join_storage('.', filename, ALLOWED_EXCEL_EXTENSIONS)
    return filename

def resolve_output_dir(output_dir):
    """Validate and create the report output directory."""
    folder = str(output_dir or app.config['OUTPUT_FOLDER']).strip().strip('"')
    if not folder:
        folder = app.config['OUTPUT_FOLDER']
    if '\x00' in folder or re.search(r'[\x00-\x1f]', folder):
        raise ValueError('输出目录不合法')
    
    if not os.path.isabs(folder):
        path_parts = folder.replace('\\', '/').split('/')
        if any(part == '..' for part in path_parts):
            raise ValueError('输出目录不允许使用上级目录')
    
    folder_path = os.path.abspath(os.path.expanduser(folder))
    os.makedirs(folder_path, exist_ok=True)
    if not os.path.isdir(folder_path):
        raise ValueError('输出目录不是有效文件夹')
    
    return folder_path

def parse_issue_datetime(value):
    """Parse common Excel and exported text date formats."""
    if isinstance(value, datetime):
        return value
    if isinstance(value, date):
        return datetime.combine(value, datetime.min.time())
    
    text = str(value or '').strip()
    if not text:
        return None
    
    normalized = text.replace('T', ' ')
    try:
        parsed = datetime.fromisoformat(normalized.replace('Z', '+00:00'))
        if parsed.tzinfo:
            parsed = parsed.astimezone().replace(tzinfo=None)
        return parsed
    except ValueError:
        pass
    
    date_formats = [
        '%Y-%m-%d %H:%M:%S',
        '%Y/%m/%d %H:%M:%S',
        '%Y-%m-%d %H:%M',
        '%Y/%m/%d %H:%M',
        '%Y-%m-%d',
        '%Y/%m/%d',
        '%Y.%m.%d',
        '%Y年%m月%d日',
    ]
    for date_format in date_formats:
        try:
            return datetime.strptime(text, date_format)
        except ValueError:
            continue
    
    return None

def add_parse_warning(warnings, message, max_warnings=20):
    """Record a parse warning for the UI while always printing it to the console."""
    print(f'警告: {message}')
    if len(warnings) < max_warnings:
        warnings.append(message)
    elif len(warnings) == max_warnings:
        warnings.append('还有更多解析警告，已省略显示')

def get_project_names(data_source=None):
    """Return unique project names in a stable order."""
    source = get_parsed_data_snapshot() if data_source is None else data_source
    return sorted({data['project_name'] for data in source})

def get_parsed_data_snapshot():
    """Return an isolated snapshot of parsed data for read-only calculations."""
    with parsed_data_lock:
        return copy.deepcopy(parsed_data)

def load_existing_files():
    """启动时加载已存在的文件"""
    global parsed_data
    loaded_data = []
    
    upload_folder = app.config['UPLOAD_FOLDER']
    if not os.path.exists(upload_folder):
        return
    
    for filename in os.listdir(upload_folder):
        if is_allowed_excel_file(filename):
            try:
                filepath = os.path.join(upload_folder, filename)
                data = parse_excel(filepath, filename)
                data['original_filename'] = filename
                loaded_data.append(data)
                print(f'已加载文件: {filename}, 问题单数: {data["total_issues"]}')
            except Exception as e:
                print(f'加载文件 {filename} 失败: {str(e)}')
    
    with parsed_data_lock:
        parsed_data = loaded_data

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_files():
    global parsed_data
    
    if 'files[]' not in request.files:
        return jsonify({'success': False, 'message': '没有选择文件'})
    
    files = request.files.getlist('files[]')
    results = []
    
    with parsed_data_lock:
        # 获取已存在的文件名列表（用于避免重复）
        existing_files = {
            filename for filename in os.listdir(app.config['UPLOAD_FOLDER'])
            if is_allowed_excel_file(filename)
        }
        existing_files.update(
            data.get('original_filename') for data in parsed_data
            if data.get('original_filename')
        )
        
        for file in files:
            if file.filename == '':
                continue
                
            if not is_allowed_excel_file(file.filename):
                results.append({
                    'filename': file.filename,
                    'success': False,
                    'message': '文件格式不正确，仅支持.xlsx格式'
                })
                continue
            
            try:
                filename = normalize_upload_filename(file.filename)
                filepath = safe_join_storage(app.config['UPLOAD_FOLDER'], filename, ALLOWED_EXCEL_EXTENSIONS)
                
                # 检查文件是否已存在
                if filename in existing_files:
                    # 文件已存在，先删除旧数据
                    parsed_data = [data for data in parsed_data 
                                 if data.get('original_filename') != filename]
                
                file.save(filepath)
                
                # 解析Excel文件
                data = parse_excel(filepath, filename)
                data['original_filename'] = filename  # 保存原始文件名
                parsed_data.append(data)
                existing_files.add(filename)
                
                results.append({
                    'filename': filename,
                    'success': True,
                    'message': f'文件上传成功，解析到{data["total_issues"]}条问题单',
                    'warnings': data.get('warnings', [])
                })
                
            except Exception as e:
                results.append({
                    'filename': file.filename,
                    'success': False,
                    'message': f'文件解析失败: {str(e)}'
                })
            finally:
                try:
                    file.close()
                except Exception:
                    pass
    
    return jsonify({'success': True, 'results': results})

def parse_excel(filepath, filename):
    """解析Excel文件"""
    wb = load_workbook(filepath, data_only=True)
    ws = wb.active
    # openpyxl keeps the xlsx zip handle open on Windows unless it is closed.
    wb.close()
    
    # 提取项目名称
    project_name = extract_project_name(filename, ws)
    
    # 查找必需的列和可选的列
    headers = {}
    for col in range(1, ws.max_column + 1):
        cell_value = ws.cell(1, col).value
        if cell_value:
            if '问题状态' in str(cell_value):
                headers['status'] = col
            elif '责任人' in str(cell_value):
                headers['assignee'] = col
            elif '提单时间' in str(cell_value):
                headers['create_time'] = col
            elif '问题级别' in str(cell_value):
                headers['issue_level'] = col
    
    # 验证必需列
    required = ['status', 'assignee', 'create_time']
    missing = [col for col in required if col not in headers]
    if missing:
        wb.close()
        raise Exception(f'缺少必需列: {", ".join(missing)}')
    
    # 检查是否有问题级别列
    has_issue_level = 'issue_level' in headers
    if not has_issue_level:
        print(f'警告: 文件 {filename} 不包含"问题级别"列，将跳过问题关闭率统计')
    
    # 解析数据
    issues = []
    warnings = []
    for row in range(2, ws.max_row + 1):
        status = ws.cell(row, headers['status']).value
        assignee = ws.cell(row, headers['assignee']).value
        create_time = ws.cell(row, headers['create_time']).value
        
        if not status or not assignee or not create_time:
            continue
        
        # 标准化状态
        status = normalize_status(status)
        if status not in VALID_STATUSES:
            add_parse_warning(warnings, f'第{row}行的问题状态"{status}"不在有效范围内，已跳过')
            continue
        
        # 解析时间
        create_date = parse_issue_datetime(create_time)
        if not create_date:
            add_parse_warning(warnings, f'第{row}行的提单时间"{create_time}"无法识别，已跳过')
            continue
        
        # 解析问题级别（如果存在）
        issue_level = None
        if has_issue_level:
            level_value = ws.cell(row, headers['issue_level']).value
            if level_value:
                level_str = str(level_value).strip()
                if level_str in ['提示', '一般', '严重', '致命']:
                    issue_level = level_str
                else:
                    add_parse_warning(warnings, f'第{row}行的问题级别"{level_str}"不在有效范围内，将不计入问题关闭率')
        
        issues.append({
            'status': status,
            'assignee': str(assignee).strip(),
            'create_time': create_date,
            'issue_level': issue_level
        })
    
    result = {
        'project_name': project_name,
        'issues': issues,
        'total_issues': len(issues),
        'has_issue_level': has_issue_level,
        'warnings': warnings
    }
    wb.close()
    return result

def extract_project_name(filename, worksheet):
    """从文件名或表格中提取项目名称"""
    # 尝试从文件名提取（标准格式：【项目名称】研发测试问题）
    match = re.search(r'【(.+?)】研发测试问题', filename)
    if match:
        return match.group(1)
    
    # 尝试从文件名提取（简化格式：项目名称研发测试问题）
    match = re.search(r'(.+?)研发测试问题', filename)
    if match:
        project = match.group(1).strip()
        if project:
            return project
    
    # 尝试从表格中提取（查找"项目名称"列）
    project_col = None
    for col in range(1, min(worksheet.max_column + 1, 20)):
        cell_value = worksheet.cell(1, col).value
        if cell_value and '项目名称' in str(cell_value):
            project_col = col
            break
    
    if project_col:
        # 获取第一个非空的项目名称值
        for row in range(2, min(worksheet.max_row + 1, 100)):
            project_value = worksheet.cell(row, project_col).value
            if project_value and str(project_value).strip():
                return str(project_value).strip()
    
    # 使用文件名（去除扩展名）
    return os.path.splitext(filename)[0]

def normalize_status(status):
    """标准化状态值"""
    status_str = str(status).lower().strip()
    if 'open' in status_str:
        return 'open'
    elif 'tracking' in status_str or 'track' in status_str:
        return 'tracking'
    elif 'closed' in status_str or 'close' in status_str:
        return 'closed'
    return status_str

def remove_file_safely(filepath, retries=5, delay=0.2):
    """Remove a file with a short retry window for Windows file locks."""
    last_error = None
    for _ in range(retries):
        try:
            gc.collect()
            os.remove(filepath)
            return
        except PermissionError as e:
            last_error = e
            time.sleep(delay)
    if last_error:
        raise last_error

@app.route('/generate_status_report', methods=['POST'])
def generate_status_report():
    """生成状态统计报告"""
    try:
        data = request.json
        custom_filename = data.get('filename', '')
        output_dir_raw = data.get('output_dir', app.config['OUTPUT_FOLDER'])
        chart_title = data.get('chart_title', '')
        colors = data.get('colors', {'open': '#FF0000', 'tracking': '#FFFF00', 'closed': '#808080'})
        data_snapshot = get_parsed_data_snapshot()
        
        if not data_snapshot:
            return jsonify({'success': False, 'message': '没有可用的数据，请先上传文件'})
        output_dir = resolve_output_dir(output_dir_raw)
        project_names = get_project_names(data_snapshot)
        
        # 统计数据
        stats = calculate_status_statistics(data_snapshot)
        
        # 生成图表标题
        if chart_title:
            final_chart_title = chart_title
        elif len(project_names) == 1:
            final_chart_title = f'{project_names[0]}项目问题单状态统计'
        else:
            final_chart_title = '各项目问题单状态统计'
        
        # 生成文件名
        if custom_filename:
            filename = build_report_filename(custom_filename)
        elif len(project_names) == 1:
            filename = build_report_filename(f'{project_names[0]}项目问题单状态统计')
        else:
            filename = build_report_filename('各项目问题单状态统计')
        
        filepath = safe_join_storage(output_dir, filename, ALLOWED_EXCEL_EXTENSIONS)
        
        # 创建Excel报告
        create_status_excel(stats, filepath, final_chart_title, colors)
        
        return jsonify({
            'success': True,
            'message': f'状态统计报告生成成功',
            'filepath': filepath,
            'filename': filename
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'生成报告失败: {str(e)}'})

def calculate_status_statistics(data_source=None):
    """计算状态统计数据"""
    source = get_parsed_data_snapshot() if data_source is None else data_source
    project_stats = {}
    total_open = 0
    total_tracking = 0
    total_closed = 0
    
    for project_data in source:
        project_name = project_data['project_name']
        issues = project_data['issues']
        stats = project_stats.setdefault(project_name, {
            'project': project_name,
            'open': 0,
            'tracking': 0,
            'closed': 0,
            'total': 0
        })
        
        open_count = sum(1 for issue in issues if issue['status'] == 'open')
        tracking_count = sum(1 for issue in issues if issue['status'] == 'tracking')
        closed_count = sum(1 for issue in issues if issue['status'] == 'closed')
        
        stats['open'] += open_count
        stats['tracking'] += tracking_count
        stats['closed'] += closed_count
        stats['total'] += open_count + tracking_count + closed_count
        
        total_open += open_count
        total_tracking += tracking_count
        total_closed += closed_count
    
    # 按项目名称字母顺序排序
    stats = sorted(project_stats.values(), key=lambda x: x['project'])
    
    return {
        'projects': stats,
        'total': {
            'open': total_open,
            'tracking': total_tracking,
            'closed': total_closed,
            'total': total_open + total_tracking + total_closed
        }
    }

def create_status_excel(stats, filepath, chart_title, colors):
    """创建状态统计Excel报告"""
    wb = Workbook()
    ws = wb.active
    ws.title = '状态统计'
    
    # 定义边框样式
    thin_border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )
    
    # 写入表头
    headers = ['项目', 'open', 'tracking', 'closed', '总计']
    for col, header in enumerate(headers, 1):
        cell = ws.cell(1, col, header)
        cell.font = Font(bold=True, size=12)
        cell.alignment = Alignment(horizontal='center', vertical='center')
        cell.fill = PatternFill(start_color='D3D3D3', end_color='D3D3D3', fill_type='solid')
        cell.border = thin_border
    
    # 写入数据
    row = 2
    for project in stats['projects']:
        ws.cell(row, 1, project['project']).alignment = Alignment(horizontal='center', vertical='center')
        ws.cell(row, 1).border = thin_border
        # 将0值替换为None（空值），这样图表中就不会显示0
        ws.cell(row, 2, project['open'] if project['open'] != 0 else None).alignment = Alignment(horizontal='center', vertical='center')
        ws.cell(row, 2).border = thin_border
        ws.cell(row, 3, project['tracking'] if project['tracking'] != 0 else None).alignment = Alignment(horizontal='center', vertical='center')
        ws.cell(row, 3).border = thin_border
        ws.cell(row, 4, project['closed'] if project['closed'] != 0 else None).alignment = Alignment(horizontal='center', vertical='center')
        ws.cell(row, 4).border = thin_border
        ws.cell(row, 5, project['total']).alignment = Alignment(horizontal='center', vertical='center')
        ws.cell(row, 5).border = thin_border
        row += 1
    
    # 写入总计行
    total_row = row
    ws.cell(total_row, 1, '总计').alignment = Alignment(horizontal='center', vertical='center')
    ws.cell(total_row, 2, stats['total']['open']).alignment = Alignment(horizontal='center', vertical='center')
    ws.cell(total_row, 3, stats['total']['tracking']).alignment = Alignment(horizontal='center', vertical='center')
    ws.cell(total_row, 4, stats['total']['closed']).alignment = Alignment(horizontal='center', vertical='center')
    ws.cell(total_row, 5, stats['total']['total']).alignment = Alignment(horizontal='center', vertical='center')
    
    for col in range(1, 6):
        cell = ws.cell(total_row, col)
        cell.font = Font(bold=True)
        cell.fill = PatternFill(start_color='FFFF00', end_color='FFFF00', fill_type='solid')
        cell.border = thin_border
    
    # 调整列宽
    ws.column_dimensions['A'].width = 20
    for col in ['B', 'C', 'D', 'E']:
        ws.column_dimensions[col].width = 12
    
    # 创建图表
    chart = BarChart()
    chart.type = 'bar'
    chart.grouping = 'stacked'
    chart.overlap = 100
    chart.title = chart_title
    chart.y_axis.title = '问题单数量'
    chart.x_axis.title = '项目'
    
    # 添加数据
    data = Reference(ws, min_col=2, min_row=1, max_row=total_row-1, max_col=4)
    cats = Reference(ws, min_col=1, min_row=2, max_row=total_row-1)
    chart.add_data(data, titles_from_data=True)
    chart.set_categories(cats)
    
    # 设置颜色
    chart.series[0].graphicalProperties.solidFill = colors['open'].replace('#', '')  # open
    chart.series[1].graphicalProperties.solidFill = colors['tracking'].replace('#', '')  # tracking
    chart.series[2].graphicalProperties.solidFill = colors['closed'].replace('#', '')  # closed
    
    # 显示数据标签（只显示非0值）
    for series in chart.series:
        series.dLbls = DataLabelList()
        series.dLbls.showVal = True
        series.dLbls.showLegendKey = False
        series.dLbls.showCatName = False
        series.dLbls.showSerName = False
        # 设置数据标签格式，0值不显示
        series.dLbls.number_format = '#'
    
    chart.height = 15
    chart.width = 25
    
    ws.add_chart(chart, 'G2')
    
    wb.save(filepath)

@app.route('/generate_overdue_report', methods=['POST'])
def generate_overdue_report():
    """生成超期统计报告（包括open和tracking）"""
    try:
        data = request.json
        open_custom_filename = data.get('open_filename', '')
        tracking_custom_filename = data.get('tracking_filename', '')
        output_dir_raw = data.get('output_dir', app.config['OUTPUT_FOLDER'])
        open_thresholds = data.get('open_thresholds', [7, 15, 30])
        open_colors = data.get('open_colors', ['#FFFF00', '#FFA500', '#FF0000'])
        open_chart_title = data.get('open_chart_title', '')
        tracking_thresholds = data.get('tracking_thresholds', [7, 15, 30])
        tracking_colors = data.get('tracking_colors', ['#FFFF00', '#FFA500', '#FF0000'])
        tracking_chart_title = data.get('tracking_chart_title', '')
        data_snapshot = get_parsed_data_snapshot()
        
        if not data_snapshot:
            return jsonify({'success': False, 'message': '没有可用的数据，请先上传文件'})
        output_dir = resolve_output_dir(output_dir_raw)
        project_names = get_project_names(data_snapshot)
        
        # 统计open超期数据
        open_stats = calculate_overdue_statistics(open_thresholds, 'open', data_snapshot)
        
        # 统计tracking超期数据
        tracking_stats = calculate_overdue_statistics(tracking_thresholds, 'tracking', data_snapshot)
        
        # 生成open问题单超期统计图表标题
        if open_chart_title:
            final_open_chart_title = open_chart_title
        elif len(project_names) == 1:
            final_open_chart_title = f'{project_names[0]}项目open问题单超期统计'
        else:
            final_open_chart_title = '各项目open问题单超期统计'
        
        # 生成tracking问题单超期统计图表标题
        if tracking_chart_title:
            final_tracking_chart_title = tracking_chart_title
        elif len(project_names) == 1:
            final_tracking_chart_title = f'{project_names[0]}项目tracking问题单超期统计'
        else:
            final_tracking_chart_title = '各项目tracking问题单超期统计'
        
        # 生成open问题单超期统计文件名
        if open_custom_filename:
            open_filename = build_report_filename(open_custom_filename)
        elif len(project_names) == 1:
            open_filename = build_report_filename(f'{project_names[0]}项目open问题单超期统计')
        else:
            open_filename = build_report_filename('各项目open问题单超期统计')
        
        # 生成tracking问题单超期统计文件名
        if tracking_custom_filename:
            tracking_filename = build_report_filename(tracking_custom_filename)
        elif len(project_names) == 1:
            tracking_filename = build_report_filename(f'{project_names[0]}项目tracking问题单超期统计')
        else:
            tracking_filename = build_report_filename('各项目tracking问题单超期统计')
        
        open_filepath = safe_join_storage(output_dir, open_filename, ALLOWED_EXCEL_EXTENSIONS)
        tracking_filepath = safe_join_storage(output_dir, tracking_filename, ALLOWED_EXCEL_EXTENSIONS)
        
        # 创建Excel报告
        create_overdue_excel(open_stats, open_filepath, final_open_chart_title, open_thresholds, open_colors)
        create_overdue_excel(tracking_stats, tracking_filepath, final_tracking_chart_title, tracking_thresholds, tracking_colors)
        
        return jsonify({
            'success': True,
            'message': f'超期统计报告生成成功',
            'open_filepath': open_filepath,
            'open_filename': open_filename,
            'tracking_filepath': tracking_filepath,
            'tracking_filename': tracking_filename
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'生成报告失败: {str(e)}'})

def calculate_overdue_statistics(thresholds, status='open', data_source=None):
    """计算超期统计数据"""
    source = get_parsed_data_snapshot() if data_source is None else data_source
    stats_by_assignee = {}
    current_date = datetime.now()
    
    for project_data in source:
        project_name = project_data['project_name']
        issues = project_data['issues']
        
        # 根据status参数筛选问题
        filtered_issues = [issue for issue in issues if issue['status'] == status]
        
        # 按责任人分组
        for issue in filtered_issues:
            assignee = issue['assignee']
            days_overdue = (current_date - issue['create_time']).days
            
            stats_key = (project_name, assignee)
            if stats_key not in stats_by_assignee:
                stats_by_assignee[stats_key] = {
                    'project': project_name,
                    'assignee': assignee,
                    'counts': {threshold: 0 for threshold in thresholds}
                }
            
            # 分类到对应的超期阈值
            for threshold in sorted(thresholds, reverse=True):
                if days_overdue >= threshold:
                    stats_by_assignee[stats_key]['counts'][threshold] += 1
                    break
    
    # 按项目名称字母顺序排序，同一项目内按责任人字母顺序排序
    stats = list(stats_by_assignee.values())
    stats.sort(key=lambda x: (x['project'], x['assignee']))
    
    return stats

def create_overdue_excel(stats, filepath, chart_title, thresholds, colors):
    """创建超期统计Excel报告"""
    wb = Workbook()
    ws = wb.active
    ws.title = '超期统计'
    
    # 定义边框样式
    thin_border = Border(
        left=Side(style='thin'),
        right=Side(style='thin'),
        top=Side(style='thin'),
        bottom=Side(style='thin')
    )
    
    # 写入表头
    ws.merge_cells(start_row=1, start_column=1, end_row=2, end_column=1)
    ws.cell(1, 1, '项目')
    ws.merge_cells(start_row=1, start_column=2, end_row=2, end_column=2)
    ws.cell(1, 2, '责任人')
    
    # 根据status参数确定表头文本
    header_text = 'tracking问题单数量' if 'tracking' in chart_title.lower() else 'open问题单数量'
    ws.merge_cells(start_row=1, start_column=3, end_row=1, end_column=2+len(thresholds))
    ws.cell(1, 3, header_text)
    
    for i, threshold in enumerate(thresholds, 3):
        ws.cell(2, i, f'>={threshold}天')
    
    # 设置表头样式
    for row in [1, 2]:
        for col in range(1, 3 + len(thresholds)):
            cell = ws.cell(row, col)
            cell.font = Font(bold=True, size=11)
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.fill = PatternFill(start_color='D3D3D3', end_color='D3D3D3', fill_type='solid')
            cell.border = thin_border
    
    # 写入数据
    row = 3
    current_project = None
    project_start_row = 3
    
    for stat in stats:
        if current_project != stat['project']:
            if current_project is not None and row > project_start_row:
                ws.merge_cells(start_row=project_start_row, start_column=1, end_row=row-1, end_column=1)
            current_project = stat['project']
            project_start_row = row
        
        ws.cell(row, 1, stat['project']).alignment = Alignment(horizontal='center', vertical='center')
        ws.cell(row, 1).border = thin_border
        # 修改为"项目-负责人"的显示模式
        ws.cell(row, 2, f"{stat['project']}-{stat['assignee']}").alignment = Alignment(horizontal='center', vertical='center')
        ws.cell(row, 2).border = thin_border
        
        for i, threshold in enumerate(thresholds, 3):
            # 将0值替换为None（空值），这样图表中就不会显示0
            count_value = stat['counts'].get(threshold, 0)
            cell = ws.cell(row, i, count_value if count_value != 0 else None)
            cell.alignment = Alignment(horizontal='center', vertical='center')
            cell.border = thin_border
        
        row += 1
    
    # 合并最后一个项目的单元格
    if row > project_start_row:
        ws.merge_cells(start_row=project_start_row, start_column=1, end_row=row-1, end_column=1)
    
    # 为所有合并的项目单元格添加居中对齐
    for r in range(3, row):
        ws.cell(r, 1).alignment = Alignment(horizontal='center', vertical='center')
    
    # 调整列宽
    ws.column_dimensions['A'].width = 20
    ws.column_dimensions['B'].width = 15
    for i in range(len(thresholds)):
        ws.column_dimensions[get_column_letter(3 + i)].width = 12
    
    # 创建图表
    if len(stats) > 0:
        chart = BarChart()
        chart.type = 'bar'
        chart.grouping = 'stacked'
        chart.overlap = 100
        chart.title = chart_title
        chart.y_axis.title = '问题单数量'
        chart.x_axis.title = '项目-负责人'
        
        data = Reference(ws, min_col=3, min_row=2, max_row=row-1, max_col=2+len(thresholds))
        cats = Reference(ws, min_col=2, min_row=3, max_row=row-1)
        chart.add_data(data, titles_from_data=True)
        chart.set_categories(cats)
        
        # 设置颜色
        for i, color in enumerate(colors[:len(thresholds)]):
            if i < len(chart.series):
                chart.series[i].graphicalProperties.solidFill = color.replace('#', '')
        
        # 显示数据标签
        for series in chart.series:
            series.dLbls = DataLabelList()
            series.dLbls.showVal = True
        
        chart.height = max(15, len(stats) * 0.5)
        chart.width = 25
        
        ws.add_chart(chart, f'{get_column_letter(3 + len(thresholds) + 2)}2')
    
    wb.save(filepath)

@app.route('/get_statistics', methods=['GET'])
def get_statistics():
    """获取统计数据用于Web可视化"""
    try:
        data_snapshot = get_parsed_data_snapshot()
        if not data_snapshot:
            return jsonify({'success': False, 'message': '没有可用的数据'})
        
        status_stats = calculate_status_statistics(data_snapshot)
        
        open_thresholds = request.args.getlist('open_thresholds[]', type=int)
        if not open_thresholds:
            open_thresholds = [7, 15, 30]
        
        tracking_thresholds = request.args.getlist('tracking_thresholds[]', type=int)
        if not tracking_thresholds:
            tracking_thresholds = [7, 15, 30]
        
        open_overdue_stats = calculate_overdue_statistics(open_thresholds, 'open', data_snapshot)
        tracking_overdue_stats = calculate_overdue_statistics(tracking_thresholds, 'tracking', data_snapshot)
        
        # 计算单项目统计
        single_project_stats = calculate_single_project_statistics(data_snapshot)
        
        # 计算问题关闭率统计
        closure_rate_stats = calculate_closure_rate_statistics(data_snapshot)
        
        return jsonify({
            'success': True,
            'status_stats': status_stats,
            'open_overdue_stats': open_overdue_stats,
            'tracking_overdue_stats': tracking_overdue_stats,
            'open_thresholds': open_thresholds,
            'tracking_thresholds': tracking_thresholds,
            'single_project_stats': single_project_stats,
            'closure_rate_stats': closure_rate_stats,
            'projects': get_project_names(data_snapshot)
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'获取统计数据失败: {str(e)}'})

def sanitize_filename(filename):
    """清理文件名中的非法字符"""
    illegal_chars = r'[<>:"/\\|?*]'
    return re.sub(illegal_chars, '_', filename)

def calculate_single_project_statistics(data_source=None):
    """计算单项目统计数据"""
    source = get_parsed_data_snapshot() if data_source is None else data_source
    project_stats = {}
    
    for project_data in source:
        project_name = project_data['project_name']
        issues = project_data['issues']
        project_entry = project_stats.setdefault(project_name, {
            'assignees': {},
            'total': {'open': 0, 'tracking': 0, 'closed': 0, 'total': 0}
        })
        assignee_stats = project_entry['assignees']
        
        # 按责任人分组统计
        for issue in issues:
            assignee = issue['assignee']
            status = issue['status']
            if status not in VALID_STATUSES:
                continue
            
            if assignee not in assignee_stats:
                assignee_stats[assignee] = {'open': 0, 'tracking': 0, 'closed': 0}
            
            assignee_stats[assignee][status] += 1
    
    for project_entry in project_stats.values():
        assignee_stats = project_entry['assignees']
        total_open = sum(stats['open'] for stats in assignee_stats.values())
        total_tracking = sum(stats['tracking'] for stats in assignee_stats.values())
        total_closed = sum(stats['closed'] for stats in assignee_stats.values())
        project_entry['total'] = {
            'open': total_open,
            'tracking': total_tracking,
            'closed': total_closed,
            'total': total_open + total_tracking + total_closed
        }
    
    return project_stats

def calculate_closure_rate_statistics(data_source=None):
    """计算问题关闭率统计数据"""
    source = get_parsed_data_snapshot() if data_source is None else data_source
    closure_rate_stats = {}
    
    for project_data in source:
        project_name = project_data['project_name']
        issues = project_data['issues']
        has_issue_level = project_data.get('has_issue_level', False)
        
        # 如果没有问题级别列，跳过该项目
        if not has_issue_level:
            continue
        
        # 按问题级别分组统计
        level_stats = closure_rate_stats.setdefault(project_name, {})
        for issue in issues:
            issue_level = issue.get('issue_level')
            if not issue_level:
                continue
            
            status = issue['status']
            if status not in VALID_STATUSES:
                continue
            
            if issue_level not in level_stats:
                level_stats[issue_level] = {'open': 0, 'tracking': 0, 'closed': 0}
            
            level_stats[issue_level][status] += 1
    
    closure_rate_stats = {
        project: level_stats
        for project, level_stats in closure_rate_stats.items()
        if level_stats
    }
    
    return closure_rate_stats

@app.route('/download/<filename>')
def download_file(filename):
    """下载生成的报告文件"""
    try:
        filepath = safe_join_storage(app.config['OUTPUT_FOLDER'], filename, ALLOWED_EXCEL_EXTENSIONS)
    except ValueError:
        return jsonify({'success': False, 'message': '文件名不合法'}), 400
    
    if os.path.exists(filepath):
        return send_file(filepath, as_attachment=True)
    return jsonify({'success': False, 'message': '文件不存在'}), 404

@app.route('/get_uploaded_files', methods=['GET'])
def get_uploaded_files():
    """获取已上传的文件列表"""
    try:
        files = []
        upload_folder = app.config['UPLOAD_FOLDER']
        
        with parsed_data_lock:
            if os.path.exists(upload_folder):
                for filename in os.listdir(upload_folder):
                    if is_allowed_excel_file(filename):
                        filepath = safe_join_storage(upload_folder, filename, ALLOWED_EXCEL_EXTENSIONS)
                        file_size = os.path.getsize(filepath)
                        file_time = os.path.getmtime(filepath)
                        
                        # 从parsed_data中获取问题单数量和项目名称
                        issue_count = 0
                        project_name = ''
                        for data in parsed_data:
                            if data.get('original_filename') == filename:
                                issue_count = data.get('total_issues', 0)
                                project_name = data.get('project_name', '')
                                break
                        
                        # 如果没有找到，尝试从文件名提取项目名称
                        if not project_name:
                            match = re.search(r'(.+?)研发测试问题', filename)
                            project_name = match.group(1).replace('【', '').replace('】', '') if match else os.path.splitext(filename)[0]
                        
                        files.append({
                            'filename': filename,
                            'size': file_size,
                            'upload_time': datetime.fromtimestamp(file_time).strftime('%Y-%m-%d %H:%M:%S'),
                            'issue_count': issue_count,
                            'project_name': project_name
                        })
        
        # 按上传时间倒序排列
        files.sort(key=lambda x: x['upload_time'], reverse=True)
        
        return jsonify({
            'success': True,
            'files': files,
            'count': len(files)
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'获取文件列表失败: {str(e)}'})

@app.route('/delete_file', methods=['POST'])
def delete_file():
    """删除单个上传的文件"""
    try:
        data = request.json
        filename = data.get('filename')
        
        if not filename:
            return jsonify({'success': False, 'message': '文件名不能为空'})
        
        try:
            filepath = safe_join_storage(app.config['UPLOAD_FOLDER'], filename, ALLOWED_EXCEL_EXTENSIONS)
        except ValueError:
            return jsonify({'success': False, 'message': '文件名不合法'}), 400
        
        # 同时从内存中移除对应的数据
        global parsed_data
        with parsed_data_lock:
            if not os.path.exists(filepath):
                return jsonify({'success': False, 'message': '文件不存在'})
            
            remove_file_safely(filepath)
            
            # 精确匹配原始文件名，避免项目名包含关系导致误删其他文件的数据
            parsed_data = [data for data in parsed_data 
                          if data.get('original_filename') != filename]
        
        return jsonify({
            'success': True,
            'message': f'文件 {filename} 已删除'
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'删除文件失败: {str(e)}'})

@app.route('/clear_all_files', methods=['POST'])
def clear_all_files():
    """清空所有上传的文件和数据"""
    try:
        global parsed_data
        deleted_count = 0
        
        # 删除uploads文件夹中的所有文件
        upload_folder = app.config['UPLOAD_FOLDER']
        with parsed_data_lock:
            if os.path.exists(upload_folder):
                for filename in os.listdir(upload_folder):
                    if is_allowed_excel_file(filename):
                        filepath = safe_join_storage(upload_folder, filename, ALLOWED_EXCEL_EXTENSIONS)
                        remove_file_safely(filepath)
                        deleted_count += 1
            
            # 清空内存中的数据
            parsed_data = []
        
        return jsonify({
            'success': True,
            'message': f'已清空所有数据，共删除 {deleted_count} 个文件'
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': f'清空数据失败: {str(e)}'})

def open_browser():
    """延迟打开浏览器"""
    import time
    time.sleep(1.5)  # 等待服务器启动
    webbrowser.open('http://127.0.0.1:5000')

if __name__ == '__main__':
    # 启动时加载已存在的文件
    load_existing_files()
    
    # 判断是否为打包后的环境
    is_frozen = getattr(sys, 'frozen', False)
    
    if is_frozen:
        # 打包后的环境：自动打开浏览器，不显示调试信息
        print('=' * 60)
        print('研发测试问题统计工具 V1.7')
        print('=' * 60)
        print('正在启动服务器...')
        print('服务器地址: http://127.0.0.1:5000')
        print('浏览器将自动打开，如未打开请手动访问上述地址')
        print('按 Ctrl+C 可以停止服务器')
        print('=' * 60)
        
        # 在新线程中打开浏览器
        threading.Thread(target=open_browser, daemon=True).start()
        
        # 启动Flask应用（不显示调试信息）
        app.run(host='127.0.0.1', port=5000, debug=False)
    else:
        # 开发环境：显示调试信息
        app.run(debug=True, host='127.0.0.1', port=5000)
