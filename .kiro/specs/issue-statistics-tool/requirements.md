# 需求文档 - 研发测试问题统计工具

## 简介

研发测试问题统计工具是一个本地离线Web应用，用于统计和可视化展示公司项目中问题单的状态。该工具通过解析Excel文件中的问题单数据，生成统计报告和图表，帮助团队快速了解项目问题的整体情况和超期状态。

## 术语表

- **System**: 研发测试问题统计工具Web应用
- **User**: 使用该工具的研发测试人员
- **Issue**: 问题单，记录在Excel文件中的测试问题
- **Project**: 项目，问题单所属的项目
- **Status**: 问题状态，包括open、tracking、closed三种状态
- **Overdue**: 超期，问题单从提单时间到当前时间超过设定阈值
- **Excel_Report**: Excel格式的统计报告文件
- **Visualization**: 在Web界面中展示的图表和表格

## 需求

### 需求1：Excel文件上传

**用户故事：** 作为用户，我希望能够上传Excel文件，以便系统能够读取和分析问题单数据。

#### 验收标准

1. WHEN 用户拖拽单个或多个Excel文件到上传区域，THEN THE System SHALL 接收并解析这些文件
2. WHEN 用户点击选择文件按钮，THEN THE System SHALL 打开文件选择对话框并允许选择单个或多个Excel文件
3. WHEN 用户上传的文件格式为.xlsx或.xls，THEN THE System SHALL 成功解析文件内容
4. WHEN 用户上传的文件格式不是Excel格式，THEN THE System SHALL 拒绝上传并显示错误提示
5. WHEN 文件上传成功，THEN THE System SHALL 在日志区域显示上传成功的消息

### 需求2：项目名称识别

**用户故事：** 作为用户，我希望系统能够自动识别项目名称，以便正确分类和统计不同项目的问题单。

#### 验收标准

1. WHEN Excel文件名符合"【项目名称】研发测试问题"格式，THEN THE System SHALL 从文件名中提取项目名称
2. WHEN Excel文件名不符合标准格式，THEN THE System SHALL 从Excel表格的"项目名称"列中提取项目名称
3. IF 文件名和表格中都无法获取项目名称，THEN THE System SHALL 使用文件名作为项目名称并记录警告日志

### 需求3：问题单数据解析

**用户故事：** 作为用户，我希望系统能够正确解析Excel文件中的问题单数据，以便进行后续的统计分析。

#### 验收标准

1. WHEN Excel文件包含"问题状态"列，THEN THE System SHALL 提取每个问题单的状态信息
2. WHEN Excel文件包含"责任人"列，THEN THE System SHALL 提取每个问题单的责任人信息
3. WHEN Excel文件包含"提单时间"列，THEN THE System SHALL 提取并解析每个问题单的提单时间
4. IF Excel文件缺少必需列（问题状态、责任人、提单时间），THEN THE System SHALL 拒绝解析并显示错误提示
5. WHEN 问题状态值为"open"、"tracking"或"closed"之外的值，THEN THE System SHALL 标准化为最接近的有效状态或记录为无效数据

### 需求4：问题单状态统计

**用户故事：** 作为用户，我希望系统能够统计不同项目中各种状态的问题单数量，以便了解项目的整体问题分布。

#### 验收标准

1. WHEN 系统解析完Excel文件，THEN THE System SHALL 统计每个项目中open状态的问题单数量
2. WHEN 系统解析完Excel文件，THEN THE System SHALL 统计每个项目中tracking状态的问题单数量
3. WHEN 系统解析完Excel文件，THEN THE System SHALL 统计每个项目中closed状态的问题单数量
4. WHEN 系统解析完Excel文件，THEN THE System SHALL 计算每个项目的问题单总数量
5. WHEN 上传了多个项目的文件，THEN THE System SHALL 计算所有项目的open、tracking、closed状态问题单的总计数量

### 需求5：超期问题单统计

**用户故事：** 作为用户，我希望系统能够统计超期的open问题单，以便及时跟进和处理延期问题。

#### 验收标准

1. WHEN 系统计算超期天数，THEN THE System SHALL 使用当前日期减去提单时间得到延期天数
2. WHEN open问题单的延期天数超过设定的阈值，THEN THE System SHALL 将其归类到相应的超期类别
3. WHEN 系统统计超期问题单，THEN THE System SHALL 按项目和责任人分组统计不同超期类别的问题单数量
4. WHEN 用户设置了自定义超期阈值，THEN THE System SHALL 使用自定义阈值进行超期分类
5. WHEN 用户未设置自定义阈值，THEN THE System SHALL 使用默认阈值（7天、15天、30天）进行超期分类

### 需求6：生成Excel状态统计报告

**用户故事：** 作为用户，我希望系统能够生成Excel格式的状态统计报告，以便保存和分享统计结果。

#### 验收标准

1. WHEN 用户点击生成Excel报告按钮，THEN THE System SHALL 创建包含状态统计数据的Excel文件
2. WHEN 生成状态统计报告，THEN THE System SHALL 在Excel中创建包含"项目"、"open"、"tracking"、"closed"、"总计"列的表格
3. WHEN 生成状态统计报告，THEN THE System SHALL 在表格最后一行添加总计行，汇总所有项目的数据
4. WHEN 生成状态统计报告，THEN THE System SHALL 在Excel中创建横向堆积柱状图，展示各项目的状态分布
5. WHEN 绘制状态统计图表，THEN THE System SHALL 使用红色表示open状态、黄色表示tracking状态、灰色表示closed状态
6. WHEN 绘制状态统计图表，THEN THE System SHALL 在图表中显示具体的数量数字
7. WHEN 只上传了单个项目文件，THEN THE System SHALL 使用"xx项目问题单状态统计"作为文件名
8. WHEN 上传了多个项目文件，THEN THE System SHALL 使用"各项目问题单状态统计"作为文件名
9. WHEN 用户输入了自定义文件名，THEN THE System SHALL 使用用户输入的文件名

### 需求7：生成Excel超期统计报告

**用户故事：** 作为用户，我希望系统能够生成Excel格式的超期统计报告，以便了解各责任人的问题处理情况。

#### 验收标准

1. WHEN 用户点击生成Excel报告按钮，THEN THE System SHALL 创建包含超期统计数据的Excel文件
2. WHEN 生成超期统计报告，THEN THE System SHALL 在Excel中创建包含"项目"、"责任人"、"open问题单数量"（多个超期阈值列）的表格
3. WHEN 生成超期统计报告，THEN THE System SHALL 使用合并单元格展示项目名称，避免重复显示
4. WHEN 生成超期统计报告，THEN THE System SHALL 创建两行表头，第一行为"open问题单数量"（合并单元格），第二行为各超期阈值
5. WHEN 生成超期统计报告，THEN THE System SHALL 在Excel中创建横向堆积柱状图，展示各责任人的超期问题分布
6. WHEN 绘制超期统计图表，THEN THE System SHALL 根据用户设置的颜色或默认颜色（红色、橙色、黄色）显示不同超期类别
7. WHEN 绘制超期统计图表，THEN THE System SHALL 在图表中显示项目名、责任人姓名和具体数量
8. WHEN 只上传了单个项目文件，THEN THE System SHALL 使用"xx项目open问题单超期统计"作为文件名
9. WHEN 上传了多个项目文件，THEN THE System SHALL 使用"各项目open问题单超期统计"作为文件名
10. WHEN 用户输入了自定义文件名，THEN THE System SHALL 使用用户输入的文件名

### 需求8：Web界面数据可视化

**用户故事：** 作为用户，我希望在Web界面中直接查看统计图表和表格，以便快速了解问题单情况而无需打开Excel文件。

#### 验收标准

1. WHEN 用户选择数据可视化模式，THEN THE System SHALL 在Web界面中展示状态统计表格和图表
2. WHEN 用户选择数据可视化模式，THEN THE System SHALL 在Web界面中展示超期统计表格和图表
3. WHEN 展示可视化图表，THEN THE System SHALL 使用与Excel报告相同的数据和颜色方案
4. WHEN 展示可视化图表，THEN THE System SHALL 确保图表精美、数据展示直观
5. WHEN 用户查看可视化结果，THEN THE System SHALL 提供导出为PDF的功能
6. WHEN 用户查看可视化结果，THEN THE System SHALL 提供导出为PNG图片的功能

### 需求9：自定义输出文件名

**用户故事：** 作为用户，我希望能够自定义输出文件的名称，以便按照自己的命名规范保存报告。

#### 验收标准

1. WHEN 用户在文件名输入框中输入内容，THEN THE System SHALL 使用用户输入的名称作为输出文件名
2. WHEN 用户未在文件名输入框中输入内容，THEN THE System SHALL 使用默认命名规则生成文件名
3. WHEN 用户输入的文件名包含非法字符，THEN THE System SHALL 自动过滤或替换非法字符
4. WHEN 用户输入自定义文件名，THEN THE System SHALL 同步更新Excel文件名、Excel中的图表名称和Web界面中的图表名称
5. WHEN 用户为状态统计报告输入自定义名称，THEN THE System SHALL 将该名称应用到状态统计的Excel文件、Excel图表和Web图表
6. WHEN 用户为超期统计报告输入自定义名称，THEN THE System SHALL 将该名称应用到超期统计的Excel文件、Excel图表和Web图表

### 需求10：自定义输出目录

**用户故事：** 作为用户，我希望能够选择输出文件的保存位置，以便将报告保存到指定目录。

#### 验收标准

1. WHEN 系统启动，THEN THE System SHALL 设置默认输出目录为"output"文件夹
2. WHEN 用户点击选择输出目录按钮，THEN THE System SHALL 打开目录选择对话框
3. WHEN 用户选择了新的输出目录，THEN THE System SHALL 更新输出路径显示
4. WHEN 生成报告文件，THEN THE System SHALL 将文件保存到用户选择的目录或默认目录

### 需求11：自定义超期阈值和颜色

**用户故事：** 作为用户，我希望能够自定义超期天数的判定标准和图表颜色，以便适应不同项目的管理要求。

#### 验收标准

1. WHEN 系统启动，THEN THE System SHALL 设置默认超期阈值为7天、15天、30天
2. WHEN 系统启动，THEN THE System SHALL 设置默认颜色为黄色（7天）、橙色（15天）、红色（30天）
3. WHEN 用户修改超期阈值，THEN THE System SHALL 允许设置1到3个阈值
4. WHEN 用户修改超期阈值，THEN THE System SHALL 验证阈值为正整数且按升序排列
5. WHEN 用户为每个阈值选择颜色，THEN THE System SHALL 在生成报告和图表时使用用户选择的颜色
6. WHEN 用户保存设置，THEN THE System SHALL 将自定义设置应用到后续的统计和报告生成

### 需求12：日志显示

**用户故事：** 作为用户，我希望能够看到操作日志，以便了解系统的运行状态和操作结果。

#### 验收标准

1. WHEN 用户上传文件成功，THEN THE System SHALL 在日志区域显示"文件上传成功"消息
2. WHEN 用户上传文件失败，THEN THE System SHALL 在日志区域显示错误原因
3. WHEN 系统生成报告成功，THEN THE System SHALL 在日志区域显示"报告生成成功"消息和文件路径
4. WHEN 系统生成报告失败，THEN THE System SHALL 在日志区域显示错误原因
5. WHEN 系统解析Excel文件，THEN THE System SHALL 在日志区域显示解析进度和结果
6. WHEN 日志内容过多，THEN THE System SHALL 自动滚动到最新日志

### 需求13：使用说明和关于信息

**用户故事：** 作为用户，我希望能够查看工具的使用说明和版本信息，以便正确使用工具并了解工具的基本信息。

#### 验收标准

1. WHEN 用户点击"Readme"或"关于"按钮，THEN THE System SHALL 显示使用说明界面
2. WHEN 显示使用说明，THEN THE System SHALL 包含工具的详细使用方法
3. WHEN 显示使用说明，THEN THE System SHALL 包含版本号"V1.0"
4. WHEN 显示使用说明，THEN THE System SHALL 包含开发人员姓名"邓景华"
5. WHEN 显示使用说明，THEN THE System SHALL 包含开发日期（年月日格式）

### 需求14：用户界面设计

**用户故事：** 作为用户，我希望界面精致美观且易于使用，以便提高工作效率和使用体验。

#### 验收标准

1. WHEN 用户访问应用，THEN THE System SHALL 展示清晰的导航结构
2. WHEN 用户访问应用，THEN THE System SHALL 使用现代化的UI设计风格
3. WHEN 用户进行操作，THEN THE System SHALL 提供即时的视觉反馈
4. WHEN 用户在不同功能间切换，THEN THE System SHALL 保持界面布局的一致性
5. WHEN 用户使用拖拽上传功能，THEN THE System SHALL 提供明显的拖拽区域视觉提示

### 需求15：本地离线运行

**用户故事：** 作为用户，我希望工具能够完全在本地离线运行，以便保护数据安全且不依赖网络连接。

#### 验收标准

1. THE System SHALL 在本地计算机上运行，无需互联网连接
2. THE System SHALL 将所有数据处理在本地完成，不向外部服务器发送任何数据
3. THE System SHALL 将上传的文件存储在本地临时目录
4. THE System SHALL 在处理完成后自动清理临时文件
5. THE System SHALL 将生成的报告文件保存在本地指定目录
