import RlHodActionsScreen from './pages/RlHodActionsScreen';
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";
import GatePass from "./pages/GatePass";
import MaterialSlipScreen from "./pages/MaterialSlipScreen";
import RgpInputScreen from "./pages/RgpInputScreen";
import RgpCreateScreen from "./pages/RgpCreateScreen";
import RgpChangeScreen from './pages/RgpChangeScreen';
import RgpDisplayScreen from './pages/RgpDisplayScreen';
import RgpReportScreen from './pages/RgpReportScreen';
import NrgpInputScreen from './pages/NrgpInputScreen';
import NrgpCreateScreen from './pages/NrgpCreateScreen';
import NrgpChangeScreen from './pages/NrgpChangeScreen';
import NrgpDisplayScreen from './pages/NrgpDisplayScreen';
import NrgpReportScreen from './pages/NrgpReportScreen';
import GatePassScreen from './pages/GatePassScreen';
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { AppLayout } from "./components/layout/AppLayout";
import { useRole } from "./lib/roles";
import { fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings } from "./lib/sapConfig";

// Pages
import Dashboard from "./pages/Dashboard";
import WorkOrders from "./pages/WorkOrders";
import CreateWorkOrder from "./pages/CreateWorkOrder";
import Notifications from "./pages/Notifications";
import NotificationNumberEntry from "./pages/NotificationNumberEntry";
import WorkOrderNumberEntry from "./pages/WorkOrderNumberEntry";
import CreateNotification from "./pages/CreateNotification";
import OrderConfirmation from "./pages/OrderConfirmation";
import EquipmentPage from "./pages/EquipmentPage";
import CreateEquipment from "./pages/CreateEquipment";
import EquipmentNumberEntry from "./pages/EquipmentNumberEntry";
import FunctionalLocationNumberEntry from "./pages/FunctionalLocationNumberEntry";
import FunctionalLocations from "./pages/FunctionalLocations";
import CreateFunctionalLocation from "./pages/CreateFunctionalLocation";
import MeasuringPoints from "./pages/MeasuringPoints";
import CreateMeasuringPoint from "./pages/CreateMeasuringPoint";
import MeasuringDocuments from "./pages/MeasuringDocuments";
import CreateMeasuringDocument from "./pages/CreateMeasuringDocument";
import DisplayMeasuringDocument from "./pages/DisplayMeasuringDocument";
import WorkCentres from "./pages/WorkCentres";
import CreateWorkCentre from "./pages/CreateWorkCentre";
import WorkCenterNumberEntry from "./pages/WorkCenterNumberEntry";
import {
  Characteristics, CreateCharacteristic, BOMPage, CreateBOM,
  ClassManagement, CreateClass, ChangeClass, MaintenancePlans, CreateMaintenancePlan,
  TaskLists, CreateTaskList, Catalog,
} from "./pages/PlanningPages";
import {
  Permits, CreatePermit,
  PurchaseRequisitionPage, CreatePurchaseRequisition, ChangePurchaseRequisition, PRApprovals,
  StockLookup,
} from "./pages/InventoryPages";
import Login from "./pages/Login";
import { AuthGate } from "./components/AuthGate";
import NotFound from "./pages/NotFound";
import CalibrationDue from "./pages/CalibrationDue";
import MaintenanceDue from "./pages/MaintenanceDue";
import UserRoleManagement from "./pages/UserRoleManagement";
import HelpSupport from "./pages/HelpSupport";
import SalientFeatures from "./pages/SalientFeatures";
import EquipmentAvailability from "./pages/kpi/EquipmentAvailability";
import MTBFReport from "./pages/kpi/MTBFReport";
import MTTRReport from "./pages/kpi/MTTRReport";
import MaintenanceCostReport from "./pages/kpi/MaintenanceCostReport";
import BreakdownFrequency from "./pages/kpi/BreakdownFrequency";
import PMCompliance from "./pages/kpi/PMCompliance";
import SpareLifeReport from "./pages/kpi/SpareLifeReport";
import SapIntegration from "./pages/SapIntegration";
import InstallApp from "./pages/InstallApp";
import SharviAI from "./pages/SharviAI";

const queryClient = new QueryClient();

/** Redirects users to Dashboard if they don't have access to the current path */
const RoleGuard = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const { hasAccess, meta } = useRole();
  const lastBlocked = useRef<string>('');

  // Allow root and login through
  const path = location.pathname;
  const allowed = path === '/' || path === '/login' || hasAccess(path);

  useEffect(() => {
    if (!allowed && lastBlocked.current !== path) {
      lastBlocked.current = path;
      toast.error('Access denied', {
        description: `${meta.name} role does not have access to this page`,
      });
    }
  }, [allowed, path, meta.name]);

  if (!allowed) return <Navigate to="/" replace />;
  return <>{children}</>;
};

const App = () => {
  useEffect(() => {
    // Hydrate the localStorage cache from cloud so pages that read configs
    // synchronously (Notifications, Equipment, etc.) get fresh data.
    fetchSapConfigs().catch((e) => console.error('SAP config hydration failed:', e));
    fetchSapSystems().catch((e) => console.error('SAP systems hydration failed:', e));
    fetchMiddlewareSettings().catch((e) => console.error('SAP middleware hydration failed:', e));
  }, []);

  return (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem themes={["light","dark","glass"]} storageKey="app-look">
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={
            <AuthGate><AppLayout>
              <RoleGuard>
              <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/calibration-due" element={<CalibrationDue />} />
            <Route path="/maintenance-due" element={<MaintenanceDue />} />

            {/* Work Orders */}
            <Route path="/work-orders" element={<WorkOrders />} />
            <Route path="/work-orders/create" element={<CreateWorkOrder />} />
            <Route path="/work-orders/edit" element={<WorkOrderNumberEntry mode="edit" />} />
            <Route path="/work-orders/display" element={<WorkOrderNumberEntry mode="display" />} />
            <Route path="/work-orders/:orderNumber/display" element={<CreateWorkOrder key="work-order-display" />} />
            <Route path="/work-orders/:orderNumber" element={<CreateWorkOrder key="work-order-edit" />} />

            {/* Notifications */}
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/notifications/create" element={<CreateNotification />} />
            <Route path="/notifications/edit" element={<NotificationNumberEntry mode="edit" />} />
            <Route path="/notifications/display" element={<NotificationNumberEntry mode="display" />} />
            <Route path="/notifications/:notificationNumber/display" element={<CreateNotification />} />
            <Route path="/notifications/:notificationNumber" element={<CreateNotification />} />

            {/* Order Confirmation */}
            <Route path="/order-confirmation" element={<OrderConfirmation />} />

            {/* Equipment */}
            <Route path="/equipment" element={<EquipmentPage />} />
            <Route path="/equipment/create" element={<CreateEquipment />} />
            <Route path="/equipment/edit" element={<EquipmentNumberEntry mode="edit" />} />
            <Route path="/equipment/display" element={<EquipmentNumberEntry mode="display" />} />
            <Route path="/equipment/:equipmentNumber/display" element={<CreateEquipment key="equipment-display" />} />
            <Route path="/equipment/:equipmentNumber" element={<CreateEquipment key="equipment-edit" />} />

            {/* Functional Locations */}
            <Route path="/functional-locations" element={<FunctionalLocations />} />
            <Route path="/functional-locations/create" element={<CreateFunctionalLocation />} />
            <Route path="/functional-locations/edit" element={<FunctionalLocationNumberEntry mode="edit" />} />
            <Route path="/functional-locations/display" element={<FunctionalLocationNumberEntry mode="display" />} />
            <Route path="/functional-locations/:locationId/display" element={<CreateFunctionalLocation key="floc-display" />} />
            <Route path="/functional-locations/:locationId" element={<CreateFunctionalLocation key="floc-edit" />} />

            {/* Measuring Points */}
            <Route path="/measuring-points" element={<MeasuringPoints />} />
            <Route path="/measuring-points/create" element={<CreateMeasuringPoint />} />

            {/* Measuring Documents */}
            <Route path="/measuring-documents" element={<MeasuringDocuments />} />
            <Route path="/measuring-documents/create" element={<CreateMeasuringDocument />} />
            <Route path="/measuring-documents/display" element={<DisplayMeasuringDocument />} />

            {/* Work Centres */}
            <Route path="/work-centres" element={<WorkCentres />} />
            <Route path="/work-centres/create" element={<CreateWorkCentre />} />
            <Route path="/work-centres/edit" element={<WorkCenterNumberEntry key="wc-edit-entry" mode="edit" />} />
            <Route path="/work-centres/display" element={<WorkCenterNumberEntry key="wc-display-entry" mode="display" />} />
            <Route path="/work-centres/edit/:arbpl" element={<CreateWorkCentre key="wc-edit" />} />
            <Route path="/work-centres/display/:arbpl" element={<CreateWorkCentre key="wc-display" />} />

            {/* Planning */}
            <Route path="/characteristics" element={<Characteristics />} />
            <Route path="/characteristics/create" element={<CreateCharacteristic />} />
            <Route path="/bom" element={<BOMPage />} />
            <Route path="/bom/create" element={<CreateBOM />} />
            <Route path="/classes" element={<ClassManagement />} />
            <Route path="/classes/create" element={<CreateClass />} />
            <Route path="/classes/change" element={<ChangeClass />} />
            <Route path="/maintenance-plans" element={<MaintenancePlans />} />
            <Route path="/maintenance-plans/create" element={<CreateMaintenancePlan />} />
            <Route path="/task-lists" element={<TaskLists />} />
            <Route path="/task-lists/create" element={<CreateTaskList />} />
            <Route path="/catalog" element={<Catalog />} />

            {/* Inventory */}
            <Route path="/permits" element={<Permits />} />
            <Route path="/gate-pass" element={<Navigate to="/gate-pass/rgp" replace />} />
            <Route path="/gate-pass/rgp" element={<RgpInputScreen />} />
            <Route path="/gate-pass/rgp/create" element={<RgpCreateScreen />} />
            <Route path="/gate-pass/rgp/change" element={<RgpChangeScreen />} />
            <Route path="/gate-pass/rgp/display" element={<RgpDisplayScreen />} />
            <Route path="/gate-pass/rgp/report" element={<RgpReportScreen />} />
            <Route path="/gate-pass/nrgp" element={<NrgpInputScreen />} />
            <Route path="/gate-pass/nrgp/create" element={<NrgpCreateScreen />} />
            <Route path="/gate-pass/nrgp/change" element={<NrgpChangeScreen />} />
            <Route path="/gate-pass/nrgp/display" element={<NrgpDisplayScreen />} />
            <Route path="/gate-pass/nrgp/report" element={<NrgpReportScreen />} />
            <Route path="/gate-pass/:type" element={<GatePassScreen />} />
            <Route path="/gate-pass/:type/:tab" element={<GatePassScreen />} />
            <Route path="/gate-pass/rgp/hod-actions" element={<RlHodActionsScreen key="rgp" type="rgp" />} />
            <Route path="/gate-pass/nrgp/hod-actions" element={<RlHodActionsScreen key="nrgp" type="nrgp" />} />
            <Route path="/material-slip/issue" element={<MaterialSlipScreen key="issue" kind="issue" />} />
            <Route path="/material-slip/return" element={<MaterialSlipScreen key="return" kind="return" />} />
            <Route path="/permits/create" element={<CreatePermit />} />
            <Route path="/purchase-requisition" element={<PurchaseRequisitionPage />} />
            <Route path="/purchase-requisition/approvals" element={<PRApprovals />} />
            <Route path="/purchase-requisition/create" element={<CreatePurchaseRequisition />} />
            <Route path="/purchase-requisition/:prNumber" element={<ChangePurchaseRequisition />} />
            <Route path="/stock" element={<StockLookup />} />
            <Route path="/user-management" element={<UserRoleManagement />} />
            <Route path="/help" element={<HelpSupport />} />
            <Route path="/salient-features" element={<SalientFeatures />} />

            {/* KPI Reports */}
            <Route path="/kpi/equipment-availability" element={<EquipmentAvailability />} />
            <Route path="/kpi/mtbf" element={<MTBFReport />} />
            <Route path="/kpi/mttr" element={<MTTRReport />} />
            <Route path="/kpi/maintenance-cost" element={<MaintenanceCostReport />} />
            <Route path="/kpi/breakdown-frequency" element={<BreakdownFrequency />} />
            <Route path="/kpi/pm-compliance" element={<PMCompliance />} />
            <Route path="/kpi/spare-life" element={<SpareLifeReport />} />
            <Route path="/sap-integration" element={<SapIntegration />} />
            <Route path="/install" element={<InstallApp />} />
            <Route path="/sharvi-ai" element={<SharviAI />} />

            <Route path="*" element={<NotFound />} />
              </Routes>
              </RoleGuard>
            </AppLayout></AuthGate>
          } />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
  );
};

export default App;
