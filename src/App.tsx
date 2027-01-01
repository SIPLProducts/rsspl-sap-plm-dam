import { ThemeProvider } from "next-themes";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { lazy, Suspense, useEffect, useRef } from "react";
import { PageLoadingSkeleton } from "./components/shared/PageLoadingSkeleton";
import { ConfirmDialogHost } from "./components/shared/ConfirmDialog";
import { toast } from "sonner";
import { AppLayout } from "./components/layout/AppLayout";
import { useRole } from "./lib/roles";
import { fetchSapConfigs, fetchSapSystems, fetchMiddlewareSettings } from "./lib/sapConfig";

// Pages
import { AuthGate } from "./components/AuthGate";
import { AppNavigationProvider } from "./hooks/useAppBack";

const RlHodActionsScreen = lazy(() => import("./pages/RlHodActionsScreen"));
const GatePass = lazy(() => import("./pages/GatePass"));
const MaterialSlipScreen = lazy(() => import("./pages/MaterialSlipScreen"));
const RgpInputScreen = lazy(() => import("./pages/RgpInputScreen"));
const RgpCreateScreen = lazy(() => import("./pages/RgpCreateScreen"));
const RgpChangeScreen = lazy(() => import("./pages/RgpChangeScreen"));
const RgpDisplayScreen = lazy(() => import("./pages/RgpDisplayScreen"));
const RgpReportScreen = lazy(() => import("./pages/RgpReportScreen"));
const NrgpInputScreen = lazy(() => import("./pages/NrgpInputScreen"));
const NrgpCreateScreen = lazy(() => import("./pages/NrgpCreateScreen"));
const NrgpChangeScreen = lazy(() => import("./pages/NrgpChangeScreen"));
const NrgpDisplayScreen = lazy(() => import("./pages/NrgpDisplayScreen"));
const NrgpReportScreen = lazy(() => import("./pages/NrgpReportScreen"));
const GatePassScreen = lazy(() => import("./pages/GatePassScreen"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const WorkOrders = lazy(() => import("./pages/WorkOrders"));
const CreateWorkOrder = lazy(() => import("./pages/CreateWorkOrder"));
const Calibration = lazy(() => import("./pages/Calibration"));
const CalibrationCertificate = lazy(() => import("./pages/CalibrationCertificate"));
const CalibrationResultsRecording = lazy(() => import("./pages/CalibrationResultsRecording"));
const CalibrationResultsRecordingDisplay = lazy(() => import("./pages/CalibrationResultsRecordingDisplay"));
const CalibrationResultsRecordingChange = lazy(() => import("./pages/CalibrationResultsRecordingChange"));
const CalibrationUsageDecision = lazy(() => import("./pages/CalibrationUsageDecision"));
const CalibrationUsageDecisionChange = lazy(() => import("./pages/CalibrationUsageDecisionChange"));
const CalibrationUsageDecisionDisplay = lazy(() => import("./pages/CalibrationUsageDecisionDisplay"));
const Notifications = lazy(() => import("./pages/Notifications"));
const NotificationNumberEntry = lazy(() => import("./pages/NotificationNumberEntry"));
const WorkOrderNumberEntry = lazy(() => import("./pages/WorkOrderNumberEntry"));
const CreateNotification = lazy(() => import("./pages/CreateNotification"));
const OrderConfirmation = lazy(() => import("./pages/OrderConfirmation"));
const OrderConfirmationDisplay = lazy(() => import("./pages/OrderConfirmationDisplay"));
const OrderConfirmationCancel = lazy(() => import("./pages/OrderConfirmationCancel"));
const EquipmentPage = lazy(() => import("./pages/EquipmentPage"));
const CreateEquipment = lazy(() => import("./pages/CreateEquipment"));
const EquipmentNumberEntry = lazy(() => import("./pages/EquipmentNumberEntry"));
const FunctionalLocationNumberEntry = lazy(() => import("./pages/FunctionalLocationNumberEntry"));
const FunctionalLocations = lazy(() => import("./pages/FunctionalLocations"));
const CreateFunctionalLocation = lazy(() => import("./pages/CreateFunctionalLocation"));
const MeasuringPoints = lazy(() => import("./pages/MeasuringPoints"));
const CreateMeasuringPoint = lazy(() => import("./pages/CreateMeasuringPoint"));
const MeasuringDocuments = lazy(() => import("./pages/MeasuringDocuments"));
const CreateMeasuringDocument = lazy(() => import("./pages/CreateMeasuringDocument"));
const DisplayMeasuringDocument = lazy(() => import("./pages/DisplayMeasuringDocument"));
const WorkCentres = lazy(() => import("./pages/WorkCentres"));
const CreateWorkCentre = lazy(() => import("./pages/CreateWorkCentre"));
const WorkCenterNumberEntry = lazy(() => import("./pages/WorkCenterNumberEntry"));
const Characteristics = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.Characteristics })));
const CreateCharacteristic = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.CreateCharacteristic })));
const BOMPage = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.BOMPage })));
const CreateBOM = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.CreateBOM })));
const ClassManagement = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.ClassManagement })));
const CreateClass = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.CreateClass })));
const ChangeClass = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.ChangeClass })));
const MaintenancePlans = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.MaintenancePlans })));
const CreateMaintenancePlan = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.CreateMaintenancePlan })));
const TaskLists = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.TaskLists })));
const CreateTaskList = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.CreateTaskList })));
const Catalog = lazy(() => import("./pages/PlanningPages").then(m => ({ default: m.Catalog })));
const Permits = lazy(() => import("./pages/InventoryPages").then(m => ({ default: m.Permits })));
const CreatePermit = lazy(() => import("./pages/InventoryPages").then(m => ({ default: m.CreatePermit })));
const PurchaseRequisitionPage = lazy(() => import("./pages/InventoryPages").then(m => ({ default: m.PurchaseRequisitionPage })));
const CreatePurchaseRequisition = lazy(() => import("./pages/InventoryPages").then(m => ({ default: m.CreatePurchaseRequisition })));
const ChangePurchaseRequisition = lazy(() => import("./pages/InventoryPages").then(m => ({ default: m.ChangePurchaseRequisition })));
const PRApprovals = lazy(() => import("./pages/InventoryPages").then(m => ({ default: m.PRApprovals })));
const StockLookup = lazy(() => import("./pages/InventoryPages").then(m => ({ default: m.StockLookup })));
const Login = lazy(() => import("./pages/Login"));
const NotFound = lazy(() => import("./pages/NotFound"));
const CalibrationDue = lazy(() => import("./pages/CalibrationDue"));
const MaintenanceDue = lazy(() => import("./pages/MaintenanceDue"));
const UserRoleManagement = lazy(() => import("./pages/UserRoleManagement"));
const HelpSupport = lazy(() => import("./pages/HelpSupport"));
const SalientFeatures = lazy(() => import("./pages/SalientFeatures"));
const EquipmentAvailability = lazy(() => import("./pages/kpi/EquipmentAvailability"));
const MTBFReport = lazy(() => import("./pages/kpi/MTBFReport"));
const MTTRReport = lazy(() => import("./pages/kpi/MTTRReport"));
const MaintenanceCostReport = lazy(() => import("./pages/kpi/MaintenanceCostReport"));
const BreakdownFrequency = lazy(() => import("./pages/kpi/BreakdownFrequency"));
const PMCompliance = lazy(() => import("./pages/kpi/PMCompliance"));
const SpareLifeReport = lazy(() => import("./pages/kpi/SpareLifeReport"));
const SapIntegration = lazy(() => import("./pages/SapIntegration"));
const InstallApp = lazy(() => import("./pages/InstallApp"));
const SharviAI = lazy(() => import("./pages/SharviAI"));

const queryClient = new QueryClient();

/** Redirects users to Dashboard if they don't have access to the current path */
const RoleGuard = ({ children }: { children: React.ReactNode }) => {
  const location = useLocation();
  const { hasAccess, meta } = useRole();
  const lastBlocked = useRef<string>('');

  // Allow root and login through
  const path = location.pathname;
  const allowed = path === '/' || path === '/login' || path === '/sharvi-ai' || hasAccess(path);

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
      <Sonner />
      <ConfirmDialogHost />
      <BrowserRouter>
        <AppNavigationProvider>
        <Suspense fallback={<PageLoadingSkeleton />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={
            <AuthGate><AppLayout>
              <RoleGuard>
              <Suspense fallback={<PageLoadingSkeleton />}>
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
            <Route path="/notifications/create" element={<CreateNotification key="notification-create" />} />
            <Route path="/notifications/edit" element={<NotificationNumberEntry mode="edit" />} />
            <Route path="/notifications/display" element={<NotificationNumberEntry mode="display" />} />
            <Route path="/notifications/:notificationNumber/display" element={<CreateNotification key="notification-display" />} />
            <Route path="/notifications/:notificationNumber" element={<CreateNotification key="notification-change" />} />

            {/* Calibration */}
            <Route path="/calibration" element={<Calibration />} />
            <Route path="/calibration/certificate" element={<CalibrationCertificate />} />
            <Route path="/calibration/results-recording" element={<CalibrationResultsRecording />} />
            <Route path="/calibration/results-recording-change" element={<CalibrationResultsRecordingChange />} />
            <Route path="/calibration/results-recording-display" element={<CalibrationResultsRecordingDisplay />} />
            <Route path="/calibration/usage-decision" element={<CalibrationUsageDecision />} />
            <Route path="/calibration/usage-decision-change" element={<CalibrationUsageDecisionChange />} />
            <Route path="/calibration/usage-decision-display" element={<CalibrationUsageDecisionDisplay />} />

            {/* Order Confirmation */}
            <Route path="/order-confirmation" element={<OrderConfirmation />} />
            <Route path="/order-confirmation/display" element={<OrderConfirmationDisplay />} />
            <Route path="/order-confirmation/cancel" element={<OrderConfirmationCancel />} />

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
              </Suspense>
              </RoleGuard>
            </AppLayout></AuthGate>
          } />
        </Routes>
        </Suspense>
        </AppNavigationProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </ThemeProvider>
  );
};

export default App;
