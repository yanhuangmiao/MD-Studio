# Mermaid 图表与流程示例

## 软件发布流程（Flowchart LR）

```mermaid
flowchart LR
    A[编写 Markdown] --> B{运行智能排版}
    B -->|格式规范| C[选择排版模板]
    B -->|需要修复| B
    C --> D[导出 HTML / PDF / Word]
```

## 知识结构思维导图（Mindmap）

```mermaid
mindmap
  root((Markdown 文档工坊))
    编辑
      语法高亮
      Base64 折叠
      智能排版
    渲染
      KaTeX 数学公式
      Mermaid 图表
      代码高亮
    导出
      独立网页 HTML
      打印 PDF
      可编辑 Word
```
