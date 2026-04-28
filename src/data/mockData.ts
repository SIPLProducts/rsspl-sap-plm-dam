import type {
  WorkOrder, Notification, Equipment, FunctionalLocation,
  MeasuringPoint, MeasuringDocument, WorkCentre, CharacteristicDef,
  BillOfMaterials, ClassDef, MaintenancePlan, TaskList, CatalogEntry,
  Permit, GoodsReceipt, PurchaseRequisition, StockItem, PhysicalInventory,
  DashboardSummary,
} from '@/types/sap';

export const mockWorkOrders: WorkOrder[] = [
  {
    OrderNumber: '4000001', NotificationNumber: '100001', OrderType: 'PM01',
    Description: 'Pump motor bearing replacement - Line A', Priority: '1', Status: 'REL',
    PlanningPlant: '1000', PlannerGroup: 'PG1', WorkCenter: 'MECH01',
    FunctionalLocation: 'FL-PROD-L1-001', Equipment: 'EQ-PMP-001',
    StartDate: '2026-03-10', EndDate: '2026-03-12', CreatedDate: '2026-03-01',
    Operations: [
      { OperationNumber: '0010', OperationText: 'Isolate and lock out pump', ActivityType: 'PM01', WorkHours: 2, NumberOfPersons: 2, Unit: 'HR' },
      { OperationNumber: '0020', OperationText: 'Remove old bearing assembly', ActivityType: 'PM02', WorkHours: 4, NumberOfPersons: 2, Unit: 'HR' },
      { OperationNumber: '0030', OperationText: 'Install new bearing and test', ActivityType: 'PM03', WorkHours: 3, NumberOfPersons: 2, Unit: 'HR' },
    ],
    Components: [
      { ItemNumber: '0010', ComponentNumber: 'MAT-BRG-6205', Description: 'Deep groove ball bearing 6205', Quantity: 2, Unit: 'EA', ProductType: 'ERSA', StorageLocation: 'SL01' },
      { ItemNumber: '0020', ComponentNumber: 'MAT-SEAL-001', Description: 'Shaft seal 35x52x7', Quantity: 2, Unit: 'EA', ProductType: 'ERSA', StorageLocation: 'SL01' },
    ],
  },
  {
    OrderNumber: '4000002', NotificationNumber: '100002', OrderType: 'PM02',
    Description: 'HVAC filter replacement - Building C', Priority: '3', Status: 'CRTD',
    PlanningPlant: '1000', PlannerGroup: 'PG2', WorkCenter: 'HVAC01',
    FunctionalLocation: 'FL-UTIL-HVAC-003', Equipment: 'EQ-AHU-003',
    StartDate: '2026-03-15', EndDate: '2026-03-15', CreatedDate: '2026-03-05',
    Operations: [
      { OperationNumber: '0010', OperationText: 'Replace HEPA filters', ActivityType: 'PM01', WorkHours: 3, NumberOfPersons: 1, Unit: 'HR' },
    ],
    Components: [
      { ItemNumber: '0010', ComponentNumber: 'MAT-FLT-HEPA', Description: 'HEPA Filter 24x24x12', Quantity: 8, Unit: 'EA', ProductType: 'ERSA', StorageLocation: 'SL02' },
    ],
  },
  {
    OrderNumber: '4000003', NotificationNumber: '100003', OrderType: 'PM01',
    Description: 'Conveyor belt tensioning - Packaging Line', Priority: '2', Status: 'CNF',
    PlanningPlant: '1000', PlannerGroup: 'PG1', WorkCenter: 'MECH01',
    FunctionalLocation: 'FL-PROD-PKG-002', Equipment: 'EQ-CNV-002',
    StartDate: '2026-03-02', EndDate: '2026-03-03', CreatedDate: '2026-02-28',
    Operations: [
      { OperationNumber: '0010', OperationText: 'Inspect belt tension', ActivityType: 'PM01', WorkHours: 1, NumberOfPersons: 1, Unit: 'HR' },
      { OperationNumber: '0020', OperationText: 'Adjust tension rollers', ActivityType: 'PM02', WorkHours: 2, NumberOfPersons: 1, Unit: 'HR' },
    ],
    Components: [],
  },
  {
    OrderNumber: '4000004', NotificationNumber: '100004', OrderType: 'PM03',
    Description: 'Transformer oil testing - Substation 2', Priority: '2', Status: 'TECO',
    PlanningPlant: '2000', PlannerGroup: 'PG3', WorkCenter: 'ELEC01',
    FunctionalLocation: 'FL-UTIL-ELEC-SUB2', Equipment: 'EQ-TRF-002',
    StartDate: '2026-02-20', EndDate: '2026-02-21', CreatedDate: '2026-02-15',
    Operations: [
      { OperationNumber: '0010', OperationText: 'Sample oil and send to lab', ActivityType: 'PM01', WorkHours: 1, NumberOfPersons: 1, Unit: 'HR' },
    ],
    Components: [
      { ItemNumber: '0010', ComponentNumber: 'MAT-OIL-SAMPLE', Description: 'Oil sample kit', Quantity: 1, Unit: 'EA', ProductType: 'ERSA', StorageLocation: 'SL03' },
    ],
  },
  {
    OrderNumber: '4000005', NotificationNumber: '100005', OrderType: 'PM01',
    Description: 'Compressor valve overhaul - Air System', Priority: '1', Status: 'REL',
    PlanningPlant: '1000', PlannerGroup: 'PG1', WorkCenter: 'MECH01',
    FunctionalLocation: 'FL-UTIL-AIR-001', Equipment: 'EQ-CMP-001',
    StartDate: '2026-03-08', EndDate: '2026-03-10', CreatedDate: '2026-03-04',
    Operations: [
      { OperationNumber: '0010', OperationText: 'Depressurize system', ActivityType: 'PM01', WorkHours: 1, NumberOfPersons: 2, Unit: 'HR' },
      { OperationNumber: '0020', OperationText: 'Replace intake and discharge valves', ActivityType: 'PM02', WorkHours: 6, NumberOfPersons: 2, Unit: 'HR' },
      { OperationNumber: '0030', OperationText: 'Pressure test and commission', ActivityType: 'PM03', WorkHours: 2, NumberOfPersons: 2, Unit: 'HR' },
    ],
    Components: [
      { ItemNumber: '0010', ComponentNumber: 'MAT-VLV-INT-01', Description: 'Intake valve assembly', Quantity: 1, Unit: 'EA', ProductType: 'ERSA', StorageLocation: 'SL01' },
      { ItemNumber: '0020', ComponentNumber: 'MAT-VLV-DSC-01', Description: 'Discharge valve assembly', Quantity: 1, Unit: 'EA', ProductType: 'ERSA', StorageLocation: 'SL01' },
      { ItemNumber: '0030', ComponentNumber: 'MAT-GSKT-SET', Description: 'Gasket set compressor', Quantity: 1, Unit: 'SET', ProductType: 'ERSA', StorageLocation: 'SL01' },
    ],
  },
];

export const mockNotifications: Notification[] = [
  {
    NotificationNumber: '100001', NotificationType: 'M1', Description: 'Abnormal vibration detected on pump motor',
    Priority: '1', Status: 'ORNO', FunctionalLocation: 'FL-PROD-L1-001', Equipment: 'EQ-PMP-001',
    Plant: '1000', WorkCenter: 'MECH01', PlannerGroup: 'PG1', ReportedBy: 'John Smith',
    ReportedDate: '2026-03-01', RequiredStartDate: '2026-03-10', RequiredEndDate: '2026-03-12',
    BreakdownIndicator: false, Notes: 'Vibration levels exceeding threshold during morning shift.',
    Items: [{ ItemNumber: '0001', ItemText: 'Bearing wear', DamageCode: 'D001', CauseCode: 'C001', PartNumber: 'MAT-BRG-6205' }],
  },
  {
    NotificationNumber: '100002', NotificationType: 'M2', Description: 'HVAC airflow reduced in Building C offices',
    Priority: '3', Status: 'OSNO', FunctionalLocation: 'FL-UTIL-HVAC-003', Equipment: 'EQ-AHU-003',
    Plant: '1000', WorkCenter: 'HVAC01', PlannerGroup: 'PG2', ReportedBy: 'Sarah Johnson',
    ReportedDate: '2026-03-05', RequiredStartDate: '2026-03-15', RequiredEndDate: '2026-03-15',
    BreakdownIndicator: false, Notes: 'Multiple complaints about poor air quality.',
    Items: [{ ItemNumber: '0001', ItemText: 'Clogged filter', DamageCode: 'D005', CauseCode: 'C003', PartNumber: 'MAT-FLT-HEPA' }],
  },
  {
    NotificationNumber: '100003', NotificationType: 'M1', Description: 'Conveyor belt slipping during operation',
    Priority: '2', Status: 'NOCO', FunctionalLocation: 'FL-PROD-PKG-002', Equipment: 'EQ-CNV-002',
    Plant: '1000', WorkCenter: 'MECH01', PlannerGroup: 'PG1', ReportedBy: 'Mike Davis',
    ReportedDate: '2026-02-28', RequiredStartDate: '2026-03-02', RequiredEndDate: '2026-03-03',
    BreakdownIndicator: false, Notes: 'Belt tension loss causing intermittent stops.',
    Items: [{ ItemNumber: '0001', ItemText: 'Belt tension loss', DamageCode: 'D002', CauseCode: 'C002', PartNumber: '' }],
  },
  {
    NotificationNumber: '100004', NotificationType: 'M2', Description: 'Oil leak observed at transformer base',
    Priority: '2', Status: 'NOPR', FunctionalLocation: 'FL-UTIL-ELEC-SUB2', Equipment: 'EQ-TRF-002',
    Plant: '2000', WorkCenter: 'ELEC01', PlannerGroup: 'PG3', ReportedBy: 'Tom Wilson',
    ReportedDate: '2026-02-15', RequiredStartDate: '2026-02-20', RequiredEndDate: '2026-02-21',
    BreakdownIndicator: false, Notes: 'Small oil stain at base, requires investigation.',
    Items: [{ ItemNumber: '0001', ItemText: 'Seal deterioration', DamageCode: 'D003', CauseCode: 'C004', PartNumber: '' }],
  },
  {
    NotificationNumber: '100005', NotificationType: 'M1', Description: 'Compressor discharge pressure dropping',
    Priority: '1', Status: 'ORNO', FunctionalLocation: 'FL-UTIL-AIR-001', Equipment: 'EQ-CMP-001',
    Plant: '1000', WorkCenter: 'MECH01', PlannerGroup: 'PG1', ReportedBy: 'Lisa Chen',
    ReportedDate: '2026-03-04', RequiredStartDate: '2026-03-08', RequiredEndDate: '2026-03-10',
    BreakdownIndicator: true, Notes: 'Pressure unable to maintain setpoint. Valves suspected.',
    Items: [{ ItemNumber: '0001', ItemText: 'Valve wear', DamageCode: 'D004', CauseCode: 'C001', PartNumber: 'MAT-VLV-INT-01' }],
  },
];

export const mockEquipment: Equipment[] = [
  { EquipmentNumber: 'EQ-PMP-001', Description: 'Centrifugal Pump Motor 75kW', Category: 'M', ObjectType: 'PUMP', MaintenancePlant: '1000', PlanningPlant: '1000', StorageLocation: 'SL01', WorkCenter: 'MECH01', FunctionalLocation: 'FL-PROD-L1-001', Status: 'ACTIVE', Manufacturer: 'Grundfos', ManufacturingDate: '2020-06-15', WarrantyEndDate: '2025-06-15', CostCenter: 'CC-PROD-01' },
  { EquipmentNumber: 'EQ-AHU-003', Description: 'Air Handling Unit Building C', Category: 'M', ObjectType: 'HVAC', MaintenancePlant: '1000', PlanningPlant: '1000', StorageLocation: 'SL02', WorkCenter: 'HVAC01', FunctionalLocation: 'FL-UTIL-HVAC-003', Status: 'ACTIVE', Manufacturer: 'Carrier', ManufacturingDate: '2019-03-20', WarrantyEndDate: '2024-03-20', CostCenter: 'CC-UTIL-01' },
  { EquipmentNumber: 'EQ-CNV-002', Description: 'Packaging Conveyor Belt System', Category: 'M', ObjectType: 'CONV', MaintenancePlant: '1000', PlanningPlant: '1000', StorageLocation: 'SL01', WorkCenter: 'MECH01', FunctionalLocation: 'FL-PROD-PKG-002', Status: 'ACTIVE', Manufacturer: 'Siemens', ManufacturingDate: '2021-01-10', WarrantyEndDate: '2026-01-10', CostCenter: 'CC-PROD-02' },
  { EquipmentNumber: 'EQ-TRF-002', Description: 'Power Transformer 1500kVA', Category: 'E', ObjectType: 'TRFM', MaintenancePlant: '2000', PlanningPlant: '2000', StorageLocation: 'SL03', WorkCenter: 'ELEC01', FunctionalLocation: 'FL-UTIL-ELEC-SUB2', Status: 'ACTIVE', Manufacturer: 'ABB', ManufacturingDate: '2018-09-05', WarrantyEndDate: '2028-09-05', CostCenter: 'CC-UTIL-02' },
  { EquipmentNumber: 'EQ-CMP-001', Description: 'Rotary Screw Air Compressor', Category: 'M', ObjectType: 'COMP', MaintenancePlant: '1000', PlanningPlant: '1000', StorageLocation: 'SL01', WorkCenter: 'MECH01', FunctionalLocation: 'FL-UTIL-AIR-001', Status: 'ACTIVE', Manufacturer: 'Atlas Copco', ManufacturingDate: '2022-04-12', WarrantyEndDate: '2027-04-12', CostCenter: 'CC-UTIL-03' },
  { EquipmentNumber: 'EQ-BLR-001', Description: 'Steam Boiler 10T/hr', Category: 'M', ObjectType: 'BOIL', MaintenancePlant: '1000', PlanningPlant: '1000', StorageLocation: 'SL01', WorkCenter: 'MECH01', FunctionalLocation: 'FL-UTIL-STM-001', Status: 'ACTIVE', Manufacturer: 'Babcock', ManufacturingDate: '2017-11-20', WarrantyEndDate: '2022-11-20', CostCenter: 'CC-UTIL-04' },
];

export const mockFunctionalLocations: FunctionalLocation[] = [
  { LocationId: 'FL-PROD-L1-001', Description: 'Production Line 1 - Main', ObjectType: 'PROD', Category: 'A', StartFrom: '2015-01-01', CostCenter: 'CC-PROD-01', MaintenancePlant: '1000', PlanningPlant: '1000', ParentLocation: 'FL-PROD', Notes: 'Primary production line', Latitude: '25.276987', Longitude: '55.296249', Altitude: '5.00' },
  { LocationId: 'FL-PROD-PKG-002', Description: 'Packaging Area - Line 2', ObjectType: 'PROD', Category: 'A', StartFrom: '2016-06-01', CostCenter: 'CC-PROD-02', MaintenancePlant: '1000', PlanningPlant: '1000', ParentLocation: 'FL-PROD', Notes: 'Secondary packaging', Latitude: '25.277150', Longitude: '55.296500', Altitude: '5.00' },
  { LocationId: 'FL-UTIL-HVAC-003', Description: 'HVAC System - Building C', ObjectType: 'UTIL', Category: 'B', StartFrom: '2015-01-01', CostCenter: 'CC-UTIL-01', MaintenancePlant: '1000', PlanningPlant: '1000', ParentLocation: 'FL-UTIL', Notes: 'Climate control', Latitude: '25.278200', Longitude: '55.297100', Altitude: '12.50' },
  { LocationId: 'FL-UTIL-ELEC-SUB2', Description: 'Electrical Substation 2', ObjectType: 'UTIL', Category: 'B', StartFrom: '2014-01-01', CostCenter: 'CC-UTIL-02', MaintenancePlant: '2000', PlanningPlant: '2000', ParentLocation: 'FL-UTIL', Notes: 'Main power distribution', Latitude: '25.250300', Longitude: '55.310400', Altitude: '3.20' },
  { LocationId: 'FL-UTIL-AIR-001', Description: 'Compressed Air System', ObjectType: 'UTIL', Category: 'B', StartFrom: '2018-01-01', CostCenter: 'CC-UTIL-03', MaintenancePlant: '1000', PlanningPlant: '1000', ParentLocation: 'FL-UTIL', Notes: 'Plant-wide air supply', Latitude: '25.277800', Longitude: '55.296800', Altitude: '4.00' },
];

export const mockMeasuringPoints: MeasuringPoint[] = [
  { MeasuringPointId: 'MP-001', Description: 'Pump Motor Bearing Temperature', FunctionalLocation: 'FL-PROD-L1-001', Equipment: 'EQ-PMP-001', Characteristic: 'TEMP', TargetValue: 65, Unit: '°C', MeasuringCategory: 'Temperature', MeasuringPosition: 'Drive End Bearing', DecimalPlaces: 1, PointType: 'Temperature' },
  { MeasuringPointId: 'MP-002', Description: 'Compressor Discharge Pressure', FunctionalLocation: 'FL-UTIL-AIR-001', Equipment: 'EQ-CMP-001', Characteristic: 'PRES', TargetValue: 8.5, Unit: 'bar', MeasuringCategory: 'Pressure', MeasuringPosition: 'Discharge Header', DecimalPlaces: 2, PointType: 'Pressure' },
  { MeasuringPointId: 'MP-003', Description: 'Cooling Water Flow Rate', FunctionalLocation: 'FL-PROD-L1-001', Equipment: 'EQ-PMP-001', Characteristic: 'FLOW', TargetValue: 120, Unit: 'm³/h', MeasuringCategory: 'Flow', MeasuringPosition: 'Main Header', DecimalPlaces: 1, PointType: 'Flow Rate' },
  { MeasuringPointId: 'MP-004', Description: 'Conveyor Motor Vibration', FunctionalLocation: 'FL-PROD-PKG-002', Equipment: 'EQ-CNV-002', Characteristic: 'VIBR', TargetValue: 2.5, Unit: 'mm/s', MeasuringCategory: 'Vibration', MeasuringPosition: 'Motor NDE', DecimalPlaces: 2, PointType: 'Vibration' },
  { MeasuringPointId: 'MP-005', Description: 'Boiler Steam Pressure', FunctionalLocation: 'FL-UTIL-STM-001', Equipment: 'EQ-BLR-001', Characteristic: 'PRES', TargetValue: 10, Unit: 'bar', MeasuringCategory: 'Pressure', MeasuringPosition: 'Steam Drum', DecimalPlaces: 1, PointType: 'Pressure' },
  { MeasuringPointId: 'MP-006', Description: 'AHU Supply Air Temperature', FunctionalLocation: 'FL-UTIL-HVAC-003', Equipment: 'EQ-AHU-003', Characteristic: 'TEMP', TargetValue: 22, Unit: '°C', MeasuringCategory: 'Temperature', MeasuringPosition: 'Supply Duct', DecimalPlaces: 1, PointType: 'Temperature' },
];

export const mockMeasuringDocuments: MeasuringDocument[] = [
  { DocumentId: 'MD-001', MeasuringPoint: 'MP-001', Equipment: 'EQ-PMP-001', Characteristic: 'TEMP', CountReading: 62.5, Unit: '°C', MeasurementDate: '2026-03-07', TotalCount: 156, Description: 'Routine temperature check' },
  { DocumentId: 'MD-002', MeasuringPoint: 'MP-002', Equipment: 'EQ-CMP-001', Characteristic: 'PRES', CountReading: 8.2, Unit: 'bar', MeasurementDate: '2026-03-07', TotalCount: 312, Description: 'Daily pressure reading' },
  { DocumentId: 'MD-003', MeasuringPoint: 'MP-004', Equipment: 'EQ-CNV-002', Characteristic: 'VIBR', CountReading: 3.1, Unit: 'mm/s', MeasurementDate: '2026-03-06', TotalCount: 89, Description: 'Vibration above normal' },
  { DocumentId: 'MD-004', MeasuringPoint: 'MP-003', Equipment: 'EQ-PMP-001', Characteristic: 'FLOW', CountReading: 120.4, Unit: 'm³/h', MeasurementDate: '2026-03-06', TotalCount: 200, Description: 'Flow rate measurement' },
  { DocumentId: 'MD-005', MeasuringPoint: 'MP-005', Equipment: 'EQ-GEN-001', Characteristic: 'TEMP', CountReading: 78.3, Unit: '°C', MeasurementDate: '2026-03-05', TotalCount: 95, Description: 'Generator temperature reading' },
  { DocumentId: 'MD-006', MeasuringPoint: 'MP-001', Equipment: 'EQ-PMP-001', Characteristic: 'TEMP', CountReading: 63.1, Unit: '°C', MeasurementDate: '2026-03-05', TotalCount: 157, Description: 'Follow-up temperature check' },
  { DocumentId: 'MD-007', MeasuringPoint: 'MP-006', Equipment: 'EQ-CMP-001', Characteristic: 'VIBR', CountReading: 2.8, Unit: 'mm/s', MeasurementDate: '2026-03-04', TotalCount: 45, Description: 'Compressor vibration normal' },
  { DocumentId: 'MD-008', MeasuringPoint: 'MP-002', Equipment: 'EQ-CMP-001', Characteristic: 'PRES', CountReading: 8.5, Unit: 'bar', MeasurementDate: '2026-03-04', TotalCount: 313, Description: 'Pressure within limits' },
];

export const mockWorkCentres: WorkCentre[] = [
  { WorkCenterId: 'MECH01', Description: 'Mechanical Maintenance Workshop', StartDate: '2015-01-01', Plant: '1000', Category: 'A', PersonalResponsibility: 'J. Smith', ControlKey: 'PM01', StandardKey: 'STD1', Capacity: '8 Technicians', CostCenter: 'CC-MAINT-01' },
  { WorkCenterId: 'ELEC01', Description: 'Electrical Maintenance Workshop', StartDate: '2015-01-01', Plant: '1000', Category: 'A', PersonalResponsibility: 'T. Wilson', ControlKey: 'PM01', StandardKey: 'STD1', Capacity: '6 Technicians', CostCenter: 'CC-MAINT-02' },
  { WorkCenterId: 'HVAC01', Description: 'HVAC Maintenance Team', StartDate: '2016-06-01', Plant: '1000', Category: 'B', PersonalResponsibility: 'S. Johnson', ControlKey: 'PM02', StandardKey: 'STD2', Capacity: '4 Technicians', CostCenter: 'CC-MAINT-03' },
  { WorkCenterId: 'INST01', Description: 'Instrumentation & Controls', StartDate: '2017-03-15', Plant: '2000', Category: 'A', PersonalResponsibility: 'R. Kumar', ControlKey: 'PM01', StandardKey: 'STD1', Capacity: '5 Technicians', CostCenter: 'CC-MAINT-04' },
  { WorkCenterId: 'WELD01', Description: 'Welding & Fabrication Shop', StartDate: '2015-01-01', Plant: '1000', Category: 'B', PersonalResponsibility: 'M. Davis', ControlKey: 'PM03', StandardKey: 'STD2', Capacity: '3 Technicians', CostCenter: 'CC-MAINT-05' },
  { WorkCenterId: 'PIPE01', Description: 'Piping Maintenance Crew', StartDate: '2018-07-01', Plant: '2000', Category: 'A', PersonalResponsibility: 'A. Chen', ControlKey: 'PM01', StandardKey: 'STD1', Capacity: '6 Technicians', CostCenter: 'CC-MAINT-06' },
  { WorkCenterId: 'ROBO01', Description: 'Robotics & Automation Lab', StartDate: '2020-01-01', Plant: '3000', Category: 'C', PersonalResponsibility: 'L. Torres', ControlKey: 'PM04', StandardKey: 'STD3', Capacity: '4 Engineers', CostCenter: 'CC-MAINT-07' },
  { WorkCenterId: 'SAFE01', Description: 'Safety Systems Team', StartDate: '2016-06-01', Plant: '3000', Category: 'A', PersonalResponsibility: 'P. Anderson', ControlKey: 'PM01', StandardKey: 'STD1', Capacity: '3 Technicians', CostCenter: 'CC-MAINT-08' },
];

export const mockCharacteristics: CharacteristicDef[] = [
  { CharacteristicId: 'TEMP', Group: 'MEASUREMENT', ValidFrom: '2020-01-01', ValidTo: '2099-12-31', Status: 'Active', DataType: 'NUM', Length: 10, DecimalPlaces: 2, Description: 'Temperature measurement' },
  { CharacteristicId: 'PRES', Group: 'MEASUREMENT', ValidFrom: '2020-01-01', ValidTo: '2099-12-31', Status: 'Active', DataType: 'NUM', Length: 10, DecimalPlaces: 2, Description: 'Pressure measurement' },
  { CharacteristicId: 'VIBR', Group: 'MEASUREMENT', ValidFrom: '2020-01-01', ValidTo: '2099-12-31', Status: 'Active', DataType: 'NUM', Length: 10, DecimalPlaces: 3, Description: 'Vibration measurement' },
  { CharacteristicId: 'FLOW', Group: 'MEASUREMENT', ValidFrom: '2020-01-01', ValidTo: '2099-12-31', Status: 'Active', DataType: 'NUM', Length: 10, DecimalPlaces: 1, Description: 'Flow rate measurement' },
];

export const mockBOMs: BillOfMaterials[] = [
  {
    BOMId: 'BOM-001', Equipment: 'EQ-PMP-001', Plant: '1000', Usage: 'Plant Maintenance', Category: 'Equipment BOM', Description: 'Pump Motor Spares BOM',
    Items: [
      { ItemNumber: '0010', ItemCategory: 'L', Material: 'MAT-BRG-6205', Description: 'Deep groove ball bearing', UOM: 'EA', Quantity: 2 },
      { ItemNumber: '0020', ItemCategory: 'L', Material: 'MAT-SEAL-001', Description: 'Shaft seal', UOM: 'EA', Quantity: 2 },
      { ItemNumber: '0030', ItemCategory: 'L', Material: 'MAT-GSKT-PMP', Description: 'Pump gasket set', UOM: 'SET', Quantity: 1 },
    ],
  },
];

export const mockClasses: ClassDef[] = [
  { ClassNumber: 'CL-PUMP', ClassType: '002', ValidFrom: '2020-01-01', ValidTo: '2099-12-31', Status: 'Active', ClassGroup: 'EQUIPMENT', Description: 'Pump Equipment Class' },
  { ClassNumber: 'CL-MOTOR', ClassType: '002', ValidFrom: '2020-01-01', ValidTo: '2099-12-31', Status: 'Active', ClassGroup: 'EQUIPMENT', Description: 'Motor Equipment Class' },
  { ClassNumber: 'CL-VALVE', ClassType: '002', ValidFrom: '2020-01-01', ValidTo: '2099-12-31', Status: 'Active', ClassGroup: 'EQUIPMENT', Description: 'Valve Equipment Class' },
];

export const mockMaintenancePlans: MaintenancePlan[] = [
  { PlanNumber: 'MP-2026-001', Category: 'Preventive', Strategy: 'Time-based', FunctionalLocation: 'FL-PROD-L1-001', PlanningPlant: '1000', OrderType: 'PM01', Priority: '2', SchedulingIndicator: 'Time', SchedulingPeriod: '3 Months', CallHorizon: '80%', Description: 'Quarterly pump maintenance' },
  { PlanNumber: 'MP-2026-002', Category: 'Preventive', Strategy: 'Time-based', FunctionalLocation: 'FL-UTIL-HVAC-003', PlanningPlant: '1000', OrderType: 'PM02', Priority: '3', SchedulingIndicator: 'Time', SchedulingPeriod: '6 Months', CallHorizon: '80%', Description: 'Semi-annual HVAC service' },
];

export const mockTaskLists: TaskList[] = [
  {
    TaskListId: 'TL-001', PLNTY: 'A', PLNAL: '01', VERWE: '4', WERKS: '1710', STATU: '4',
    KTEXT: 'Standard pump inspection', STRAT: 'TIME', SLWBEZ: 'PM_INSPECTION', ARBPL: '10000191',
    PlanningPlant: '1710', WorkCenter: '10000191', Usage: '4', Status: '4',
    MaintenanceStrategy: 'TIME', InspectionPoint: 'PM_INSPECTION', Description: 'Standard pump inspection',
    CreatedDate: '2025-01-15',
    Operations: [
      { OperationNumber: '0010', OperationText: 'Visual inspection', ActivityType: 'PM01', WorkHours: 0.5, NumberOfPersons: 1, Unit: 'HR' },
      { OperationNumber: '0020', OperationText: 'Vibration measurement', ActivityType: 'PM01', WorkHours: 0.5, NumberOfPersons: 1, Unit: 'HR' },
    ],
    Components: [],
  },
];

export const mockCatalog: CatalogEntry[] = [
  { CatalogCode: 'D001', CatalogGroup: 'DAMAGE', Description: 'Bearing wear / damage', Status: 'Active' },
  { CatalogCode: 'D002', CatalogGroup: 'DAMAGE', Description: 'Belt tension loss', Status: 'Active' },
  { CatalogCode: 'D003', CatalogGroup: 'DAMAGE', Description: 'Seal deterioration', Status: 'Active' },
  { CatalogCode: 'D004', CatalogGroup: 'DAMAGE', Description: 'Valve wear / failure', Status: 'Active' },
  { CatalogCode: 'D005', CatalogGroup: 'DAMAGE', Description: 'Filter clogged', Status: 'Active' },
  { CatalogCode: 'C001', CatalogGroup: 'CAUSE', Description: 'Normal wear and tear', Status: 'Active' },
  { CatalogCode: 'C002', CatalogGroup: 'CAUSE', Description: 'Improper alignment', Status: 'Active' },
  { CatalogCode: 'C003', CatalogGroup: 'CAUSE', Description: 'Environmental contamination', Status: 'Active' },
  { CatalogCode: 'C004', CatalogGroup: 'CAUSE', Description: 'Material fatigue', Status: 'Active' },
];

export const mockPermits: Permit[] = [
  { PermitNumber: 'PTW-001', PermitText: 'Hot Work Permit - Welding Bay A', PermitCategory: 'Hot Work', OrderRelease: true, OrderCompletion: false },
  { PermitNumber: 'PTW-002', PermitText: 'Confined Space Entry - Tank 5', PermitCategory: 'Confined Space', OrderRelease: true, OrderCompletion: false },
  { PermitNumber: 'PTW-003', PermitText: 'Electrical Isolation - Panel B3', PermitCategory: 'Electrical', OrderRelease: false, OrderCompletion: false },
];

export const mockGoodsReceipts: GoodsReceipt[] = [
  {
    DocumentNumber: 'GR-50001', PONumber: 'PO-4500001', DocumentDate: '2026-03-07', PostingDate: '2026-03-07',
    VendorNumber: 'V-1001', VendorName: 'Industrial Supplies Ltd', Description: 'Bearing and seal delivery',
    Materials: [
      { ItemNumber: '0010', MaterialNumber: 'MAT-BRG-6205', MovementType: '101', Description: 'Deep groove ball bearing 6205', StorageLocation: 'SL01', Quantity: 10, Unit: 'EA' },
      { ItemNumber: '0020', MaterialNumber: 'MAT-SEAL-001', MovementType: '101', Description: 'Shaft seal 35x52x7', StorageLocation: 'SL01', Quantity: 20, Unit: 'EA' },
    ],
  },
];

export const mockPurchaseRequisitions: PurchaseRequisition[] = [
  {
    PRNumber: 'PR-10001', DocumentType: 'NB', Status: 'A', CreatedBy: 'J. Smith', CreatedDate: '2026-03-01', Plant: '1000', PurchasingGroup: 'PG-MRO', TotalValue: 5400.00, Currency: 'USD', Priority: '2', Description: 'Valve assemblies for pump overhaul',
    Items: [
      { ItemNumber: '0010', MaterialNumber: 'MAT-VLV-INT-01', Description: 'Intake valve assembly', PRGroup: 'MRO', Currency: 'USD', Quantity: 2, Unit: 'EA', BatchNumber: '', Plant: '1000', StorageLocation: 'SL01', PurchasingGroup: 'PG-MRO', DeliveryDate: '2026-03-20', ValuationPrice: 1250.00, TotalPrice: 2500.00, ReleaseIndicator: 'X' },
      { ItemNumber: '0020', MaterialNumber: 'MAT-VLV-DSC-01', Description: 'Discharge valve assembly', PRGroup: 'MRO', Currency: 'USD', Quantity: 2, Unit: 'EA', BatchNumber: '', Plant: '1000', StorageLocation: 'SL01', PurchasingGroup: 'PG-MRO', DeliveryDate: '2026-03-20', ValuationPrice: 1450.00, TotalPrice: 2900.00, ReleaseIndicator: 'X' },
    ],
  },
  {
    PRNumber: 'PR-10002', DocumentType: 'NB', Status: 'N', CreatedBy: 'R. Kumar', CreatedDate: '2026-03-03', Plant: '2000', PurchasingGroup: 'PG-MRO', TotalValue: 8010.00, Currency: 'USD', Priority: '1', Description: 'Emergency pump impeller replacement',
    Items: [
      { ItemNumber: '0010', MaterialNumber: 'MAT-PMP-IMP-02', Description: 'Pump impeller 200mm SS316', PRGroup: 'MRO', Currency: 'USD', Quantity: 3, Unit: 'EA', BatchNumber: '', Plant: '2000', StorageLocation: 'SL01', PurchasingGroup: 'PG-MRO', DeliveryDate: '2026-03-12', ValuationPrice: 2670.00, TotalPrice: 8010.00, ReleaseIndicator: '' },
    ],
  },
  {
    PRNumber: 'PR-10003', DocumentType: 'NB', Status: 'B', CreatedBy: 'T. Wilson', CreatedDate: '2026-02-15', Plant: '1000', PurchasingGroup: 'PG-ELEC', TotalValue: 2340.00, Currency: 'USD', Priority: '3', Description: 'Electrical maintenance spares',
    Items: [
      { ItemNumber: '0010', MaterialNumber: 'MAT-ELEC-CB-63A', Description: 'Circuit breaker 63A 3-pole', PRGroup: 'ELEC', Currency: 'USD', Quantity: 10, Unit: 'EA', BatchNumber: '', Plant: '1000', StorageLocation: 'SL02', PurchasingGroup: 'PG-ELEC', DeliveryDate: '2026-03-10', ValuationPrice: 78.00, TotalPrice: 780.00, ReleaseIndicator: 'X' },
      { ItemNumber: '0020', MaterialNumber: 'MAT-MTR-5HP', Description: 'Electric motor 5HP 3-phase', PRGroup: 'ELEC', Currency: 'USD', Quantity: 1, Unit: 'EA', BatchNumber: '', Plant: '1000', StorageLocation: 'SL01', PurchasingGroup: 'PG-ELEC', DeliveryDate: '2026-03-15', ValuationPrice: 1250.00, TotalPrice: 1250.00, ReleaseIndicator: 'X' },
      { ItemNumber: '0030', MaterialNumber: 'MAT-SEAL-001', Description: 'Shaft seal 35x52x7', PRGroup: 'MRO', Currency: 'USD', Quantity: 20, Unit: 'EA', BatchNumber: '', Plant: '1000', StorageLocation: 'SL01', PurchasingGroup: 'PG-MRO', DeliveryDate: '2026-03-15', ValuationPrice: 15.50, TotalPrice: 310.00, ReleaseIndicator: 'X' },
    ],
  },
  {
    PRNumber: 'PR-10004', DocumentType: 'NB', Status: 'R', CreatedBy: 'M. Davis', CreatedDate: '2026-02-28', Plant: '3000', PurchasingGroup: 'PG-INST', TotalValue: 4750.00, Currency: 'USD', Priority: '2', Description: 'Instrumentation calibration equipment',
    Items: [
      { ItemNumber: '0010', MaterialNumber: 'MAT-INST-PT100', Description: 'PT100 temperature sensor', PRGroup: 'INST', Currency: 'USD', Quantity: 50, Unit: 'EA', BatchNumber: '', Plant: '3000', StorageLocation: 'SL02', PurchasingGroup: 'PG-INST', DeliveryDate: '2026-03-25', ValuationPrice: 95.00, TotalPrice: 4750.00, ReleaseIndicator: '' },
    ],
  },
  {
    PRNumber: 'PR-10005', DocumentType: 'NB', Status: 'N', CreatedBy: 'A. Chen', CreatedDate: '2026-03-06', Plant: '2000', PurchasingGroup: 'PG-MRO', TotalValue: 4615.00, Currency: 'USD', Priority: '3', Description: 'Piping gaskets for turnaround',
    Items: [
      { ItemNumber: '0010', MaterialNumber: 'MAT-GKT-SPIRAL', Description: 'Spiral wound gasket DN150', PRGroup: 'MRO', Currency: 'USD', Quantity: 100, Unit: 'EA', BatchNumber: 'B2025-12', Plant: '2000', StorageLocation: 'SL02', PurchasingGroup: 'PG-MRO', DeliveryDate: '2026-04-01', ValuationPrice: 35.50, TotalPrice: 3550.00, ReleaseIndicator: '' },
      { ItemNumber: '0020', MaterialNumber: 'MAT-WELD-ROD', Description: 'Welding rod E7018 3.2mm 5kg', PRGroup: 'MRO', Currency: 'USD', Quantity: 100, Unit: 'KG', BatchNumber: '', Plant: '2000', StorageLocation: 'SL03', PurchasingGroup: 'PG-MRO', DeliveryDate: '2026-04-01', ValuationPrice: 4.20, TotalPrice: 420.00, ReleaseIndicator: '' },
      { ItemNumber: '0030', MaterialNumber: 'MAT-LUB-GREASE', Description: 'Lithium grease EP2 cartridge', PRGroup: 'CONS', Currency: 'USD', Quantity: 50, Unit: 'EA', BatchNumber: '', Plant: '2000', StorageLocation: 'SL03', PurchasingGroup: 'PG-MRO', DeliveryDate: '2026-04-01', ValuationPrice: 6.50, TotalPrice: 325.00, ReleaseIndicator: '' },
    ],
  },
  {
    PRNumber: 'PR-10006', DocumentType: 'NB', Status: 'C', CreatedBy: 'S. Johnson', CreatedDate: '2026-01-20', Plant: '1000', PurchasingGroup: 'PG-MRO', TotalValue: 3480.00, Currency: 'USD', Priority: '4', Description: 'HVAC filters quarterly replacement',
    Items: [
      { ItemNumber: '0010', MaterialNumber: 'MAT-FLT-HEPA', Description: 'HEPA Filter 24x24x12', PRGroup: 'MRO', Currency: 'USD', Quantity: 24, Unit: 'EA', BatchNumber: '', Plant: '1000', StorageLocation: 'SL02', PurchasingGroup: 'PG-MRO', DeliveryDate: '2026-02-15', ValuationPrice: 145.00, TotalPrice: 3480.00, ReleaseIndicator: 'X' },
    ],
  },
];

export const mockStock: StockItem[] = [
  { Plant: '1000', MaterialNumber: 'MAT-BRG-6205', Description: 'Deep groove ball bearing 6205', MaterialType: 'ERSA', MaterialGroup: 'BEARINGS', StorageLocation: 'SL01', Batch: '', SpecialStock: '', UnrestrictedStock: 45, QualityInspection: 0, BlockedStock: 0, InTransitStock: 0, ReturnsStock: 0, TotalStock: 45, Unit: 'EA', ValuationPrice: 12.50, TotalValue: 562.50, Currency: 'USD' },
  { Plant: '1000', MaterialNumber: 'MAT-SEAL-001', Description: 'Shaft seal 35x52x7', MaterialType: 'ERSA', MaterialGroup: 'SEALS', StorageLocation: 'SL01', Batch: 'B2026-01', SpecialStock: '', UnrestrictedStock: 82, QualityInspection: 5, BlockedStock: 0, InTransitStock: 10, ReturnsStock: 0, TotalStock: 97, Unit: 'EA', ValuationPrice: 8.75, TotalValue: 849.25, Currency: 'USD' },
  { Plant: '1000', MaterialNumber: 'MAT-FLT-HEPA', Description: 'HEPA Filter 24x24x12', MaterialType: 'ERSA', MaterialGroup: 'FILTERS', StorageLocation: 'SL02', Batch: '', SpecialStock: '', UnrestrictedStock: 24, QualityInspection: 0, BlockedStock: 0, InTransitStock: 0, ReturnsStock: 0, TotalStock: 24, Unit: 'EA', ValuationPrice: 145.00, TotalValue: 3480.00, Currency: 'USD' },
  { Plant: '1000', MaterialNumber: 'MAT-VLV-INT-01', Description: 'Intake valve assembly', MaterialType: 'ERSA', MaterialGroup: 'VALVES', StorageLocation: 'SL01', Batch: '', SpecialStock: '', UnrestrictedStock: 3, QualityInspection: 0, BlockedStock: 2, InTransitStock: 5, ReturnsStock: 0, TotalStock: 10, Unit: 'EA', ValuationPrice: 320.00, TotalValue: 3200.00, Currency: 'USD' },
  { Plant: '1000', MaterialNumber: 'MAT-OIL-SAMPLE', Description: 'Oil sample kit', MaterialType: 'NLAG', MaterialGroup: 'CONSUMABLES', StorageLocation: 'SL03', Batch: 'B2026-03', SpecialStock: '', UnrestrictedStock: 15, QualityInspection: 0, BlockedStock: 0, InTransitStock: 0, ReturnsStock: 0, TotalStock: 15, Unit: 'EA', ValuationPrice: 22.00, TotalValue: 330.00, Currency: 'USD' },
  { Plant: '2000', MaterialNumber: 'MAT-PMP-IMP-02', Description: 'Pump impeller 200mm SS316', MaterialType: 'ERSA', MaterialGroup: 'PUMP PARTS', StorageLocation: 'SL01', Batch: '', SpecialStock: '', UnrestrictedStock: 6, QualityInspection: 2, BlockedStock: 0, InTransitStock: 0, ReturnsStock: 1, TotalStock: 9, Unit: 'EA', ValuationPrice: 890.00, TotalValue: 8010.00, Currency: 'USD' },
  { Plant: '2000', MaterialNumber: 'MAT-GKT-SPIRAL', Description: 'Spiral wound gasket DN150', MaterialType: 'ERSA', MaterialGroup: 'GASKETS', StorageLocation: 'SL02', Batch: 'B2025-12', SpecialStock: '', UnrestrictedStock: 120, QualityInspection: 0, BlockedStock: 10, InTransitStock: 0, ReturnsStock: 0, TotalStock: 130, Unit: 'EA', ValuationPrice: 35.50, TotalValue: 4615.00, Currency: 'USD' },
  { Plant: '1000', MaterialNumber: 'MAT-MTR-5HP', Description: 'Electric motor 5HP 3-phase', MaterialType: 'ERSA', MaterialGroup: 'MOTORS', StorageLocation: 'SL01', Batch: '', SpecialStock: '', UnrestrictedStock: 2, QualityInspection: 0, BlockedStock: 0, InTransitStock: 1, ReturnsStock: 0, TotalStock: 3, Unit: 'EA', ValuationPrice: 1250.00, TotalValue: 3750.00, Currency: 'USD' },
  { Plant: '3000', MaterialNumber: 'MAT-BELT-V-B68', Description: 'V-Belt B68 industrial grade', MaterialType: 'ERSA', MaterialGroup: 'BELTS', StorageLocation: 'SL01', Batch: '', SpecialStock: '', UnrestrictedStock: 35, QualityInspection: 0, BlockedStock: 0, InTransitStock: 0, ReturnsStock: 0, TotalStock: 35, Unit: 'EA', ValuationPrice: 18.90, TotalValue: 661.50, Currency: 'USD' },
  { Plant: '3000', MaterialNumber: 'MAT-LUB-GREASE', Description: 'Lithium grease EP2 cartridge', MaterialType: 'NLAG', MaterialGroup: 'LUBRICANTS', StorageLocation: 'SL03', Batch: 'B2026-02', SpecialStock: '', UnrestrictedStock: 200, QualityInspection: 0, BlockedStock: 0, InTransitStock: 20, ReturnsStock: 0, TotalStock: 220, Unit: 'EA', ValuationPrice: 6.50, TotalValue: 1430.00, Currency: 'USD' },
  { Plant: '1000', MaterialNumber: 'MAT-CPLG-FLEX', Description: 'Flexible coupling insert NR', MaterialType: 'ERSA', MaterialGroup: 'COUPLINGS', StorageLocation: 'SL01', Batch: '', SpecialStock: 'Q', UnrestrictedStock: 0, QualityInspection: 8, BlockedStock: 0, InTransitStock: 0, ReturnsStock: 0, TotalStock: 8, Unit: 'EA', ValuationPrice: 45.00, TotalValue: 360.00, Currency: 'USD' },
  { Plant: '2000', MaterialNumber: 'MAT-PIPE-SS-4IN', Description: 'SS316 pipe 4" Sch40 6m', MaterialType: 'ROH', MaterialGroup: 'PIPING', StorageLocation: 'SL04', Batch: '', SpecialStock: '', UnrestrictedStock: 18, QualityInspection: 0, BlockedStock: 0, InTransitStock: 3, ReturnsStock: 0, TotalStock: 21, Unit: 'M', ValuationPrice: 185.00, TotalValue: 3885.00, Currency: 'USD' },
  { Plant: '1000', MaterialNumber: 'MAT-ELEC-CB-63A', Description: 'Circuit breaker 63A 3-pole', MaterialType: 'ERSA', MaterialGroup: 'ELECTRICAL', StorageLocation: 'SL02', Batch: '', SpecialStock: '', UnrestrictedStock: 10, QualityInspection: 0, BlockedStock: 3, InTransitStock: 0, ReturnsStock: 0, TotalStock: 13, Unit: 'EA', ValuationPrice: 78.00, TotalValue: 1014.00, Currency: 'USD' },
  { Plant: '3000', MaterialNumber: 'MAT-INST-PT100', Description: 'PT100 temperature sensor', MaterialType: 'ERSA', MaterialGroup: 'INSTRUMENTS', StorageLocation: 'SL02', Batch: '', SpecialStock: '', UnrestrictedStock: 15, QualityInspection: 3, BlockedStock: 0, InTransitStock: 0, ReturnsStock: 0, TotalStock: 18, Unit: 'EA', ValuationPrice: 95.00, TotalValue: 1710.00, Currency: 'USD' },
  { Plant: '2000', MaterialNumber: 'MAT-WELD-ROD', Description: 'Welding rod E7018 3.2mm 5kg', MaterialType: 'NLAG', MaterialGroup: 'CONSUMABLES', StorageLocation: 'SL03', Batch: 'B2026-01', SpecialStock: '', UnrestrictedStock: 50, QualityInspection: 0, BlockedStock: 0, InTransitStock: 0, ReturnsStock: 0, TotalStock: 50, Unit: 'KG', ValuationPrice: 4.20, TotalValue: 210.00, Currency: 'USD' },
];

export const mockPhysicalInventory: PhysicalInventory[] = [
  { DocumentNumber: 'PI-60001', Plant: '1000', StorageLocation: 'SL01', SpecialStock: '', DocumentDate: '2026-03-01', GoodsIssueDate: '2026-03-07', MaterialNumber: 'MAT-BRG-6205', RequirementType: 'Cycle Count' },
];

export const getDashboardSummary = (): DashboardSummary => ({
  workOrders: [
    { status: 'Created', count: 12, color: 'hsl(215, 80%, 48%)' },
    { status: 'Released', count: 8, color: 'hsl(38, 92%, 50%)' },
    { status: 'In Progress', count: 15, color: 'hsl(200, 70%, 50%)' },
    { status: 'Confirmed', count: 6, color: 'hsl(142, 71%, 45%)' },
    { status: 'Completed', count: 22, color: 'hsl(160, 60%, 40%)' },
    { status: 'Closed', count: 45, color: 'hsl(215, 15%, 60%)' },
  ],
  notifications: [
    { status: 'Outstanding', count: 18, color: 'hsl(0, 72%, 51%)' },
    { status: 'In Process', count: 12, color: 'hsl(38, 92%, 50%)' },
    { status: 'Completed', count: 28, color: 'hsl(142, 71%, 45%)' },
    { status: 'Closed', count: 35, color: 'hsl(215, 15%, 60%)' },
  ],
  workOrdersByPriority: [
    { priority: 'Very High', count: 5, color: 'hsl(0, 72%, 51%)' },
    { priority: 'High', count: 12, color: 'hsl(38, 92%, 50%)' },
    { priority: 'Medium', count: 28, color: 'hsl(215, 80%, 48%)' },
    { priority: 'Low', count: 18, color: 'hsl(142, 71%, 45%)' },
  ],
  notificationsByPriority: [
    { priority: 'Very High', count: 8, color: 'hsl(0, 72%, 51%)' },
    { priority: 'High', count: 15, color: 'hsl(38, 92%, 50%)' },
    { priority: 'Medium', count: 22, color: 'hsl(215, 80%, 48%)' },
    { priority: 'Low', count: 12, color: 'hsl(142, 71%, 45%)' },
  ],
  recentWorkOrders: mockWorkOrders.slice(0, 5),
  recentNotifications: mockNotifications.slice(0, 5),
});
