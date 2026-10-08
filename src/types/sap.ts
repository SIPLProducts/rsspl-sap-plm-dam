// SAP Plant Maintenance Entity Types
// Structured to mirror SAP OData entities for seamless future API integration

export type OrderStatus = 'CRTD' | 'REL' | 'PCNF' | 'CNF' | 'TECO' | 'CLSD';
export type NotificationStatus = 'OSNO' | 'ORNO' | 'NOPR' | 'NOCO' | 'NOPO';
export type Priority = '1' | '2' | '3' | '4';
export type EquipmentStatus = 'ACTIVE' | 'INACTIVE' | 'DECOMMISSIONED';

export const STATUS_LABELS: Record<OrderStatus, string> = {
  CRTD: 'Created', REL: 'Released', PCNF: 'Partially Confirmed',
  CNF: 'Confirmed', TECO: 'Technically Completed', CLSD: 'Closed',
};
export const NOTIF_STATUS_LABELS: Record<NotificationStatus, string> = {
  OSNO: 'Outstanding', ORNO: 'Order Assigned', NOPR: 'In Process', NOCO: 'Completed',
  NOPO: 'Postponed',
};
export const PRIORITY_LABELS: Record<Priority, string> = {
  '1': 'Very High', '2': 'High', '3': 'Medium', '4': 'Low',
};
export const PRIORITY_COLORS: Record<Priority, string> = {
  '1': 'hsl(0, 72%, 51%)', '2': 'hsl(38, 92%, 50%)',
  '3': 'hsl(215, 80%, 48%)', '4': 'hsl(142, 71%, 45%)',
};

export interface WorkOrder {
  OrderNumber: string;
  NotificationNumber: string;
  OrderType: string;
  Description: string;
  Priority: Priority;
  Status: OrderStatus;
  PlanningPlant: string;
  PlannerGroup: string;
  WorkCenter: string;
  FunctionalLocation: string;
  Equipment: string;
  StartDate: string;
  EndDate: string;
  CreatedDate: string;
  Operations: Operation[];
  Components: Component[];
}

export interface Operation {
  OperationNumber: string;
  OperationText: string;
  ActivityType: string;
  WorkHours: number;
  NumberOfPersons: number;
  Unit: string;
}

export interface Component {
  ItemNumber: string;
  ComponentNumber: string;
  Description: string;
  Quantity: number;
  Unit: string;
  ProductType: string;
  StorageLocation: string;
}

export interface Notification {
  NotificationNumber: string;
  NotificationType: string;
  Description: string;
  Priority: Priority;
  Status: NotificationStatus;
  FunctionalLocation: string;
  Equipment: string;
  Plant: string;
  WorkCenter: string;
  PlannerGroup: string;
  ReportedBy: string;
  ReportedDate: string;
  RequiredStartDate: string;
  RequiredEndDate: string;
  BreakdownIndicator: boolean;
  Notes: string;
  Items: NotificationItem[];
}

export interface NotificationItem {
  ItemNumber: string;
  ItemText: string;
  DamageCode: string;
  CauseCode: string;
  PartNumber: string;
  // SAP IW22 item/coding fields used by Change Notification
  OTGRP?: string;
  OTEIL?: string;
  FEGRP?: string;
  FECOD?: string;
}

export interface Equipment {
  EquipmentNumber: string;
  Description: string;
  Category: string;
  ObjectType: string;
  MaintenancePlant: string;
  PlanningPlant: string;
  StorageLocation: string;
  WorkCenter: string;
  FunctionalLocation: string;
  Status: EquipmentStatus;
  Manufacturer: string;
  ManufacturingDate: string;
  WarrantyEndDate: string;
  CostCenter: string;
}

export interface FunctionalLocation {
  LocationId: string;
  Description: string;
  ObjectType: string;
  Category: string;
  StartFrom: string;
  CostCenter: string;
  MaintenancePlant: string;
  PlanningPlant: string;
  StorageLocation?: string;
  PlantSection?: string;
  LocationAddressId?: string;
  CompanyCode?: string;
  StructureIndicator?: string;
  ParentLocation: string;
  AcquisitionValue?: string;
  Currency?: string;
  ConstructionYear?: string;
  ConstructionMonth?: string;
  ABCIndicator?: string;
  SortField?: string;
  PlannerGroup?: string;
  CatalogProfile?: string;
  CreatedBy?: string;
  CreatedOn?: string;
  PositionInSuperior?: string;
  InstallationAllowed?: string;
  EquipmentInstalled?: string;
  Notes: string;
  Latitude: string;
  Longitude: string;
  Altitude: string;
  SapFields?: Record<string, unknown>;
  EquipmentRows?: Record<string, unknown>[];
}

export interface MeasuringPoint {
  MeasuringPointId: string;
  Description: string;
  FunctionalLocation: string;
  Equipment: string;
  Characteristic: string;
  TargetValue: number;
  Unit: string;
  MeasuringCategory: string;
  MeasuringPosition: string;
  DecimalPlaces: number;
  PointType: 'Temperature' | 'Pressure' | 'Flow Rate' | 'Vibration' | 'Level' | 'Speed';
}

export interface MeasuringDocument {
  DocumentId: string;
  MeasuringPoint: string;
  Equipment: string;
  Characteristic: string;
  CountReading: number;
  Unit: string;
  MeasurementDate: string;
  TotalCount: number;
  Description: string;
}

export interface WorkCentre {
  WorkCenterId: string;
  Description: string;
  StartDate: string;
  Plant: string;
  Category: string;
  PersonalResponsibility: string;
  ControlKey: string;
  StandardKey: string;
  Capacity: string;
  CostCenter: string;
}

export interface CharacteristicDef {
  CharacteristicId: string;
  Group: string;
  ValidFrom: string;
  ValidTo: string;
  Status: string;
  DataType: string;
  Length: number;
  DecimalPlaces: number;
  Description: string;
}

export interface BOMItem {
  ItemNumber: string;
  ItemCategory: string;
  Material: string;
  Description: string;
  UOM: string;
  Quantity: number;
}

export interface BillOfMaterials {
  BOMId: string;
  Equipment: string;
  Plant: string;
  Usage: string;
  Category: string;
  Description: string;
  Items: BOMItem[];
}

export interface ClassDef {
  ClassNumber: string;
  ClassType: string;
  ValidFrom: string;
  ValidTo: string;
  Status: string;
  ClassGroup: string;
  Description: string;
}

export interface MaintenancePlan {
  PlanNumber: string;
  Category: string;
  Strategy: string;
  FunctionalLocation: string;
  PlanningPlant: string;
  OrderType: string;
  Priority: Priority;
  SchedulingIndicator: string;
  SchedulingPeriod: string;
  CallHorizon: string;
  Description: string;
}

export interface TaskList {
  TaskListId: string;
  PLNTY: string;
  PLNAL: string;
  VERWE: string;
  WERKS: string;
  STATU: string;
  KTEXT: string;
  STRAT: string;
  SLWBEZ: string;
  ARBPL: string;
  PlanningPlant: string;
  WorkCenter: string;
  Usage: string;
  Status: string;
  MaintenanceStrategy: string;
  InspectionPoint: string;
  Description: string;
  CreatedDate: string;
  Operations: Operation[];
  Components: Component[];
}

export interface CatalogEntry {
  CatalogCode: string;
  CatalogGroup: string;
  Description: string;
  Status: string;
}

export interface Permit {
  PermitNumber: string;
  PermitText: string;
  PermitCategory: string;
  OrderRelease: boolean;
  OrderCompletion: boolean;
}

export interface GoodsReceipt {
  DocumentNumber: string;
  PONumber: string;
  DocumentDate: string;
  PostingDate: string;
  VendorNumber: string;
  VendorName: string;
  Description: string;
  Materials: GoodsReceiptMaterial[];
}

export interface GoodsReceiptMaterial {
  ItemNumber: string;
  MaterialNumber: string;
  MovementType: string;
  Description: string;
  StorageLocation: string;
  Quantity: number;
  Unit: string;
}

export type PRStatus = 'N' | 'A' | 'B' | 'R' | 'C';
export const PR_STATUS_LABELS: Record<PRStatus, string> = { N: 'New', A: 'Approved', B: 'PO Created', R: 'Rejected', C: 'Closed' };

export interface PurchaseRequisition {
  PRNumber: string;
  DocumentType: string;
  Status: PRStatus;
  CreatedBy: string;
  CreatedDate: string;
  Plant: string;
  PurchasingGroup: string;
  TotalValue: number;
  Currency: string;
  Priority: Priority;
  Description: string;
  Items: PRItem[];
}

export interface PRItem {
  ItemNumber: string;
  MaterialNumber: string;
  Description: string;
  PRGroup: string;
  Currency: string;
  Quantity: number;
  Unit: string;
  BatchNumber: string;
  Plant: string;
  StorageLocation: string;
  PurchasingGroup: string;
  DeliveryDate: string;
  ValuationPrice: number;
  TotalPrice: number;
  ReleaseIndicator: string;
}

export interface StockItem {
  Plant: string;
  MaterialNumber: string;
  Description: string;
  MaterialType: string;
  MaterialGroup: string;
  StorageLocation: string;
  Batch: string;
  SpecialStock: string;
  UnrestrictedStock: number;
  QualityInspection: number;
  BlockedStock: number;
  InTransitStock: number;
  ReturnsStock: number;
  TotalStock: number;
  Unit: string;
  ValuationPrice: number;
  TotalValue: number;
  Currency: string;
}

export interface PhysicalInventory {
  DocumentNumber: string;
  Plant: string;
  StorageLocation: string;
  SpecialStock: string;
  DocumentDate: string;
  GoodsIssueDate: string;
  MaterialNumber: string;
  RequirementType: string;
}

// Dashboard summary types
export interface DashboardSummary {
  workOrders: { status: string; count: number; color: string }[];
  notifications: { status: string; count: number; color: string }[];
  workOrdersByPriority: { priority: string; count: number; color: string }[];
  notificationsByPriority: { priority: string; count: number; color: string }[];
  recentWorkOrders: WorkOrder[];
  recentNotifications: Notification[];
}
