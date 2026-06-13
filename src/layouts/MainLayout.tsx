import { useState, useEffect } from 'react';
import { Layout, Menu, Select, Spin, Badge, Avatar, Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import {
  LayoutDashboard,
  Building2,
  TrendingUp,
  Wallet,
  Users,
  Tag,
  AlertTriangle,
  FileBarChart,
  ChevronLeft,
  ChevronRight,
  Bell,
  User,
  Building,
} from 'lucide-react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useDashboardStore } from '@/store';
import { cn } from '@/lib/utils';

const { Header, Sider, Content } = Layout;

const MENU_ITEMS: MenuProps['items'] = [
  { key: '/', icon: <LayoutDashboard size={18} />, label: '总览看板' },
  { key: '/project', icon: <Building2 size={18} />, label: '项目管理' },
  { key: '/sales', icon: <TrendingUp size={18} />, label: '去化分析' },
  { key: '/payment', icon: <Wallet size={18} />, label: '回款追踪' },
  { key: '/customer', icon: <Users size={18} />, label: '客户分析' },
  { key: '/price', icon: <Tag size={18} />, label: '价格分析' },
  { key: '/alert', icon: <AlertTriangle size={18} />, label: '预警中心' },
  { key: '/report', icon: <FileBarChart size={18} />, label: '报表中心' },
];

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [alertCount, setAlertCount] = useState(0);

  const {
    data,
    loading,
    selectedProjectId,
    setSelectedProjectId,
    loadData,
    alerts,
  } = useDashboardStore();

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const unacked = alerts.filter((a) => !a.acknowledged).length;
    setAlertCount(unacked);
  }, [alerts]);

  if (loading && data.projects.length === 0) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-slate-50">
        <Spin size="large" tip="正在加载数据..." />
      </div>
    );
  }

  const handleProjectChange = (value: string) => {
    setSelectedProjectId(value);
  };

  return (
    <Layout className="h-screen overflow-hidden">
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={220}
        className="bg-slate-900 border-r border-slate-800"
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800">
          <div className={cn('flex items-center gap-2 overflow-hidden', collapsed && 'justify-center')}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
              <Building size={18} className="text-white" />
            </div>
            {!collapsed && (
              <div className="overflow-hidden">
                <div className="text-white font-bold text-sm truncate">地产营销看板</div>
                <div className="text-slate-400 text-xs truncate">Sales Analytics</div>
              </div>
            )}
          </div>
        </div>

        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          onClick={({ key }) => navigate(key)}
          items={MENU_ITEMS}
          className="mt-2 border-none bg-transparent"
          style={{ background: 'transparent' }}
        />

        <div
          className="absolute bottom-0 left-0 right-0 h-12 border-t border-slate-800 flex items-center justify-center cursor-pointer hover:bg-slate-800 transition-colors"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? (
            <ChevronRight size={18} className="text-slate-400" />
          ) : (
            <ChevronLeft size={18} className="text-slate-400" />
          )}
        </div>
      </Sider>

      <Layout className="bg-slate-50">
        <Header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold text-slate-800">
              {((MENU_ITEMS.find((m) => (m as { key: string }).key === location.pathname) as { label?: string })?.label) || '总览看板'}
            </h1>
            {location.pathname !== '/alert' && location.pathname !== '/report' && (
              <Select
                value={selectedProjectId || undefined}
                onChange={handleProjectChange}
                style={{ width: 240 }}
                className="ml-4"
                size="large"
                options={data.projects.map((p) => ({ label: p.name, value: p.id }))}
                placeholder="选择项目"
              />
            )}
          </div>

          <div className="flex items-center gap-4">
            <Badge count={alertCount} offset={[-2, 2]} size="small">
              <button
                className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-slate-100 transition-colors relative"
                onClick={() => navigate('/alert')}
              >
                <Bell size={20} className="text-slate-600" />
              </button>
            </Badge>

            <Dropdown
              menu={{
                items: [
                  { key: '1', label: '个人中心', icon: <User size={14} /> },
                  { key: '2', label: '退出登录', danger: true },
                ],
              }}
              placement="bottomRight"
            >
              <div className="flex items-center gap-3 cursor-pointer hover:bg-slate-100 rounded-lg px-3 py-1.5 transition-colors">
                <Avatar size={34} className="bg-gradient-to-br from-indigo-500 to-purple-600">
                  <User size={18} />
                </Avatar>
                <div className="text-left hidden md:block">
                  <div className="text-sm font-medium text-slate-800">营销经理</div>
                  <div className="text-xs text-slate-500">admin@realestate.com</div>
                </div>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content className="flex-1 overflow-auto p-6">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
