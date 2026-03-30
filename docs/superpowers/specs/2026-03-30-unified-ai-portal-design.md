# 统一 AI 门户设计方案

**日期**: 2026-03-30
**状态**: 设计待评审

## 概述

将 Onyx 打造为公司所有 AI 工具的统一入口。用户登录 Onyx 后，可以访问并跳转到 Dify、自建 Agent、其他 AI 工具等外部平台。

**核心原则**：
- 先实现简单跳转，未来扩展 SSO
- 不修改现有 Persona/Agent 系统
- 遵循 Onyx 现有架构模式

## 架构

### 整体结构

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend                              │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐    ┌──────────────────────────────┐  │
│  │ Admin 页面       │    │ AI 工具中心 (ai-hub)          │  │
│  │ /admin/external- │    │ - 工具卡片列表                 │  │
│  │   ai-tools       │    │ - 按分类展示                   │  │
│  └────────┬─────────┘    └─────────────┬────────────────┘  │
│           │                            │                     │
│           ▼                            ▼                     │
│  ┌──────────────────────────────────────────────────────┐   │
│  │            API Layer (/api/external-ai-tools)        │   │
│  └───────────────────────────┬──────────────────────────┘   │
└──────────────────────────────┼──────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────┐
│                      Backend                                 │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │           DB Layer (external_ai_tool 表)             │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 组件清单

| 组件 | 位置 | 职责 |
|------|------|------|
| DB 模型 | `backend/onyx/db/external_ai_tool.py` | 数据模型定义 |
| DB 操作 | `backend/onyx/db/external_ai_tool.py` | CRUD 操作 |
| API 路由 | `backend/onyx/server/features/external_ai_tool/api.py` | RESTful API |
| 请求/响应模型 | `backend/onyx/server/features/external_ai_tool/models.py` | Pydantic 模型 |
| Admin 页面 | `web/src/app/admin/external-ai-tools/` | 管理界面 |
| 门户页面 | `web/src/app/ai-hub/` | 用户可见的 AI 工具中心 |
| API 客户端 | `web/src/lib/external-ai-tools.ts` | 前端 API 调用封装 |

## 数据模型

### external_ai_tool 表

```python
class ExternalAITool(Base):
    __tablename__ = "external_ai_tool"

    id: int = Column(Integer, primary_key=True)
    name: str = Column(String, nullable=False, unique=True)  # 唯一标识，如 "dify"
    display_name: str = Column(String, nullable=False)  # 显示名称，如 "Dify AI"
    description: str = Column(String, nullable=True)  # 工具描述
    url: str = Column(String, nullable=False)  # 跳转 URL
    icon_url: str = Column(String, nullable=True)  # 图标 URL
    category: str = Column(String, nullable=True)  # 分类: llm_platform / agent_system / other
    is_enabled: bool = Column(Boolean, default=True)  # 是否启用
    sort_order: int = Column(Integer, default=0)  # 显示排序
    created_at: datetime = Column(DateTime, default=datetime.utcnow)
    updated_at: datetime = Column(DateTime, onupdate=datetime.utcnow)
```

### Alembic 迁移

新建迁移文件：`alembic/versions/xxx_add_external_ai_tool.py`

## API 设计

### 端点列表

| 方法 | 路径 | 描述 | 权限 |
|------|------|------|------|
| GET | `/api/external-ai-tools` | 获取工具列表 | 所有用户 |
| POST | `/api/external-ai-tools` | 创建工具 | Admin |
| GET | `/api/external-ai-tools/{id}` | 获取详情 | 所有用户 |
| PUT | `/api/external-ai-tools/{id}` | 更新工具 | Admin |
| DELETE | `/api/external-ai-tools/{id}` | 删除工具 | Admin |

### 查询参数 (GET /api/external-ai-tools)

| 参数 | 类型 | 描述 |
|------|------|------|
| is_enabled | boolean | 过滤已启用的工具（用户端默认 true） |
| category | string | 按分类过滤 (llm_platform / agent_system / other) |

### 请求/响应模型

```python
# 创建/更新请求
class ExternalAIToolRequest(BaseModel):
    name: str
    display_name: str
    description: str | None = None
    url: str
    icon_url: str | None = None
    category: str | None = None
    is_enabled: bool = True
    sort_order: int = 0

# 响应
class ExternalAIToolResponse(BaseModel):
    id: int
    name: str
    display_name: str
    description: str | None
    url: str
    icon_url: str | None
    category: str | None
    is_enabled: bool
    sort_order: int
    created_at: datetime
    updated_at: datetime | None
```

## 前端设计

### 页面路由

| 路由 | 组件 | 用途 |
|------|------|------|
| `/admin/external-ai-tools` | AdminToolsPage | 管理外部工具 |
| `/ai-hub` | AIHubPage | 用户门户页面 |

### AI 工具中心页面布局

```
┌─────────────────────────────────────────────────────────────┐
│  AI 工具中心                                    [搜索框]     │
├─────────────────────────────────────────────────────────────┤
│  分类: [全部] [LLM 平台] [Agent 系统] [其他]               │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────┐  ┌──────────┐  ┌──────────┐                  │
│  │  Onyx    │  │  Dify    │  │  Agent   │                  │
│  │ 智能搜索 │  │ 工作流   │  │ 自定义   │                  │
│  │ [进入]   │  │ [进入]   │  │ [进入]   │                  │
│  └──────────┘  └──────────┘  └──────────┘                  │
│                                                              │
│  ┌──────────┐  ┌──────────┐                                 │
│  │  ...     │  │  ...     │                                 │
│  └──────────┘  └──────────┘                                 │
└─────────────────────────────────────────────────────────────┘
```

### 侧边栏集成

在现有侧边栏增加入口，位置待定（建议在 "Admin" 附近或 "New Chat" 下方）。

### 工具卡片组件

```tsx
interface ToolCardProps {
  name: string;
  displayName: string;
  description?: string;
  url: string;
  iconUrl?: string;
  category?: string;
}

// 点击卡片在新标签页打开外部 URL
```

## 错误处理

遵循 Onyx 规范，使用 `OnyxError`：

| 场景 | 错误码 | HTTP 状态 |
|------|--------|-----------|
| 工具不存在 | NOT_FOUND | 404 |
| 名称重复 | CONFLICT | 409 |
| URL 格式无效 | BAD_REQUEST | 400 |
| 非管理员访问 | FORBIDDEN | 403 |

## 权限控制

- **读取**：所有登录用户
- **写入**：仅 admin 用户（复用 Onyx 现有权限检查）

## 测试计划

### 后端集成测试

文件：`backend/tests/integration/tests/external_ai_tool/`

- `test_crud.py` - CRUD 操作测试
- `test_permissions.py` - 权限验证测试
- `test_filtering.py` - 过滤查询测试

### 前端 E2E 测试 (Playwright)

文件：`web/tests/e2e/ai-hub/`

- `test_admin_crud.spec.ts` - Admin 创建/编辑/删除工具
- `test_user_view.spec.ts` - 用户访问门户页面
- `test_redirect.spec.ts` - 点击跳转验证

## 未来扩展：SSO 集成

### 预留字段

```python
sso_enabled: bool = Column(Boolean, default=False)
sso_type: str = Column(String, nullable=True)  # "oidc" / "saml" / "jwt"
sso_config: JSON = Column(JSON, nullable=True)  # 存储 client_id, secret 等
```

### SSO 流程（未来实现）

```
用户点击工具 → 检查 sso_enabled →
  如果启用: 调用 /api/sso/generate-token → 生成临时 JWT → 拼接到目标 URL
  如果未启用: 直接跳转
```

## 实现顺序

1. **Phase 1**（本设计）
   - DB 模型 + 迁移
   - 后端 CRUD API
   - Admin 管理页面
   - AI 工具中心页面

2. **Phase 2**（未来）
   - SSO 集成
   - 工具使用统计
   - 个性化推荐

## 参考资料

- Onyx 现有 Connector 管理模式
- Onyx Persona 系统架构
- Dify API 文档（未来 SSO 集成时参考）
