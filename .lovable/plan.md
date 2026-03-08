

# SAP Plant Maintenance – Web & Mobile Application

A world-class, responsive SAP PM application with modern enterprise design, built mobile-first and tablet/desktop adaptive. All modules will use realistic mock data structured to match SAP API responses, making future SAP OData/RFC integration seamless.

---

## Design System & Layout

- **Modern enterprise theme**: Clean whites, soft grays, with a professional blue accent palette
- **Gradient header banner** showing real-time clock, location, and weather (inspired by your screens)
- **Collapsible sidebar navigation** with icons for all 20+ modules (hamburger menu on mobile)
- **Responsive**: Mobile-first, adapting beautifully to tablet and desktop
- **Cards, charts, and data tables** using polished shadcn/ui components with Recharts for dashboards

---

## Phase 1: Core Foundation

### 1. Home Dashboard
- Real-time clock & location banner
- **Work Orders summary card**: Overall/Daily/Range tabs with bar charts by status (Created, In Progress, Completed) and priority breakdown (Verify High → No Priority)
- **Notifications summary card**: Same chart pattern with status and priority views
- Quick-action buttons: Create Work Order, Create Notification

### 2. Work Orders Module
- **List view** with filtering by status and priority
- **Create Work Order form**: Order, Notification, Order Type, Planning Plant, Priority, Planner Group, Work Center, Functional Location, Equipment, Description
- **Operations sub-table**: Add rows with Operation Text, Activity, Work Hours, Persons, Unit
- **Components sub-table**: Item No, Component, Qty, Product Type, Storage Location
- **Order Confirmation screen**: All confirmation fields, final confirmation toggle

### 3. Notifications Module
- **Dashboard**: Total counts by status (Created, Released, Completed) + charts
- **Create Notification form**: Type, Functional Location, Equipment, Plant, dates, Work Centre, Planner Group, Priority, Reported By
- Additional Notes, File Attachment area, Breakdown section
- **Item Parts, Damage and Cause** table with add capability

---

## Phase 2: Asset & Master Data

### 4. Asset/Equipment
- Equipment list view
- **Create Equipment form**: Category, Object Type, Maintenance Plant, Planning Plant, Storage Location, Work Centre, Functional Location, Status, Manufacturer, Manufacturing Date, Warranty End, Cost Centre, Description

### 5. Functional Locations
- Hierarchical location view
- **Create form**: Location ID, Object Type, FL Category, Start From, Cost Centre, Maintenance/Planning Plant, Description, Notes, File Attachment

### 6. Measuring Points
- List view showing measuring positions with type labels (Temperature, Pressure, Flow Rate, etc.)
- **Create form**: Measuring Objects, Functional Location, Equipment, Characteristic, Target Value, Measuring Category/Position, Decimal Place

### 7. Measuring Documents
- **Create form**: Measuring Point selection, Equipment, Characteristic, Count Reading, Units, Date, Total Count, Description, File Attachment

### 8. Work Centre
- **Create form**: Work Centre, Start Date, Plant, Category, Personal Responsibility, Control Key, Standard Key, Capacity, Cost Centre, Description

---

## Phase 3: Planning & Configuration

### 9. Characteristics
- **Create form**: Group, Validity, Status, Data Type, Length, Decimal, Description

### 10. BOM (Bill of Materials)
- **Equipment BOM lookup**: Date, Equipment, BOM Usage/Category, Plant → Fetch
- **Create BOM**: Equipment, Item Category, Plant, Usage, Description + Items table (Item Category, Material, UOM, Qty)

### 11. Class Management
- **Create form**: Class Number, Class Type, Valid From/To, Status, Class Group, Description

### 12. Maintenance Plan
- **Create form**: Category, Strategy, Functional Location, Planning Plant, Order Type, Priority, Plan Number, Scheduling Indicator/Period, Call Horizon
- **Task List section**: Type, Group, Group CR, Description

### 13. General Task List
- **Create form**: Date, Planning Plant, Work Centre, Usage, Status, Maintenance Strategy, Inspection Point, Description
- **Operations, Components, and Inspection Characters** sub-tables

### 14. Catalog
- Search by Catalog/Group
- Catalog list table: Code, Description, Status

---

## Phase 4: Inventory & Procurement

### 15. Permits
- Permits list with Add capability
- Fields: Permit, Permit Text, Permit Category, Order Release, Order Completion
- Print, Save, Cancel actions

### 16. Goods Receipt
- **Create form**: PO Number search, Document/Posting Date, Vendor Number/Name, Description
- **Materials table**: Item No, Mat Number, Movement Type, Description, Storage Location, Qty, Unit

### 17. Purchase Requisition
- **Create form**: Document Type + Items table (Material No, PR Group, Currency, Qty, Batch No)
- **Detail panel**: Plant, Purchasing Group, Delivery Date, Quantity, Currency, Valuation Price, Material Number, Description

### 18. Stock Lookup
- Search by Plant, Material Number, Storage Location → Fetch results

### 19. Stock Transfer / Physical Inventory
- **Create Physical Inventory**: Plant, Storage Location, Special Stock, Document/Goods Issue Date, Material Number, Requirement Type

---

## Technical Architecture

- **Mock data layer** structured to mirror SAP OData entity types (e.g., `WorkOrder`, `Notification`, `Equipment`), making future API swap straightforward
- **React Query** for data fetching patterns (ready for real API endpoints)
- **Form validation** with React Hook Form + Zod
- **Routing**: Each module gets its own route (`/work-orders`, `/notifications`, `/equipment`, etc.)
- **Reusable components**: SAP-style data tables, form layouts, chart cards, status badges

