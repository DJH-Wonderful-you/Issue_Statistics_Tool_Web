# 需求文档 - 研发测试问题统计工具 V1.3版本

## 简介

本文档描述研发测试问题统计工具V1.3版本的新增功能需求。V1.3版本主要增加了问题关闭率统计功能、优化了自定义标题设置方式、改进了图表显示效果，并增强了用户交互体验。

## 术语表

- **System**: 研发测试问题统计工具Web应用
- **User**: 使用该工具的研发测试人员
- **Issue_Level**: 问题级别,包括"提示"、"一般"、"严重"、"致命"四种级别
- **Closure_Rate**: 问题关闭率,展示不同问题级别的open、tracking、closed状态分布
- **Donut_Chart**: 圆环图,用于展示问题关闭率的可视化图表
- **Stacked_Bar_Chart**: 堆叠柱状图,用于展示问题状态统计
- **Custom_Title**: 自定义标题,用户可以自定义图表和报告的标题
- **Settings_Panel**: 设置界面,用于配置各种自定义选项
- **Visualization_Panel**: 数据可视化界面,用于展示统计图表和数据

## 需求

### 需求1: 问题关闭率数据解析

**用户故事:** 作为用户,我希望系统能够解析Excel文件中的问题级别信息,以便统计不同级别问题的关闭情况。

#### 验收标准

1. WHEN Excel文件包含"问题级别"列,THEN THE System SHALL 提取每个问题单的级别信息
2. WHEN 问题级别值为"提示"、"一般"、"严重"或"致命",THEN THE System SHALL 正确识别并分类
3. WHEN 问题级别值为其他值或为空,THEN THE System SHALL 记录警告日志并跳过该问题单
4. WHEN 系统解析完Excel文件,THEN THE System SHALL 按项目和问题级别分组统计open、tracking、closed状态的数量

### 需求2: 问题关闭率可视化展示

**用户故事:** 作为用户,我希望在数据可视化界面中查看问题关闭率统计,以便了解不同级别问题的处理进度。

#### 验收标准

1. WHEN 用户访问数据可视化界面,THEN THE System SHALL 在最底部显示"问题关闭率"模块
2. WHEN 显示问题关闭率模块,THEN THE System SHALL 在模块标题右侧提供项目下拉选择框
3. WHEN 用户选择不同项目,THEN THE System SHALL 更新显示该项目的问题关闭率统计
4. WHEN 某个问题级别不存在问题单,THEN THE System SHALL 不显示该级别的圆环图
5. WHEN 显示圆环图,THEN THE System SHALL 确保一行能够容纳最多4个圆环图
6. WHEN 圆环图数量小于4个,THEN THE System SHALL 将圆环图居中显示

### 需求3: 问题关闭率圆环图展示

**用户故事:** 作为用户,我希望以圆环图形式查看每个问题级别的关闭率,以便直观了解问题处理状态。

#### 验收标准

1. WHEN 显示问题关闭率圆环图,THEN THE System SHALL 使用与"单项目问题单统计"相同的样式设置
2. WHEN 显示圆环图,THEN THE System SHALL 展示open、tracking、closed三种状态的数量和占比
3. WHEN 显示圆环图,THEN THE System SHALL 使用默认标题格式"xx项目-提示问题关闭率"、"xx项目-一般问题关闭率"、"xx项目-严重问题关闭率"、"xx项目-致命问题关闭率"
4. WHEN 显示圆环图,THEN THE System SHALL 在图表中显示数字、百分比、标题和图例
5. WHEN 显示圆环图,THEN THE System SHALL 使用与"单项目问题单统计"相同的字体颜色和大小

### 需求4: 问题关闭率表格数据展示

**用户故事:** 作为用户,我希望查看问题关闭率的表格数据,以便获取详细的数值信息。

#### 验收标准

1. WHEN 显示问题关闭率模块,THEN THE System SHALL 在圆环图下方显示表格数据
2. WHEN 显示表格数据,THEN THE System SHALL 使用"问题级别"作为表头替代"责任人"
3. WHEN 显示表格数据,THEN THE System SHALL 包含"问题级别"、"open"、"tracking"、"closed"、"总计"列
4. WHEN 显示表格数据,THEN THE System SHALL 按问题级别分行显示统计数据
5. WHEN 显示表格数据,THEN THE System SHALL 在最后一行显示总计数据

### 需求5: 单项目问题单统计自定义标题优化

**用户故事:** 作为用户,我希望能够更灵活地自定义单项目问题单统计的标题,以便满足不同的报告需求。

#### 验收标准

1. WHEN 用户在设置界面配置单项目问题单统计标题,THEN THE System SHALL 保持"xx项目-"为固定前缀
2. WHEN 用户输入自定义标题内容,THEN THE System SHALL 将标题格式设置为"xx项目-【自定义内容】"
3. WHEN 用户保存自定义标题,THEN THE System SHALL 更新圆环图的标题为"xx项目-【自定义内容】"
4. WHEN 用户保存自定义标题,THEN THE System SHALL 更新柱状图的标题为"xx项目-【自定义内容】"
5. WHEN 用户未输入自定义内容,THEN THE System SHALL 使用默认标题"xx项目-问题单统计"

### 需求6: 问题关闭率自定义标题设置

**用户故事:** 作为用户,我希望能够自定义问题关闭率图表的标题,以便满足不同的报告需求。

#### 验收标准

1. WHEN 用户在设置界面访问问题关闭率设置,THEN THE System SHALL 显示问题关闭率自定义标题配置模块
2. WHEN 用户配置问题关闭率标题,THEN THE System SHALL 保持"xx项目-问题级别"为固定前缀
3. WHEN 用户输入自定义标题内容,THEN THE System SHALL 将标题格式设置为"xx项目-问题级别【自定义内容】"
4. WHEN 用户保存自定义标题,THEN THE System SHALL 更新对应圆环图的标题
5. WHEN 用户未输入自定义内容,THEN THE System SHALL 使用默认标题格式

### 需求7: 堆叠柱状图样式优化

**用户故事:** 作为用户,我希望堆叠柱状图的背景更简洁,以便更清晰地查看数据。

#### 验收标准

1. WHEN 系统显示堆叠柱状图,THEN THE System SHALL 移除背景方格
2. WHEN 系统显示堆叠柱状图,THEN THE System SHALL 保留X轴和Y轴的线条
3. WHEN 系统显示堆叠柱状图,THEN THE System SHALL 保持其他图表元素不变
4. WHEN 系统显示堆叠柱状图,THEN THE System SHALL 确保数据标签清晰可见

### 需求8: 设置保存成功提示

**用户故事:** 作为用户,我希望在保存设置后收到明确的成功提示,以便确认操作已完成。

#### 验收标准

1. WHEN 用户点击"保存所有设置"按钮,THEN THE System SHALL 保存所有配置项
2. WHEN 设置保存成功,THEN THE System SHALL 弹出提示框显示"保存成功"
3. WHEN 提示框显示,THEN THE System SHALL 在3秒后自动关闭提示框
4. WHEN 设置保存失败,THEN THE System SHALL 弹出提示框显示错误信息

### 需求9: 向后兼容性

**用户故事:** 作为用户,我希望V1.3版本能够兼容之前版本的数据和配置,以便无缝升级。

#### 验收标准

1. WHEN 系统启动,THEN THE System SHALL 能够读取V1.0、V1.1、V1.2版本保存的配置文件
2. WHEN 系统解析Excel文件,THEN THE System SHALL 能够处理不包含"问题级别"列的旧格式文件
3. WHEN 旧格式文件不包含"问题级别"列,THEN THE System SHALL 跳过问题关闭率统计但正常处理其他功能
4. WHEN 系统加载旧版本配置,THEN THE System SHALL 为新增功能使用默认配置
5. WHEN 系统保存配置,THEN THE System SHALL 保持与旧版本配置的兼容性

### 需求10: 版本信息更新

**用户故事:** 作为用户,我希望查看最新的版本信息和更新日志,以便了解新版本的改进内容。

#### 验收标准

1. WHEN 用户访问"关于"界面,THEN THE System SHALL 显示版本号"V1.3"
2. WHEN 用户访问"关于"界面,THEN THE System SHALL 显示更新日期"2026年1月9日"
3. WHEN 用户访问"更新日志"界面,THEN THE System SHALL 显示V1.3版本的更新内容
4. WHEN 显示更新日志,THEN THE System SHALL 列出所有新增功能和改进项
5. WHEN 显示更新日志,THEN THE System SHALL 保留历史版本的更新记录

### 需求11: 问题关闭率数据持久化

**用户故事:** 作为用户,我希望问题关闭率的自定义设置能够被保存,以便下次使用时无需重新配置。

#### 验收标准

1. WHEN 用户保存问题关闭率自定义标题,THEN THE System SHALL 将配置保存到本地存储
2. WHEN 系统重新启动,THEN THE System SHALL 自动加载上次保存的问题关闭率配置
3. WHEN 用户切换项目,THEN THE System SHALL 为每个项目独立保存配置
4. WHEN 用户重置配置,THEN THE System SHALL 恢复问题关闭率的默认设置

### 需求12: 问题关闭率统计准确性

**用户故事:** 作为用户,我希望问题关闭率统计数据准确无误,以便做出正确的决策。

#### 验收标准

1. WHEN 系统统计问题关闭率,THEN THE System SHALL 确保每个问题单只被统计一次
2. WHEN 系统计算百分比,THEN THE System SHALL 使用正确的公式(状态数量/总数量*100%)
3. WHEN 系统显示百分比,THEN THE System SHALL 保留两位小数
4. WHEN 某个级别的问题总数为0,THEN THE System SHALL 不显示该级别的统计信息
5. WHEN 系统统计多个项目,THEN THE System SHALL 确保各项目数据互不干扰
