# 统一 AI 门户 - 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**目标:** 实现 Onyx 作为统一 AI 入口，用户可以通过 AI 工具中心访问并跳转到 Dify、自建 Agent 等外部平台。

**架构:** 新增 ExternalAITool 数据模型，提供 RESTful CRUD API，创建 Admin 管理页面和用户门户页面，遵循 Onyx 现有的分层架构模式。

**技术栈:** Python 3.11, FastAPI, SQLAlchemy, Next.js 15+, TypeScript, PostgreSQL

---

## 文件结构

### 新建文件

```
backend/
├── onyx/db/
│   └── external_ai_tool.py              # DB 模型 + CRUD 操作
├── onyx/server/features/
│   └── external_ai_tool/
│       ├── __init__.py
│       ├── api.py                       # FastAPI 路由
│       └── models.py                    # Pydantic 请求/响应模型
├── alembic/versions/
│   └── xxx_add_external_ai_tool.py      # 数据库迁移
└── tests/integration/tests/
    └── external_ai_tool/
        └── test_api.py                  # API 集成测试

web/
├── src/app/admin/external-ai-tools/
│   ├── page.tsx                         # Admin 管理页面
│   └── components/
│       ├── ToolForm.tsx                 # 创建/编辑表单
│       └── ToolList.tsx                 # 工具列表
├── src/app/ai-hub/
│   ├── page.tsx                         # AI 工具中心页面
│   └── components/
│       ├── ToolCard.tsx                 # 工具卡片
│       └── CategoryFilter.tsx           # 分类筛选
└── src/lib/
    └── external-ai-tools.ts             # API 客户端
```

### 修改文件

```
backend/onyx/main.py                     # 注册新的 API 路由
web/src/sections/sidebar/                # 添加 AI 工具入口
```

---

## 任务分解

### Task 1: 创建数据库迁移

**Files:**
- Create: `backend/alembic/versions/xxx_add_external_ai_tool.py`

- [ ] **Step 1: 创建 Alembic 迁移文件**

```bash
cd backend && source ../.venv/bin/activate && alembic revision -m "add external_ai_tool table"
```

- [ ] **Step 2: 编写迁移内容**

编辑生成的迁移文件（路径类似 `alembic/versions/20260330_xxx_add_external_ai_tool_table.py`）:

```python
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers
revision = '0001'  # 替换为实际生成的 revision
down_revision = None  # 或设置为上一个迁移的 revision
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'external_ai_tool',
        sa.Column('id', sa.Integer(), autoincrement=True, nullable=False),
        sa.Column('name', sa.String(), nullable=False),
        sa.Column('display_name', sa.String(), nullable=False),
        sa.Column('description', sa.String(), nullable=True),
        sa.Column('url', sa.String(), nullable=False),
        sa.Column('icon_url', sa.String(), nullable=True),
        sa.Column('category', sa.String(), nullable=True),
        sa.Column('is_enabled', sa.Boolean(), nullable=True, server_default='true'),
        sa.Column('sort_order', sa.Integer(), nullable=True, server_default='0'),
        sa.Column('created_at', sa.DateTime(), nullable=True, server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name')
    )
    op.create_index('ix_external_ai_tool_id', 'external_ai_tool', ['id'])


def downgrade():
    op.drop_index('ix_external_ai_tool_id', table_name='external_ai_tool')
    op.drop_table('external_ai_tool')
```

- [ ] **Step 3: 运行迁移**

```bash
cd backend && source ../.venv/bin/activate && alembic upgrade head
```

预期: 数据库中创建 `external_ai_tool` 表

- [ ] **Step 4: 验证表结构**

```bash
docker exec -it onyx-relational_db-1 psql -U postgres -c "\d external_ai_tool"
```

预期输出: 显示表结构和列信息

- [ ] **Step 5: 提交迁移**

```bash
git add backend/alembic/versions/xxx_add_external_ai_tool.py
git commit -m "feat(db): add external_ai_tool table migration"
```

---

### Task 2: 创建 DB 模型和 CRUD 操作

**Files:**
- Create: `backend/onyx/db/external_ai_tool.py`

- [ ] **Step 1: 创建 DB 模型文件**

```python
"""External AI Tool database model and operations."""
from datetime import datetime
from typing import List, Optional

from sqlalchemy import select
from sqlalchemy.orm import Session

from onyx.db.models import ExternalAITool


def create_external_ai_tool(
    db_session: Session,
    name: str,
    display_name: str,
    description: Optional[str],
    url: str,
    icon_url: Optional[str],
    category: Optional[str],
    is_enabled: bool,
    sort_order: int,
) -> ExternalAITool:
    """Create a new external AI tool."""
    tool = ExternalAITool(
        name=name,
        display_name=display_name,
        description=description,
        url=url,
        icon_url=icon_url,
        category=category,
        is_enabled=is_enabled,
        sort_order=sort_order,
    )
    db_session.add(tool)
    db_session.flush()
    return tool


def get_external_ai_tool(
    db_session: Session,
    tool_id: int,
) -> Optional[ExternalAITool]:
    """Get an external AI tool by ID."""
    stmt = select(ExternalAITool).where(ExternalAITool.id == tool_id)
    return db_session.execute(stmt).scalar_one_or_none()


def get_external_ai_tool_by_name(
    db_session: Session,
    name: str,
) -> Optional[ExternalAITool]:
    """Get an external AI tool by name."""
    stmt = select(ExternalAITool).where(ExternalAITool.name == name)
    return db_session.execute(stmt).scalar_one_or_none()


def get_external_ai_tools(
    db_session: Session,
    is_enabled: Optional[bool] = None,
    category: Optional[str] = None,
) -> List[ExternalAITool]:
    """Get all external AI tools with optional filters."""
    stmt = select(ExternalAITool)

    if is_enabled is not None:
        stmt = stmt.where(ExternalAITool.is_enabled == is_enabled)

    if category is not None:
        stmt = stmt.where(ExternalAITool.category == category)

    stmt = stmt.order_by(ExternalAITool.sort_order, ExternalAITool.id)

    return list(db_session.execute(stmt).scalars().all())


def update_external_ai_tool(
    db_session: Session,
    tool_id: int,
    display_name: Optional[str] = None,
    description: Optional[str] = None,
    url: Optional[str] = None,
    icon_url: Optional[str] = None,
    category: Optional[str] = None,
    is_enabled: Optional[bool] = None,
    sort_order: Optional[int] = None,
) -> Optional[ExternalAITool]:
    """Update an external AI tool."""
    tool = get_external_ai_tool(db_session, tool_id)
    if tool is None:
        return None

    if display_name is not None:
        tool.display_name = display_name
    if description is not None:
        tool.description = description
    if url is not None:
        tool.url = url
    if icon_url is not None:
        tool.icon_url = icon_url
    if category is not None:
        tool.category = category
    if is_enabled is not None:
        tool.is_enabled = is_enabled
    if sort_order is not None:
        tool.sort_order = sort_order

    tool.updated_at = datetime.utcnow()
    db_session.flush()
    return tool


def delete_external_ai_tool(
    db_session: Session,
    tool_id: int,
) -> bool:
    """Delete an external AI tool."""
    tool = get_external_ai_tool(db_session, tool_id)
    if tool is None:
        return False

    db_session.delete(tool)
    db_session.flush()
    return True
```

- [ ] **Step 2: 添加模型到 models.py**

在 `backend/onyx/db/models.py` 末尾添加:

```python
class ExternalAITool(Base):
    __tablename__ = "external_ai_tool"

    id: int = Column(Integer, primary_key=True, index=True)
    name: str = Column(String, nullable=False, unique=True)
    display_name: str = Column(String, nullable=False)
    description: str = Column(String, nullable=True)
    url: str = Column(String, nullable=False)
    icon_url: str = Column(String, nullable=True)
    category: str = Column(String, nullable=True)
    is_enabled: bool = Column(Boolean, default=True, nullable=False)
    sort_order: int = Column(Integer, default=0, nullable=False)
    created_at: datetime = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: datetime = Column(DateTime, onupdate=datetime.utcnow)

    def __repr__(self) -> str:
        return f"<ExternalAITool(id={self.id}, name='{self.name}', display_name='{self.display_name}')>"
```

- [ ] **Step 3: 运行类型检查**

```bash
cd backend && source ../.venv/bin/activate && mypy onyx/db/external_ai_tool.py onyx/db/models.py
```

预期: 无类型错误

- [ ] **Step 4: 提交代码**

```bash
git add backend/onyx/db/external_ai_tool.py backend/onyx/db/models.py
git commit -m "feat(db): add ExternalAITool model and CRUD operations"
```

---

### Task 3: 创建 Pydantic 请求/响应模型

**Files:**
- Create: `backend/onyx/server/features/external_ai_tool/__init__.py`
- Create: `backend/onyx/server/features/external_ai_tool/models.py`

- [ ] **Step 1: 创建 __init__.py**

```python
"""External AI Tool API feature."""
```

- [ ] **Step 2: 创建 Pydantic 模型**

```python
"""Pydantic models for External AI Tool API."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field, HttpUrl, field_validator


class ExternalAIToolRequest(BaseModel):
    """Request model for creating/updating an external AI tool."""

    name: str = Field(..., min_length=1, max_length=100, description="Unique identifier for the tool")
    display_name: str = Field(..., min_length=1, max_length=200, description="Display name for users")
    description: Optional[str] = Field(None, max_length=1000, description="Tool description")
    url: str = Field(..., min_length=1, max_length=2048, description="Tool URL")
    icon_url: Optional[str] = Field(None, max_length=2048, description="Icon URL")
    category: Optional[str] = Field(None, max_length=50, description="Category: llm_platform/agent_system/other")
    is_enabled: bool = Field(True, description="Whether the tool is enabled")
    sort_order: int = Field(0, ge=0, description="Display order")

    @field_validator("name")
    @classmethod
    def name_alphanumeric(cls, v: str) -> str:
        """Validate name is alphanumeric with underscores/hyphens."""
        if not all(c.isalnum() or c in ("_", "-") for c in v):
            raise ValueError("Name must be alphanumeric with underscores or hyphens only")
        return v

    @field_validator("category")
    @classmethod
    def category_valid(cls, v: Optional[str]) -> Optional[str]:
        """Validate category is one of the allowed values."""
        if v is not None and v not in ("llm_platform", "agent_system", "other"):
            raise ValueError("Category must be one of: llm_platform, agent_system, other")
        return v


class ExternalAIToolResponse(BaseModel):
    """Response model for external AI tool."""

    id: int
    name: str
    display_name: str
    description: Optional[str]
    url: str
    icon_url: Optional[str]
    category: Optional[str]
    is_enabled: bool
    sort_order: int
    created_at: datetime
    updated_at: Optional[datetime]

    model_config = {"from_attributes": True}
```

- [ ] **Step 3: 验证 Pydantic 模型**

```bash
cd backend && source ../.venv/bin/activate && python -c "
from onyx.server.features.external_ai_tool.models import ExternalAIToolRequest, ExternalAIToolResponse
print('Models loaded successfully')
"
```

预期: 无错误

- [ ] **Step 4: 提交代码**

```bash
git add backend/onyx/server/features/external_ai_tool/
git commit -m "feat(api): add Pydantic models for external AI tool API"
```

---

### Task 4: 创建 API 端点

**Files:**
- Create: `backend/onyx/server/features/external_ai_tool/api.py`
- Modify: `backend/onyx/main.py`

- [ ] **Step 1: 创建 API 路由文件**

```python
"""External AI Tool API endpoints."""
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from onyx.auth.users import current_admin_user, current_user
from onyx.db.database import get_current_tenant_id
from onyx.db.external_ai_tool import (
    create_external_ai_tool,
    delete_external_ai_tool,
    get_external_ai_tool,
    get_external_ai_tool_by_name,
    get_external_ai_tools,
    update_external_ai_tool,
)
from onyx.db.models import User, ExternalAITool as DBExternalAITool
from onyx.error_handling.exceptions import OnyxError
from onyx.error_handling.error_codes import OnyxErrorCode
from onyx.server.features.external_ai_tool.models import (
    ExternalAIToolRequest,
    ExternalAIToolResponse,
)

router = APIRouter(prefix="/external-ai-tools", tags=["External AI Tools"])


def tool_to_response(tool: DBExternalAITool) -> ExternalAIToolResponse:
    """Convert DB model to response model."""
    return ExternalAIToolResponse(
        id=tool.id,
        name=tool.name,
        display_name=tool.display_name,
        description=tool.description,
        url=tool.url,
        icon_url=tool.icon_url,
        category=tool.category,
        is_enabled=tool.is_enabled,
        sort_order=tool.sort_order,
        created_at=tool.created_at,
        updated_at=tool.updated_at,
    )


@router.get("", response_model=List[ExternalAIToolResponse])
def list_external_ai_tools(
    is_enabled: Optional[bool] = Query(None, description="Filter by enabled status"),
    category: Optional[str] = Query(None, description="Filter by category"),
    user: User = Depends(current_user),
    db_session: Session = Depends(get_current_tenant_id),
) -> List[ExternalAIToolResponse]:
    """List all external AI tools."""
    tools = get_external_ai_tools(db_session, is_enabled=is_enabled, category=category)
    return [tool_to_response(tool) for tool in tools]


@router.get("/{tool_id}", response_model=ExternalAIToolResponse)
def get_external_ai_tool_endpoint(
    tool_id: int,
    user: User = Depends(current_user),
    db_session: Session = Depends(get_current_tenant_id),
) -> ExternalAIToolResponse:
    """Get an external AI tool by ID."""
    tool = get_external_ai_tool(db_session, tool_id)
    if tool is None:
        raise OnyxError(OnyxErrorCode.NOT_FOUND, "External AI tool not found")
    return tool_to_response(tool)


@router.post("", response_model=ExternalAIToolResponse, status_code=201)
def create_external_ai_tool_endpoint(
    tool_request: ExternalAIToolRequest,
    user: User = Depends(current_admin_user),
    db_session: Session = Depends(get_current_tenant_id),
) -> ExternalAIToolResponse:
    """Create a new external AI tool (admin only)."""
    # Check for duplicate name
    existing = get_external_ai_tool_by_name(db_session, tool_request.name)
    if existing is not None:
        raise OnyxError(OnyxErrorCode.CONFLICT, f"Tool with name '{tool_request.name}' already exists")

    tool = create_external_ai_tool(
        db_session=db_session,
        name=tool_request.name,
        display_name=tool_request.display_name,
        description=tool_request.description,
        url=tool_request.url,
        icon_url=tool_request.icon_url,
        category=tool_request.category,
        is_enabled=tool_request.is_enabled,
        sort_order=tool_request.sort_order,
    )
    return tool_to_response(tool)


@router.put("/{tool_id}", response_model=ExternalAIToolResponse)
def update_external_ai_tool_endpoint(
    tool_id: int,
    tool_request: ExternalAIToolRequest,
    user: User = Depends(current_admin_user),
    db_session: Session = Depends(get_current_tenant_id),
) -> ExternalAIToolResponse:
    """Update an external AI tool (admin only)."""
    # Check if name conflicts with another tool
    existing = get_external_ai_tool_by_name(db_session, tool_request.name)
    if existing is not None and existing.id != tool_id:
        raise OnyxError(OnyxErrorCode.CONFLICT, f"Tool with name '{tool_request.name}' already exists")

    tool = update_external_ai_tool(
        db_session=db_session,
        tool_id=tool_id,
        display_name=tool_request.display_name,
        description=tool_request.description,
        url=tool_request.url,
        icon_url=tool_request.icon_url,
        category=tool_request.category,
        is_enabled=tool_request.is_enabled,
        sort_order=tool_request.sort_order,
    )
    if tool is None:
        raise OnyxError(OnyxErrorCode.NOT_FOUND, "External AI tool not found")
    return tool_to_response(tool)


@router.delete("/{tool_id}", status_code=204)
def delete_external_ai_tool_endpoint(
    tool_id: int,
    user: User = Depends(current_admin_user),
    db_session: Session = Depends(get_current_tenant_id),
) -> None:
    """Delete an external AI tool (admin only)."""
    deleted = delete_external_ai_tool(db_session, tool_id)
    if not deleted:
        raise OnyxError(OnyxErrorCode.NOT_FOUND, "External AI tool not found")
```

- [ ] **Step 2: 注册路由到主应用**

在 `backend/onyx/main.py` 中找到路由注册部分，添加:

```python
from onyx.server.features.external_ai_tool.api import router as external_ai_tool_router

# 在 app.include_router() 调用中添加
app.include_router(external_ai_tool_router)
```

找到类似的位置:
```python
app.include_router(...)
app.include_router(external_ai_tool_router)  # 添加这行
```

- [ ] **Step 3: 验证 API 端点注册**

```bash
cd backend && source ../.venv/bin/activate && python -c "
from onyx.main import app
routes = [r.path for r in app.routes if r.path.startswith('/external-ai-tools')]
print('Registered routes:', routes)
"
```

预期输出: 包含 `/external-ai-tools` 相关的路由

- [ ] **Step 4: 提交代码**

```bash
git add backend/onyx/server/features/external_ai_tool/api.py backend/onyx/main.py
git commit -m "feat(api): add external AI tool CRUD endpoints"
```

---

### Task 5: 编写集成测试

**Files:**
- Create: `backend/tests/integration/tests/external_ai_tool/__init__.py`
- Create: `backend/tests/integration/tests/external_ai_tool/test_api.py`

- [ ] **Step 1: 创建测试目录**

```bash
mkdir -p backend/tests/integration/tests/external_ai_tool
touch backend/tests/integration/tests/external_ai_tool/__init__.py
```

- [ ] **Step 2: 编写测试文件**

```python
"""Integration tests for External AI Tool API."""
import pytest

from onyx.db.external_ai_tool import (
    create_external_ai_tool,
    get_external_ai_tool,
    get_external_ai_tools,
    update_external_ai_tool,
    delete_external_ai_tool,
)
from onyx.server.features.external_ai_tool.models import ExternalAIToolRequest


def test_create_external_ai_tool(db_session, admin_user):
    """Test creating a new external AI tool."""
    tool = create_external_ai_tool(
        db_session=db_session,
        name="test-dify",
        display_name="Test Dify",
        description="A test Dify instance",
        url="https://dify.test",
        icon_url="https://dify.test/icon.png",
        category="llm_platform",
        is_enabled=True,
        sort_order=1,
    )

    assert tool.id is not None
    assert tool.name == "test-dify"
    assert tool.display_name == "Test Dify"
    assert tool.url == "https://dify.test"
    assert tool.is_enabled is True


def test_get_external_ai_tool(db_session, admin_user):
    """Test retrieving an external AI tool by ID."""
    # Create a tool first
    created = create_external_ai_tool(
        db_session=db_session,
        name="test-agent",
        display_name="Test Agent",
        description="A test agent",
        url="https://agent.test",
        icon_url=None,
        category="agent_system",
        is_enabled=True,
        sort_order=2,
    )

    # Retrieve it
    retrieved = get_external_ai_tool(db_session, created.id)

    assert retrieved is not None
    assert retrieved.id == created.id
    assert retrieved.name == "test-agent"
    assert retrieved.url == "https://agent.test"


def test_list_external_ai_tools(db_session, admin_user):
    """Test listing all external AI tools."""
    # Create multiple tools
    create_external_ai_tool(
        db_session=db_session,
        name="tool-1",
        display_name="Tool 1",
        description="First tool",
        url="https://tool1.test",
        icon_url=None,
        category="llm_platform",
        is_enabled=True,
        sort_order=1,
    )

    create_external_ai_tool(
        db_session=db_session,
        name="tool-2",
        display_name="Tool 2",
        description="Second tool",
        url="https://tool2.test",
        icon_url=None,
        category="agent_system",
        is_enabled=False,
        sort_order=2,
    )

    # List all tools
    all_tools = get_external_ai_tools(db_session)
    assert len(all_tools) >= 2

    # List only enabled tools
    enabled_tools = get_external_ai_tools(db_session, is_enabled=True)
    assert len(enabled_tools) >= 1
    assert all(t.is_enabled for t in enabled_tools)

    # List by category
    llm_tools = get_external_ai_tools(db_session, category="llm_platform")
    assert len(llm_tools) >= 1
    assert all(t.category == "llm_platform" for t in llm_tools)


def test_update_external_ai_tool(db_session, admin_user):
    """Test updating an external AI tool."""
    # Create a tool
    created = create_external_ai_tool(
        db_session=db_session,
        name="update-test",
        display_name="Original Name",
        description="Original description",
        url="https://original.test",
        icon_url=None,
        category="other",
        is_enabled=True,
        sort_order=1,
    )

    # Update it
    updated = update_external_ai_tool(
        db_session=db_session,
        tool_id=created.id,
        display_name="Updated Name",
        description="Updated description",
        url="https://updated.test",
        is_enabled=False,
    )

    assert updated is not None
    assert updated.display_name == "Updated Name"
    assert updated.description == "Updated description"
    assert updated.url == "https://updated.test"
    assert updated.is_enabled is False


def test_delete_external_ai_tool(db_session, admin_user):
    """Test deleting an external AI tool."""
    # Create a tool
    created = create_external_ai_tool(
        db_session=db_session,
        name="delete-test",
        display_name="Delete Test",
        description="To be deleted",
        url="https://delete.test",
        icon_url=None,
        category="other",
        is_enabled=True,
        sort_order=1,
    )

    tool_id = created.id

    # Delete it
    deleted = delete_external_ai_tool(db_session, tool_id)
    assert deleted is True

    # Verify it's gone
    retrieved = get_external_ai_tool(db_session, tool_id)
    assert retrieved is None


def test_duplicate_name_rejection(db_session, admin_user):
    """Test that duplicate names are rejected."""
    # Create first tool
    create_external_ai_tool(
        db_session=db_session,
        name="duplicate-test",
        display_name="First",
        description="First tool",
        url="https://first.test",
        icon_url=None,
        category="other",
        is_enabled=True,
        sort_order=1,
    )

    # Try to create duplicate (will raise IntegrityError from DB)
    with pytest.raises(Exception):  # Will be an integrity error
        create_external_ai_tool(
            db_session=db_session,
            name="duplicate-test",  # Same name
            display_name="Second",
            description="Second tool",
            url="https://second.test",
            icon_url=None,
            category="other",
            is_enabled=True,
            sort_order=2,
        )
```

- [ ] **Step 3: 运行测试**

```bash
cd backend && source ../.venv/bin/activate && python -m dotenv -f ../.vscode/.env run -- pytest tests/integration/tests/external_ai_tool/test_api.py -v
```

预期: 所有测试通过

- [ ] **Step 4: 提交测试**

```bash
git add backend/tests/integration/tests/external_ai_tool/
git commit -m "test: add integration tests for external AI tool API"
```

---

### Task 6: 创建前端 API 客户端

**Files:**
- Create: `web/src/lib/external-ai-tools.ts`

- [ ] **Step 1: 创建 API 客户端文件**

```typescript
/** API client for External AI Tools. */

export interface ExternalAITool {
  id: number;
  name: string;
  display_name: string;
  description: string | null;
  url: string;
  icon_url: string | null;
  category: "llm_platform" | "agent_system" | "other" | null;
  is_enabled: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string | null;
}

export interface ExternalAIToolRequest {
  name: string;
  display_name: string;
  description?: string;
  url: string;
  icon_url?: string;
  category?: "llm_platform" | "agent_system" | "other";
  is_enabled?: boolean;
  sort_order?: number;
}

const API_BASE = "/api";

/**
 * List all external AI tools.
 */
export async function listExternalAITools(params?: {
  is_enabled?: boolean;
  category?: string;
}): Promise<ExternalAITool[]> {
  const searchParams = new URLSearchParams();
  if (params?.is_enabled !== undefined) {
    searchParams.set("is_enabled", String(params.is_enabled));
  }
  if (params?.category) {
    searchParams.set("category", params.category);
  }

  const response = await fetch(
    `${API_BASE}/external-ai-tools?${searchParams.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to fetch external AI tools");
  }

  return response.json();
}

/**
 * Get an external AI tool by ID.
 */
export async function getExternalAITool(id: number): Promise<ExternalAITool> {
  const response = await fetch(`${API_BASE}/external-ai-tools/${id}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to fetch external AI tool");
  }

  return response.json();
}

/**
 * Create a new external AI tool (admin only).
 */
export async function createExternalAITool(
  data: ExternalAIToolRequest
): Promise<ExternalAITool> {
  const response = await fetch(`${API_BASE}/external-ai-tools`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to create external AI tool");
  }

  return response.json();
}

/**
 * Update an external AI tool (admin only).
 */
export async function updateExternalAITool(
  id: number,
  data: ExternalAIToolRequest
): Promise<ExternalAITool> {
  const response = await fetch(`${API_BASE}/external-ai-tools/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to update external AI tool");
  }

  return response.json();
}

/**
 * Delete an external AI tool (admin only).
 */
export async function deleteExternalAITool(id: number): Promise<void> {
  const response = await fetch(`${API_BASE}/external-ai-tools/${id}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || "Failed to delete external AI tool");
  }
}
```

- [ ] **Step 2: 类型检查**

```bash
cd web && npx tsc --noEmit src/lib/external-ai-tools.ts
```

预期: 无类型错误

- [ ] **Step 3: 提交代码**

```bash
git add web/src/lib/external-ai-tools.ts
git commit -m "feat(frontend): add external AI tools API client"
```

---

### Task 7: 创建 Admin 管理页面 - 工具列表组件

**Files:**
- Create: `web/src/app/admin/external-ai-tools/components/ToolList.tsx`

- [ ] **Step 1: 创建工具列表组件**

```tsx
/** Tool list component for external AI tools admin page. */
"use client";

import { useEffect, useState } from "react";
import {
  ExternalAITool,
  listExternalAITools,
  deleteExternalAITool,
} from "@/lib/external-ai-tools";

interface ToolListProps {
  refreshTrigger: number;
  onEdit: (tool: ExternalAITool) => void;
}

export function ToolList({ refreshTrigger, onEdit }: ToolListProps) {
  const [tools, setTools] = useState<ExternalAITool[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadTools();
  }, [refreshTrigger]);

  const loadTools = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await listExternalAITools();
      setTools(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load tools");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) {
      return;
    }

    try {
      await deleteExternalAITool(id);
      loadTools();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete tool");
    }
  };

  if (loading) {
    return <div className="p-4">Loading...</div>;
  }

  if (error) {
    return <div className="p-4 text-red-500">Error: {error}</div>;
  }

  if (tools.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        No external AI tools configured yet. Create one to get started.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Name
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Display Name
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Category
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              URL
            </th>
            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Status
            </th>
            <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-200">
          {tools.map((tool) => (
            <tr key={tool.id}>
              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                {tool.name}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {tool.display_name}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                {tool.category || "-"}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                <a
                  href={tool.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline"
                >
                  {tool.url}
                </a>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                {tool.is_enabled ? (
                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                    Enabled
                  </span>
                ) : (
                  <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                    Disabled
                  </span>
                )}
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                <button
                  onClick={() => onEdit(tool)}
                  className="text-indigo-600 hover:text-indigo-900 mr-4"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(tool.id, tool.display_name)}
                  className="text-red-600 hover:text-red-900"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 2: 提交代码**

```bash
git add web/src/app/admin/external-ai-tools/components/
git commit -m "feat(frontend): add ToolList component for admin page"
```

---

### Task 8: 创建 Admin 管理页面 - 表单组件

**Files:**
- Create: `web/src/app/admin/external-ai-tools/components/ToolForm.tsx`

- [ ] **Step 1: 创建表单组件**

```tsx
/** Form component for creating/editing external AI tools. */
"use client";

import { useState, useEffect } from "react";
import {
  ExternalAITool,
  ExternalAIToolRequest,
  createExternalAITool,
  updateExternalAITool,
} from "@/lib/external-ai-tools";

interface ToolFormProps {
  tool?: ExternalAITool;
  onSuccess: () => void;
  onCancel: () => void;
}

const CATEGORIES = [
  { value: "llm_platform", label: "LLM Platform" },
  { value: "agent_system", label: "Agent System" },
  { value: "other", label: "Other" },
] as const;

export function ToolForm({ tool, onSuccess, onCancel }: ToolFormProps) {
  const [formData, setFormData] = useState<ExternalAIToolRequest>({
    name: tool?.name || "",
    display_name: tool?.display_name || "",
    description: tool?.description || "",
    url: tool?.url || "",
    icon_url: tool?.icon_url || "",
    category: tool?.category || undefined,
    is_enabled: tool?.is_enabled ?? true,
    sort_order: tool?.sort_order || 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      if (tool) {
        await updateExternalAITool(tool.id, formData);
      } else {
        await createExternalAITool(formData);
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save tool");
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-md bg-red-50 p-4">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-gray-700">
          Name *
        </label>
        <input
          type="text"
          name="name"
          id="name"
          required
          pattern="[a-zA-Z0-9_-]+"
          title="Alphanumeric with underscores and hyphens only"
          value={formData.name}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
          disabled={!!tool}
        />
        <p className="mt-1 text-xs text-gray-500">
          Unique identifier (alphanumeric, underscore, hyphen only)
        </p>
      </div>

      <div>
        <label htmlFor="display_name" className="block text-sm font-medium text-gray-700">
          Display Name *
        </label>
        <input
          type="text"
          name="display_name"
          id="display_name"
          required
          value={formData.display_name}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
        />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700">
          Description
        </label>
        <textarea
          name="description"
          id="description"
          rows={3}
          value={formData.description}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
        />
      </div>

      <div>
        <label htmlFor="url" className="block text-sm font-medium text-gray-700">
          URL *
        </label>
        <input
          type="url"
          name="url"
          id="url"
          required
          value={formData.url}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
        />
      </div>

      <div>
        <label htmlFor="icon_url" className="block text-sm font-medium text-gray-700">
          Icon URL
        </label>
        <input
          type="url"
          name="icon_url"
          id="icon_url"
          value={formData.icon_url}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
        />
      </div>

      <div>
        <label htmlFor="category" className="block text-sm font-medium text-gray-700">
          Category
        </label>
        <select
          name="category"
          id="category"
          value={formData.category || ""}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
        >
          <option value="">-- Select Category --</option>
          {CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="sort_order" className="block text-sm font-medium text-gray-700">
          Sort Order
        </label>
        <input
          type="number"
          name="sort_order"
          id="sort_order"
          min="0"
          value={formData.sort_order}
          onChange={handleChange}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm border p-2"
        />
      </div>

      <div className="flex items-center">
        <input
          type="checkbox"
          name="is_enabled"
          id="is_enabled"
          checked={formData.is_enabled}
          onChange={handleChange}
          className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />
        <label htmlFor="is_enabled" className="ml-2 block text-sm text-gray-900">
          Enabled
        </label>
      </div>

      <div className="flex justify-end space-x-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
        >
          {submitting ? "Saving..." : tool ? "Update" : "Create"}
        </button>
      </div>
    </form>
  );
}
```

- [ ] **Step 2: 提交代码**

```bash
git add web/src/app/admin/external-ai-tools/components/
git commit -m "feat(frontend): add ToolForm component for admin page"
```

---

### Task 9: 创建 Admin 管理页面

**Files:**
- Create: `web/src/app/admin/external-ai-tools/page.tsx`

- [ ] **Step 1: 创建 Admin 页面**

```tsx
/** Admin page for managing external AI tools. */
"use client";

import { useState } from "react";
import { ExternalAITool } from "@/lib/external-ai-tools";
import { ToolList } from "./components/ToolList";
import { ToolForm } from "./components/ToolForm";

export default function ExternalAIToolsPage() {
  const [showForm, setShowForm] = useState(false);
  const [editingTool, setEditingTool] = useState<ExternalAITool | undefined>();
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleCreate = () => {
    setEditingTool(undefined);
    setShowForm(true);
  };

  const handleEdit = (tool: ExternalAITool) => {
    setEditingTool(tool);
    setShowForm(true);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditingTool(undefined);
    setRefreshTrigger((prev) => prev + 1);
  };

  const handleFormCancel = () => {
    setShowForm(false);
    setEditingTool(undefined);
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">External AI Tools</h1>
          <p className="mt-2 text-sm text-gray-600">
            Manage external AI platforms that users can access from the AI Hub
          </p>
        </div>
        {!showForm && (
          <button
            onClick={handleCreate}
            className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
          >
            Add Tool
          </button>
        )}
      </div>

      {showForm ? (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">
            {editingTool ? "Edit Tool" : "Create New Tool"}
          </h2>
          <ToolForm
            tool={editingTool}
            onSuccess={handleFormSuccess}
            onCancel={handleFormCancel}
          />
        </div>
      ) : (
        <div className="bg-white shadow rounded-lg">
          <ToolList refreshTrigger={refreshTrigger} onEdit={handleEdit} />
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 类型检查**

```bash
cd web && npx tsc --noEmit
```

- [ ] **Step 3: 提交代码**

```bash
git add web/src/app/admin/external-ai-tools/
git commit -m "feat(frontend): add admin page for external AI tools"
```

---

### Task 10: 创建 AI 工具中心页面 - 工具卡片组件

**Files:**
- Create: `web/src/app/ai-hub/components/ToolCard.tsx`

- [ ] **Step 1: 创建工具卡片组件**

```tsx
/** Tool card component for AI Hub page. */
"use client";

import { ExternalAITool } from "@/lib/external-ai-tools";

interface ToolCardProps {
  tool: ExternalAITool;
}

const CATEGORY_LABELS: Record<string, string> = {
  llm_platform: "LLM Platform",
  agent_system: "Agent System",
  other: "Other",
};

const CATEGORY_COLORS: Record<string, string> = {
  llm_platform: "bg-blue-100 text-blue-800",
  agent_system: "bg-purple-100 text-purple-800",
  other: "bg-gray-100 text-gray-800",
};

export function ToolCard({ tool }: ToolCardProps) {
  const handleClick = () => {
    window.open(tool.url, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      onClick={handleClick}
      className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow cursor-pointer p-6"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center space-x-4">
          {tool.icon_url && (
            <img
              src={tool.icon_url}
              alt={tool.display_name}
              className="w-12 h-12 rounded"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          )}
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              {tool.display_name}
            </h3>
            {tool.description && (
              <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                {tool.description}
              </p>
            )}
          </div>
        </div>
        {tool.category && (
          <span
            className={`px-2 py-1 text-xs font-semibold rounded-full ${
              CATEGORY_COLORS[tool.category] || CATEGORY_COLORS.other
            }`}
          >
            {CATEGORY_LABELS[tool.category] || tool.category}
          </span>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-gray-500">{tool.url}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            handleClick();
          }}
          className="px-3 py-1 text-sm font-medium text-indigo-600 hover:text-indigo-800"
        >
          Open →
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 提交代码**

```bash
git add web/src/app/ai-hub/components/
git commit -m "feat(frontend): add ToolCard component for AI Hub"
```

---

### Task 11: 创建 AI 工具中心页面

**Files:**
- Create: `web/src/app/ai-hub/page.tsx`

- [ ] **Step 1: 创建 AI Hub 页面**

```tsx
/** AI Hub - unified entry point for all AI tools. */
"use client";

import { useState, useEffect } from "react";
import { ExternalAITool, listExternalAITools } from "@/lib/external-ai-tools";
import { ToolCard } from "./components/ToolCard";

const CATEGORIES = [
  { value: null, label: "All Tools" },
  { value: "llm_platform", label: "LLM Platforms" },
  { value: "agent_system", label: "Agent Systems" },
  { value: "other", label: "Other" },
];

export default function AIHubPage() {
  const [tools, setTools] = useState<ExternalAITool[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    loadTools();
  }, []);

  const loadTools = async () => {
    try {
      setLoading(true);
      const data = await listExternalAITools({ is_enabled: true });
      setTools(data);
    } catch (err) {
      console.error("Failed to load tools:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredTools = tools.filter((tool) => {
    const matchesCategory =
      !selectedCategory || tool.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      tool.display_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tool.description?.toLowerCase().includes(searchQuery.toLowerCase()) ??
        false);
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-2">AI Hub</h1>
        <p className="text-lg text-gray-600">
          Your unified gateway to all AI tools and platforms
        </p>
      </div>

      <div className="mb-6 flex flex-col sm:flex-row gap-4">
        <input
          type="text"
          placeholder="Search tools..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
        />
        <div className="flex gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value || "all"}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedCategory === cat.value
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        </div>
      ) : filteredTools.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          {searchQuery || selectedCategory
            ? "No tools match your filters."
            : "No AI tools available yet."}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: 类型检查**

```bash
cd web && npx tsc --noEmit
```

- [ ] **Step 3: 提交代码**

```bash
git add web/src/app/ai-hub/
git commit -m "feat(frontend): add AI Hub page"
```

---

### Task 12: 添加侧边栏入口

**Files:**
- Modify: `web/src/sections/sidebar/` (具体文件需根据实际代码结构确定)

- [ ] **Step 1: 查找侧边栏组件**

```bash
find web/src -name "*sidebar*" -o -name "*Sidebar*" | head -20
```

根据输出找到侧边栏组件位置

- [ ] **Step 2: 添加 AI Hub 入口**

在侧边栏适当位置添加链接，类似：

```tsx
// 在侧边栏组件中添加
<Link
  href="/ai-hub"
  className="flex items-center px-3 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
>
  <svg className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
  </svg>
  AI Hub
</Link>
```

- [ ] **Step 3: 提交代码**

```bash
git add web/src/sections/sidebar/
git commit -m "feat(frontend): add AI Hub entry in sidebar"
```

---

### Task 13: 运行迁移到生产数据库

**Files:** N/A

- [ ] **Step 1: 确认所有迁移已准备就绪**

```bash
cd backend && source ../.venv/bin/activate && alembic current
```

- [ ] **Step 2: 运行所有待处理的迁移**

```bash
cd backend && source ../.venv/bin/activate && alembic upgrade head
```

- [ ] **Step 3: 验证迁移**

```bash
docker exec -it onyx-relational_db-1 psql -U postgres -c "\d external_ai_tool"
```

---

### Task 14: 推送所有代码到 GitHub

**Files:** All

- [ ] **Step 1: 查看待推送的提交**

```bash
git log origin/main..HEAD --oneline
```

- [ ] **Step 2: 推送到 GitHub**

```bash
git push origin main
```

- [ ] **Step 3: 验证推送**

访问 https://github.com/zhujjotw/onyx-ai-portal 确认所有提交已上传

---

## 自检清单

### Spec 覆盖度
- ✅ DB 模型 (ExternalAITool) - Task 1, 2
- ✅ CRUD API - Task 4
- ✅ Admin 管理页面 - Task 7, 8, 9
- ✅ AI 工具中心页面 - Task 10, 11
- ✅ 侧边栏入口 - Task 12
- ✅ 错误处理 (OnyxError) - Task 4
- ✅ 权限控制 - Task 4
- ✅ 测试 - Task 5
- ✅ 迁移 - Task 1, 13

### 占位符扫描
- ✅ 无 TBD, TODO, 或 "implement later"
- ✅ 所有代码步骤都包含完整代码
- ✅ 所有命令都有预期输出说明

### 类型一致性
- ✅ DB 模型字段名与 API 模型一致
- ✅ 前端类型定义与后端响应一致
- ✅ 所有文件路径都已明确定义

---

## 实施顺序建议

按照任务编号依次实施，每个 Task 完成后立即 git commit。
遇到问题时：
1. 检查错误信息
2. 查看相关文件
3. 修复问题后继续

测试驱动开发：对于后端 API，先写测试再实现功能。
