import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { ConfigProvider, App as AntdApp } from "antd";
import zhCN from "antd/locale/zh_CN";
import MainLayout from "@/layouts/MainLayout";
import DashboardPage from "@/pages/DashboardPage";
import ProjectPage from "@/pages/ProjectPage";
import SalesPage from "@/pages/SalesPage";
import PaymentPage from "@/pages/PaymentPage";
import CustomerPage from "@/pages/CustomerPage";
import PricePage from "@/pages/PricePage";
import AlertPage from "@/pages/AlertPage";
import ReportPage from "@/pages/ReportPage";

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: "#6366f1",
          colorInfo: "#6366f1",
          colorSuccess: "#10b981",
          colorWarning: "#f59e0b",
          colorError: "#f43f5e",
          borderRadius: 8,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif',
        },
        components: {
          Layout: {
            siderBg: "#0f172a",
            headerBg: "#ffffff",
          },
          Menu: {
            darkItemBg: "transparent",
            darkSubMenuItemBg: "transparent",
            darkItemSelectedBg: "#1e293b",
            darkItemSelectedColor: "#818cf8",
            darkItemColor: "#94a3b8",
            darkItemHoverColor: "#f8fafc",
          },
          Card: {
            borderRadiusLG: 12,
          },
          Progress: {
            colorInfo: "#6366f1",
          },
          Tag: {
            borderRadiusSM: 4,
          },
        },
      }}
    >
      <AntdApp>
        <Router>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/project" element={<ProjectPage />} />
              <Route path="/sales" element={<SalesPage />} />
              <Route path="/payment" element={<PaymentPage />} />
              <Route path="/customer" element={<CustomerPage />} />
              <Route path="/price" element={<PricePage />} />
              <Route path="/alert" element={<AlertPage />} />
              <Route path="/report" element={<ReportPage />} />
              <Route path="*" element={<DashboardPage />} />
            </Route>
          </Routes>
        </Router>
      </AntdApp>
    </ConfigProvider>
  );
}
