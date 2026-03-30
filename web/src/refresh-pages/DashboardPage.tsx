"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Section } from "@/layouts/general-layouts";
import { useUser } from "@/providers/UserProvider";
import { Button } from "@opal/components";
import { Content, ContentAction } from "@opal/layouts";
import {
  SvgChatBubble,
  SvgSearch,
  SvgSettings,
  SvgUser,
  SvgDocument,
  SvgRobot,
  SvgActivity,
  SvgCheckCircle,
  SvgXCircle,
  SvgLoader,
} from "@opal/icons";
import { Text } from "@opal/components";
import OnyxInitializingLoader from "@/components/OnyxInitializingLoader";

// 类型定义
interface SystemStatus {
  overall: "healthy" | "degraded" | "down";
  services: {
    name: string;
    status: "healthy" | "degraded" | "down";
    message?: string;
  }[];
}

interface RecentActivity {
  id: string;
  type: "chat" | "search" | "document_upload" | "agent_created" | "error";
  title: string;
  description: string;
  timestamp: string;
  userId?: string;
}

interface QuickAction {
  id: string;
  title: string;
  description: string;
  icon: any;
  href: string;
  badge?: string;
}

// 快捷操作配置
const QUICK_ACTIONS: QuickAction[] = [
  {
    id: "new-chat",
    title: "新建对话",
    description: "开始与 AI 助手对话",
    icon: SvgChatBubble,
    href: "/app",
  },
  {
    id: "search",
    title: "智能搜索",
    description: "搜索企业文档",
    icon: SvgSearch,
    href: "/app?mode=search",
  },
  {
    id: "agents",
    title: "AI 助手",
    description: "管理和配置 AI Agent",
    icon: SvgRobot,
    href: "/app/agents",
  },
  {
    id: "documents",
    title: "文档管理",
    description: "查看和管理文档",
    icon: SvgDocument,
    href: "/admin/documents",
  },
  {
    id: "admin",
    title: "系统设置",
    description: "配置系统参数",
    icon: SvgSettings,
    href: "/admin",
  },
];

// 获取系统状态
const fetcher = (url: string) => fetch(url).then((res) => res.json());

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useUser();
  const [isLoading, setIsLoading] = useState(true);

  // 获取系统状态
  const { data: systemStatus, error: statusError } = useSWR<SystemStatus>(
    "/api/dashboard/status",
    fetcher,
    {
      refreshInterval: 30000, // 每30秒刷新
    }
  );

  // 获取最近活动
  const { data: activities, error: activitiesError } = useSWR<RecentActivity[]>(
    "/api/dashboard/activities",
    fetcher,
    {
      refreshInterval: 60000, // 每分钟刷新
    }
  );

  useEffect(() => {
    if (user) {
      setIsLoading(false);
    }
  }, [user]);

  if (!user) {
    return <OnyxInitializingLoader />;
  }

  if (isLoading) {
    return <OnyxInitializingLoader />;
  }

  // 获取状态图标
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <SvgCheckCircle className="w-5 h-5 text-status-success-05" />;
      case "degraded":
        return <SvgLoader className="w-5 h-5 text-status-warning-05" />;
      case "down":
        return <SvgXCircle className="w-5 h-5 text-status-error-05" />;
      default:
        return <SvgLoader className="w-5 h-5 text-text-03" />;
    }
  };

  // 获取活动图标
  const getActivityIcon = (type: string) => {
    switch (type) {
      case "chat":
        return <SvgChatBubble className="w-5 h-5" />;
      case "search":
        return <SvgSearch className="w-5 h-5" />;
      case "document_upload":
        return <SvgDocument className="w-5 h-5" />;
      case "agent_created":
        return <SvgRobot className="w-5 h-5" />;
      case "error":
        return <SvgXCircle className="w-5 h-5" />;
      default:
        return <SvgActivity className="w-5 h-5" />;
    }
  };

  // 获取活动颜色
  const getActivityColor = (type: string) => {
    switch (type) {
      case "chat":
        return "bg-theme-primary-01 text-theme-primary-05";
      case "search":
        return "bg-theme-blue-01 text-theme-blue-05";
      case "document_upload":
        return "bg-action-link-01 text-action-link-05";
      case "agent_created":
        return "bg-status-success-01 text-status-success-05";
      case "error":
        return "bg-status-error-01 text-status-error-05";
      default:
        return "bg-background-tint-02 text-text-05";
    }
  };

  return (
    <div className="w-full h-full flex flex-col">
      {/* 页面头部 */}
      <div className="border-b border-border-02 bg-background-neutral-01">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <div>
              <Text font="heading-h1" color="text-05">
                欢迎回来，{user?.personalization?.name || "用户"}！
              </Text>
              <Text font="secondary-body" color="text-03">
                统一 AI 门户 - 查看所有服务的状态和活动
              </Text>
            </div>
            <Button
              icon={SvgChatBubble}
              prominence="primary"
              onClick={() => router.push("/app")}
            >
              开始对话
            </Button>
          </div>
        </div>
      </div>

      {/* 主内容区域 */}
      <div className="flex-1 overflow-y-auto bg-background-neutral-02">
        <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
          {/* 系统状态概览 */}
          <Section
            flexDirection="column"
            gap={4}
            className="w-full"
          >
            <Text font="heading-h3" color="text-05">
              系统状态
            </Text>

            {statusError ? (
              <div className="p-4 bg-status-error-01 border border-status-error-03 rounded-lg">
                <Text font="main-ui-body" color="status-error-05">
                  无法加载系统状态信息
                </Text>
              </div>
            ) : !systemStatus ? (
              <div className="p-8 flex items-center justify-center">
                <SvgLoader className="w-8 h-8 animate-spin text-text-03" />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* 整体状态 */}
                <div className="col-span-full">
                  <ContentAction
                    sizePreset="main-ui"
                    variant="section"
                    icon={
                      systemStatus.overall === "healthy"
                        ? SvgCheckCircle
                        : systemStatus.overall === "degraded"
                        ? SvgLoader
                        : SvgXCircle
                    }
                    title={`系统状态: ${
                      systemStatus.overall === "healthy"
                        ? "正常运行"
                        : systemStatus.overall === "degraded"
                        ? "部分降级"
                        : "服务中断"
                    }`}
                    description={
                      systemStatus.overall === "healthy"
                        ? "所有服务运行正常"
                        : "部分服务可能存在问题"
                    }
                    rightChildren={
                      <div
                        className={`px-3 py-1 rounded-full text-sm font-medium ${
                          systemStatus.overall === "healthy"
                            ? "bg-status-success-01 text-status-success-05"
                            : systemStatus.overall === "degraded"
                            ? "bg-status-warning-01 text-status-warning-05"
                            : "bg-status-error-01 text-status-error-05"
                        }`}
                      >
                        {systemStatus.overall.toUpperCase()}
                      </div>
                    }
                  />
                </div>

                {/* 各个服务状态 */}
                {systemStatus.services.map((service) => (
                  <ContentAction
                    key={service.name}
                    sizePreset="secondary"
                    variant="section"
                    icon={getStatusIcon(service.status)}
                    title={service.name}
                    description={service.message || "运行正常"}
                    rightChildren={getStatusIcon(service.status)}
                  />
                ))}
              </div>
            )}
          </Section>

          {/* 快捷操作 */}
          <Section
            flexDirection="column"
            gap={4}
            className="w-full"
          >
            <Text font="heading-h3" color="text-05">
              快捷操作
            </Text>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  onClick={() => router.push(action.href)}
                  className="text-left p-4 bg-background-neutral-01 border border-border-02 rounded-lg hover:border-theme-primary-03 hover:shadow-sm transition-all"
                >
                  <Content
                    sizePreset="main-ui"
                    variant="section"
                    icon={action.icon}
                    title={action.title}
                    description={action.description}
                  />
                  {action.badge && (
                    <div className="mt-2">
                      <span className="px-2 py-1 text-xs font-medium bg-theme-primary-01 text-theme-primary-05 rounded-full">
                        {action.badge}
                      </span>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </Section>

          {/* 最近活动 */}
          <Section
            flexDirection="column"
            gap={4}
            className="w-full"
          >
            <div className="flex items-center justify-between">
              <Text font="heading-h3" color="text-05">
                最近活动
              </Text>
              <Button
                variant="default"
                prominence="tertiary"
                size="sm"
                onClick={() => router.push("/admin/performance/query-history")}
              >
                查看全部
              </Button>
            </div>

            {activitiesError ? (
              <div className="p-4 bg-status-error-01 border border-status-error-03 rounded-lg">
                <Text font="main-ui-body" color="status-error-05">
                  无法加载活动信息
                </Text>
              </div>
            ) : !activities ? (
              <div className="p-8 flex items-center justify-center">
                <SvgLoader className="w-8 h-8 animate-spin text-text-03" />
              </div>
            ) : activities.length === 0 ? (
              <Content
                sizePreset="main-ui"
                variant="section"
                icon={SvgActivity}
                title="暂无活动"
                description="开始使用 AI 服务后，这里将显示您的活动记录"
              />
            ) : (
              <div className="space-y-3">
                {activities.slice(0, 10).map((activity) => (
                  <ContentAction
                    key={activity.id}
                    sizePreset="main-ui"
                    variant="section"
                    icon={getActivityIcon(activity.type)}
                    title={activity.title}
                    description={activity.description}
                    rightChildren={
                      <Text font="secondary-action" color="text-03">
                        {new Date(activity.timestamp).toLocaleString("zh-CN")}
                      </Text>
                    }
                  />
                ))}
              </div>
            )}
          </Section>

          {/* 统计卡片（可选扩展） */}
          <Section
            flexDirection="column"
            gap={4}
            className="w-full"
          >
            <Text font="heading-h3" color="text-05">
              使用统计
            </Text>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Content
                sizePreset="main-ui"
                variant="heading"
                icon={SvgChatBubble}
                title="今日对话"
                description="24 小时内的对话次数"
              />
              <Content
                sizePreset="main-ui"
                variant="heading"
                icon={SvgSearch}
                title="今日搜索"
                description="24 小时内的搜索次数"
              />
              <Content
                sizePreset="main-ui"
                variant="heading"
                icon={SvgDocument}
                title="文档数量"
                description="已索引的文档总数"
              />
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
