# 需求文档 - 研发测试问题统计工具 V1.1 增强功能

## 简介

本文档描述研发测试问题统计工具V1.1版本的新增功能需求。在V1.0版本的基础上，增加tracking问题单超期统计、单项目问题单统计、分板块导出、增强的设置界面以及更新日志功能。

## 术语表

- **System**: 研发测试问题统计工具Web应用
- **User**: 使用该工具的研发测试人员
- **Issue**: 问题单，记录在Excel文件中的测试问题
- **Project**: 项目，问题单所属的项目
- **Status**: 问题状态，包括open、tracking、closed三种状态
- **Overdue**: 超期，问题单从提单时间到当前时间超过设定阈值
- **Tracking_Issue**: 处于tracking状态的问题单
- **Open_Issue**: 处于open状态的问题单
- **Closed_Issue**: 处于closed状态的问题单
- **Excel_Report**: Excel格式的统计报告文件
- **Visualization**: 在Web界面中展示的图表和表格
- **Statistics_Section**: 统计板块，指Web界面中的一个独立统计区域
- **Changelog**: 更新日志，记录版本更新内容的界面

## 需求

### 需求1：Tracking问题单超期统计报告生成

**用户故事：** 作为用户，我希望能够生成tracking问题单的超期统计报告，以便跟踪处于tracking状态的问题处理情况。

#### 验收标准

1. WHEN 用户点击"生成超期统计报告"按钮，THEN THE System SHALL 生成两个Excel文件：open问题单超期统计和tracking问题单超期统计
2. WHEN 系统统计tracking问题单超期数据，THEN THE System SHALL 使用与open问题单相同的统计逻辑，但仅针对tracking状态的问题单
3. WHEN 系统计算tracking问题单超期天数，THEN THE System SHALL 使用当前日期减去提单时间得到延期天数
4. WHEN tracking问题单的延期天数超过设定的阈值，THEN THE System SHALL 将其归类到相应的超期类别
5. WHEN 系统统计tracking超期问题单，THEN THE System SHALL 按项目和责任人分组统计不同超期类别的问题单数量
6. WHEN 生成tracking超期统计报告，THEN THE System SHALL 在Excel中创建包含"项目"、"责任人"、"tracking问题单数量"（多个超期阈值列）的表格
7. WHEN 生成tracking超期统计报告，THEN THE System SHALL 在Excel中创建横向堆积柱状图，展示各责任人的tracking超期问题分布
8. WHEN 只上传了单个项目文件，THEN THE System SHALL 使用"xx项目tracking问题单超期统计"作为文件名
9. WHEN 上传了多个项目文件，THEN THE System SHALL 使用"各项目tracking问题单超期统计"作为文件名

### 需求2：Tracking问题单超期统计可视化

**用户故事：** 作为用户，我希望在数据可视化界面中查看tracking问题单的超期统计，以便快速了解tracking问题的超期情况。

#### 验收标准

1. WHEN 用户切换到数据可视化标签页，THEN THE System SHALL 在"open问题单超期统计"板块下方显示"tracking问题单超期统计"板块
2. WHEN 展示tracking问题单超期统计，THEN THE System SHALL 使用与open问题单超期统计相同的展示逻辑和样式
3. WHEN 展示tracking超期统计表格，THEN THE System SHALL 显示项目、责任人和各超期阈值的问题单数量
4. WHEN 展示tracking超期统计图表，THEN THE System SHALL 使用横向堆积柱状图展示数据
5. WHEN 展示tracking超期统计图表，THEN THE System SHALL 使用用户设置的颜色或默认颜色

### 需求3：单项目问题单统计

**用户故事：** 作为用户，我希望能够查看单个项目的详细问题单统计，以便深入了解特定项目的问题分布情况。

#### 验收标准

1. WHEN 用户切换到数据可视化标签页，THEN THE System SHALL 显示"单项目问题单统计"板块
2. WHEN 显示单项目问题单统计板块，THEN THE System SHALL 在标题右侧提供项目选择下拉框
3. WHEN 用户点击项目下拉框，THEN THE System SHALL 显示所有已上传文件对应的项目列表
4. WHEN 用户选择一个项目，THEN THE System SHALL 更新统计内容以显示该项目的数据
5. WHEN 显示单项目统计内容，THEN THE System SHALL 在首行左侧显示"问题状态"圆环图
6. WHEN 显示问题状态圆环图，THEN THE System SHALL 展示该项目中open、tracking、closed状态的问题单数量和占比
7. WHEN 显示单项目统计内容，THEN THE System SHALL 在首行右侧显示"责任领域"堆叠柱状图
8. WHEN 显示责任领域堆叠柱状图，THEN THE System SHALL 展示该项目中每个责任人的open、tracking、closed状态问题单数量
9. WHEN 显示单项目统计内容，THEN THE System SHALL 在第二行显示详细数据表格
10. WHEN 显示单项目统计表格，THEN THE System SHALL 包含"责任人"、"open"、"tracking"、"closed"、"总计"列
11. WHEN 显示单项目统计表格，THEN THE System SHALL 在最后一行显示总计行，汇总各状态的问题单总数量
12. WHEN 用户未上传任何文件，THEN THE System SHALL 在项目下拉框中显示"暂无项目数据"

### 需求4：分板块导出功能

**用户故事：** 作为用户，我希望能够单独导出每个统计板块的内容，以便灵活地分享和保存特定的统计结果。

#### 验收标准

1. WHEN 用户查看数据可视化界面，THEN THE System SHALL 移除界面底部的全局导出按钮
2. WHEN 用户查看任一统计板块，THEN THE System SHALL 在该板块内显示"导出为PDF"和"导出为PNG"按钮
3. WHEN 用户点击某板块的"导出为PDF"按钮，THEN THE System SHALL 仅导出该板块的内容为PDF文件
4. WHEN 用户点击某板块的"导出为PNG"按钮，THEN THE System SHALL 仅导出该板块的内容为PNG图片
5. WHEN 系统导出板块内容，THEN THE System SHALL 包含该板块的标题、图表和表格
6. WHEN 系统导出板块内容，THEN THE System SHALL 保持原有的样式和布局
7. WHEN 导出完成，THEN THE System SHALL 自动下载生成的文件

### 需求5：增强的设置界面

**用户故事：** 作为用户，我希望能够自定义更多的显示选项，以便根据团队习惯调整统计报告的外观。

#### 验收标准

1. WHEN 用户打开设置界面，THEN THE System SHALL 显示"状态颜色设置"板块
2. WHEN 显示状态颜色设置板块，THEN THE System SHALL 允许用户为open、tracking、closed三种状态分别选择颜色
3. WHEN 用户修改状态颜色，THEN THE System SHALL 将新颜色应用到"单项目问题单统计"和"问题单状态统计"的图表中
4. WHEN 用户打开设置界面，THEN THE System SHALL 显示"超期阈值设置"板块
5. WHEN 显示超期阈值设置板块，THEN THE System SHALL 分别提供"open问题单超期统计"和"tracking问题单超期统计"的阈值和颜色设置
6. WHEN 用户为open问题单设置超期阈值和颜色，THEN THE System SHALL 将设置应用到open问题单超期统计的报告和图表
7. WHEN 用户为tracking问题单设置超期阈值和颜色，THEN THE System SHALL 将设置应用到tracking问题单超期统计的报告和图表
8. WHEN 用户保存设置，THEN THE System SHALL 持久化保存所有设置选项
9. WHEN 用户重新打开应用，THEN THE System SHALL 加载之前保存的设置
10. WHEN 设置界面显示，THEN THE System SHALL 使用清晰的布局和分组，便于用户理解和操作

### 需求6：更新日志界面

**用户故事：** 作为用户，我希望能够查看工具的版本更新历史，以便了解每个版本的新增功能和改进。

#### 验收标准

1. WHEN 用户点击"更新日志"导航按钮，THEN THE System SHALL 显示更新日志列表界面
2. WHEN 显示更新日志列表，THEN THE System SHALL 显示每个版本的标题和更新日期
3. WHEN 显示更新日志列表，THEN THE System SHALL 按时间倒序排列（最新版本在最上方）
4. WHEN 用户点击某个版本记录，THEN THE System SHALL 跳转到该版本的详细更新内容界面
5. WHEN 显示版本详细内容，THEN THE System SHALL 显示版本号、更新日期和详细的更新内容
6. WHEN 用户查看版本详细内容，THEN THE System SHALL 提供返回按钮以返回更新日志列表
7. WHEN 系统初始化更新日志，THEN THE System SHALL 包含V1.0版本的记录
8. WHEN 系统初始化更新日志，THEN THE System SHALL 包含V1.1版本的记录，日期为2026年1月6日
9. WHEN 显示V1.1版本详细内容，THEN THE System SHALL 列出所有新增功能：tracking问题单超期统计、单项目问题单统计、分板块导出、增强的设置界面、更新日志功能

### 需求7：关于界面更新

**用户故事：** 作为用户，我希望关于界面能够显示最新的版本信息，以便了解当前使用的工具版本。

#### 验收标准

1. WHEN 用户打开关于界面，THEN THE System SHALL 显示版本号"V1.1"
2. WHEN 用户打开关于界面，THEN THE System SHALL 显示更新日期"2026年1月6日"
3. WHEN 用户打开关于界面，THEN THE System SHALL 保持开发人员信息"邓景华"不变
4. WHEN 用户打开关于界面，THEN THE System SHALL 显示工具的基本介绍和功能特性

### 需求8：设置持久化

**用户故事：** 作为用户，我希望我的自定义设置能够被保存，以便下次使用时不需要重新配置。

#### 验收标准

1. WHEN 用户修改任何设置选项，THEN THE System SHALL 在用户点击保存后将设置存储到本地
2. WHEN 系统存储设置，THEN THE System SHALL 使用JSON格式保存配置文件
3. WHEN 系统启动，THEN THE System SHALL 自动加载之前保存的设置
4. WHEN 加载设置失败或设置文件不存在，THEN THE System SHALL 使用默认设置
5. WHEN 用户点击"恢复默认设置"按钮，THEN THE System SHALL 将所有设置重置为默认值
6. THE System SHALL 将设置文件保存在本地应用目录中，不上传到外部服务器

### 需求9：颜色一致性

**用户故事：** 作为用户，我希望在所有统计图表中看到一致的颜色方案，以便快速识别不同的状态和类别。

#### 验收标准

1. WHEN 用户设置open状态的颜色，THEN THE System SHALL 在所有包含open状态的图表中使用该颜色
2. WHEN 用户设置tracking状态的颜色，THEN THE System SHALL 在所有包含tracking状态的图表中使用该颜色
3. WHEN 用户设置closed状态的颜色，THEN THE System SHALL 在所有包含closed状态的图表中使用该颜色
4. WHEN 用户设置open超期阈值颜色，THEN THE System SHALL 仅在open问题单超期统计中使用该颜色
5. WHEN 用户设置tracking超期阈值颜色，THEN THE System SHALL 仅在tracking问题单超期统计中使用该颜色
6. WHEN 生成Excel报告，THEN THE System SHALL 使用与Web界面相同的颜色方案
7. WHEN 导出PDF或PNG，THEN THE System SHALL 保持与Web界面相同的颜色方案

### 需求10：用户界面优化

**用户故事：** 作为用户，我希望新增的功能能够无缝集成到现有界面中，保持整体的美观性和易用性。

#### 验收标准

1. WHEN 用户查看数据可视化界面，THEN THE System SHALL 按逻辑顺序排列统计板块：问题单状态统计、open问题单超期统计、tracking问题单超期统计、单项目问题单统计
2. WHEN 用户查看任一统计板块，THEN THE System SHALL 使用一致的标题样式和间距
3. WHEN 用户查看任一统计板块，THEN THE System SHALL 使用清晰的视觉分隔（如边框或背景色）
4. WHEN 用户与界面交互，THEN THE System SHALL 提供即时的视觉反馈（如按钮悬停效果）
5. WHEN 用户在不同标签页间切换，THEN THE System SHALL 保持导航栏的一致性和响应性
6. WHEN 界面显示多个图表，THEN THE System SHALL 确保图表大小适中，不会过大或过小
7. WHEN 界面显示表格，THEN THE System SHALL 使用清晰的表头和对齐方式

### 需求11：向后兼容性

**用户故事：** 作为用户，我希望V1.1版本的新增功能不会影响V1.0版本的现有功能，以便继续使用原有的所有功能。

#### 验收标准

1. WHEN 系统升级到V1.1版本，THEN THE System SHALL 保持V1.0版本的所有现有功能正常运行
2. WHEN 用户上传Excel文件，THEN THE System SHALL 使用与V1.0相同的解析逻辑
3. WHEN 用户生成状态统计报告，THEN THE System SHALL 保持与V1.0相同的报告格式和内容
4. WHEN 用户生成open问题单超期统计报告，THEN THE System SHALL 保持与V1.0相同的报告格式和内容
5. WHEN 用户查看V1.0版本的统计板块（问题单状态统计、open问题单超期统计），THEN THE System SHALL 保持与V1.0相同的显示效果
6. WHEN 用户使用V1.0版本的设置功能，THEN THE System SHALL 保持与V1.0相同的设置选项和行为
7. WHEN 用户使用文件上传、删除、清空功能，THEN THE System SHALL 保持与V1.0相同的功能行为
8. WHEN 用户查看日志显示，THEN THE System SHALL 保持与V1.0相同的日志格式和内容
9. WHEN 新增功能出现错误，THEN THE System SHALL 不影响V1.0版本功能的正常使用
10. WHEN 用户未设置新增的配置项，THEN THE System SHALL 使用合理的默认值，不影响现有功能
