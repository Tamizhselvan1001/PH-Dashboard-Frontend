import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, Observable, of, Subscription } from 'rxjs';
import { TaskService } from '../../../services/task.service';

type TaskTab =
  | 'dashboard'
  | 'create'
  | 'all'
  | 'my'
  | 'team'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'requests'
  | 'reports'
  | 'settings';

@Component({
  selector: 'app-task-workspace',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './task-workspace.html',
  styleUrls: ['./task-workspace.scss'],
})
export class TaskWorkspaceComponent implements OnInit, OnDestroy {
  private activeInstancesSub?: Subscription;
  private activeReportSub?: Subscription;
  activeTab: TaskTab = 'dashboard';
  tasksDropdownOpen = false;
  canManage = false;
  canEditTasks = false;
  canViewAll = false;
  isReadOnly = false;
  currentEmpId = '';
  currentEmployeeDepartment = '';
  loading = false;
  page = 1;
  pageSize = 20;
  totalCount = 0;
  totalPages = 1;
  private currentInstancesScope = 'all';
  bannerMessage = '';
  bannerError = '';

  departments: any[] = [];
  projects: any[] = [];
  employees: any[] = [];
  templates: any[] = [];
  instances: any[] = [];
  requests: any[] = [];
  pendingApprovals: any[] = [];
  viewMode: 'table' | 'cards' | 'board' | 'calendar' = 'table';
  quickAssignMap: Record<number, number | string> = {};
  draggedBoardItem: { inst: any; assignment: any } | null = null;
  readonly boardColumns = [
    { key: 'UNASSIGNED', label: 'Unassigned', targetStatus: 'PENDING', statuses: ['PENDING'] },
    { key: 'ASSIGNED', label: 'Assigned', targetStatus: 'ASSIGNED', statuses: ['ASSIGNED', 'ACCEPTED'] },
    { key: 'IN_PROGRESS', label: 'Under Progress', targetStatus: 'IN_PROGRESS', statuses: ['IN_PROGRESS', 'REJECTED_REWORK'] },
    { key: 'ON_HOLD', label: 'On Hold', targetStatus: 'ON_HOLD', statuses: ['ON_HOLD'] },
    { key: 'REVIEW', label: 'Review', targetStatus: 'SUBMITTED_FOR_REVIEW', statuses: ['SUBMITTED_FOR_REVIEW'] },
    { key: 'COMPLETED', label: 'Completed', targetStatus: 'COMPLETED', statuses: ['COMPLETED'] },
  ];
  calendarMonthDate: Date = new Date();
  calendarCells: { dateStr: string; dayNum: number; inMonth: boolean; tasks: any[] }[] = [];
  reportData: any = {
    kpis: {},
    department_performance: [],
    team_performance: [],
    employee_performance: [],
    frequency_summary: [],
    overdue_list: [],
  };

  // Shared filters
  filterSearch = '';
  filterStatus = '';
  filterPriority = '';
  filterDepartment = '';
  filterProject = '';
  filterDateFrom = '';
  filterDateTo = '';
  filterOverdueOnly = false;
  filterHistoryAction = '';

  // Create Task Form
  createForm: any = {
    title: '',
    description: '',
    instructions: '',
    department: '',
    project: '',
    task_type: 'INDIVIDUAL',
    frequency: 'ONE_TIME',
    priority: 'MEDIUM',
    assigned_by: '',
    start_date: this.todayStr(),
    due_date: this.todayStr(),
    estimated_hours: 1,
    status: 'ASSIGNED',
    target_count: null,
    is_active: true,
    requires_approval: true,
    interval_days: 1,
    weekdays: [0],
    monthly_mode: 'SPECIFIC_DATE',
    monthly_days: [1],
    recurrence_start_date: this.todayStr(),
    recurrence_end_date: '',
    due_time: '18:00',
  };
  estimatedHoursPreset = '1';
  customEstimatedHours: number | null = null;
  readonly estimatedHourOptions = [
    { value: '0.5', label: '0.5 hrs (30 mins)' },
    { value: '1', label: '1 hr' },
    { value: '2', label: '2 hrs' },
    { value: '4', label: '4 hrs (Half Day)' },
    { value: '8', label: '8 hrs (1 Day)' },
    { value: '12', label: '12 hrs' },
    { value: 'custom', label: 'Custom Hours...' },
  ];
  readonly monthDayOptions = Array.from({ length: 31 }, (_, i) => i + 1);
  selectedAssigneeIds: number[] = [];
  employeeSearch = '';
  showQuickProject = false;
  quickProjectName = '';
  quickProjectCode = '';
  teamAllocations: { employee_id: number; name: string; target_units: number }[] = [];
  createFiles: File[] = [];

  // Interactive Assignment Modal / Drawer
  selectedAssignment: any = null;
  assignmentUpdate = {
    status: '',
    completed_units: 0,
    progress_percent: 0,
    remarks: '',
  };

  // Edit Task Modal
  showEditModal = false;
  savingEdit = false;
  editTaskForm: {
    task_id: number;
    instance_id: number | null;
    task_code: string;
    title: string;
    description: string;
    instructions: string;
    priority: string;
    department: string;
    project: string;
    due_date: string;
    due_time: string;
    estimated_hours: number;
    is_active: boolean;
    assigned_by: string;
    assignee_ids: number[];
  } = {
    task_id: 0,
    instance_id: null,
    task_code: '',
    title: '',
    description: '',
    instructions: '',
    priority: 'MEDIUM',
    department: '',
    project: '',
    due_date: '',
    due_time: '',
    estimated_hours: 1,
    is_active: true,
    assigned_by: '',
    assignee_ids: [],
  };
  newCommentText = '';
  extensionDueDate = '';
  extensionRemarks = '';
  submissionFile: File | null = null;

  // Dashboard compact UI toggles
  showDeptPanel = true;
  showOverduePanel = true;
  showActiveOverview = true;
  showRequestForm = false;
  requestFile: File | null = null;

  // Task Request Form (Full task-allotment details; strictly self-only)
  requestForm: any = {
    title: '',
    description: '',
    instructions: '',
    project: '',
    task_type: 'INDIVIDUAL',
    frequency: 'ONE_TIME',
    priority: 'MEDIUM',
    requesting_department: '',
    requested_department: '',
    start_date: this.todayStr(),
    required_date: this.todayStr(),
    due_time: '18:00',
    estimated_hours: 1,
    target_count: null,
    requires_approval: true,
    interval_days: 1,
    weekdays: [0],
    monthly_mode: 'SPECIFIC_DATE',
    monthly_days: [1],
    recurrence_start_date: this.todayStr(),
    recurrence_end_date: '',
    comments: '',
  };
  requestAssignMap: Record<number, number | string> = {};

  // Settings Form (Project)
  projectForm = { name: '', code: '', department: '', description: '' };

  readonly weekdayOptions = [
    { id: 0, label: 'Mon' },
    { id: 1, label: 'Tue' },
    { id: 2, label: 'Wed' },
    { id: 3, label: 'Thu' },
    { id: 4, label: 'Fri' },
    { id: 5, label: 'Sat' },
    { id: 6, label: 'Sun' },
  ];

  readonly statusOptions = [
    'PENDING',
    'ASSIGNED',
    'ACCEPTED',
    'IN_PROGRESS',
    'ON_HOLD',
    'SUBMITTED_FOR_REVIEW',
    'COMPLETED',
    'REJECTED_REWORK',
    'CANCELLED',
  ];

  constructor(
    private taskService: TaskService,
    private cdr: ChangeDetectorRef,
    private route: ActivatedRoute
  ) {
    try {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      this.currentEmpId = user?.emp_id || localStorage.getItem('emp_id') || '';
      const deptFromUser = user?.employee_profile?.department || user?.department || '';
      if (deptFromUser) {
        this.currentEmployeeDepartment = deptFromUser;
        this.requestForm.requesting_department = deptFromUser;
      }
      const storedRoles = JSON.parse(localStorage.getItem('roles') || '[]');
      const roleTokens: string[] = [];
      for (const r of [...(user?.roles || []), ...(Array.isArray(storedRoles) ? storedRoles : [])]) {
        if (typeof r === 'string') roleTokens.push(r);
        else if (r) {
          if (r.name) roleTokens.push(String(r.name));
          if (r.code) roleTokens.push(String(r.code));
        }
      }
      const normalized = roleTokens.map((x) => x.trim().toLowerCase().replace(/_/g, ' '));
      const isStrictAdminOrMgmt =
        Boolean(user?.is_superuser) ||
        normalized.some((x) => ['admin', 'management'].includes(x));
      this.canManage =
        isStrictAdminOrMgmt || normalized.some((x) => ['manager', 'team lead'].includes(x));
      this.canEditTasks =
        isStrictAdminOrMgmt || normalized.some((x) => ['manager', 'hr'].includes(x));
      const isFinance = normalized.includes('finance');
      // STRICT: Only Management and Admin (or superuser) can see all tasks org-wide
      this.canViewAll = isStrictAdminOrMgmt;
      this.isReadOnly = isFinance && !this.canManage;
    } catch {
      this.canManage = false;
      this.canEditTasks = false;
      this.canViewAll = false;
      this.isReadOnly = false;
    }
  }

  ngOnInit(): void {
    this.loadReferenceData();
    this.loadPendingApprovals();
    this.loadDashboardReport();

    const qp = this.route.snapshot.queryParamMap;
    const requestedTab = qp.get('tab') as TaskTab | null;
    const requestedStatus = qp.get('status');
    const requestedOverdue = qp.get('overdue_only');

    if (requestedStatus && this.statusOptions.includes(requestedStatus)) {
      this.filterStatus = requestedStatus;
    }
    if (requestedOverdue === 'true' || requestedOverdue === '1') {
      this.filterOverdueOnly = true;
    }

    const allowedTabs: TaskTab[] = [
      'dashboard',
      'create',
      'all',
      'my',
      'team',
      'daily',
      'weekly',
      'monthly',
      'requests',
      'reports',
      'settings',
    ];
    if (requestedTab && allowedTabs.includes(requestedTab)) {
      this.switchTab(requestedTab);
    } else if (this.filterStatus || this.filterOverdueOnly) {
      this.switchTab(this.canViewAll ? 'all' : 'my');
    } else {
      this.switchTab(this.canViewAll ? 'dashboard' : 'my');
    }
  }

  loadPendingApprovals(): void {
    if (!this.canViewAll) return;
    this.taskService.getApprovals({ status: 'PENDING', action_type: 'DEADLINE_EXTENSION' }).subscribe({
      next: (res) => {
        this.pendingApprovals = res || [];
        this.cdr.detectChanges();
      },
    });
  }

  processExtensionApproval(ap: any, decision: 'APPROVED' | 'REJECTED'): void {
    this.taskService.processApproval(ap.id, decision).subscribe({
      next: () => {
        this.bannerMessage = `Deadline extension ${decision.toLowerCase()}.`;
        this.loadPendingApprovals();
        this.applyCurrentFilters();
      },
    });
  }

  setViewMode(mode: 'table' | 'cards' | 'calendar' | 'board'): void {
    this.viewMode = mode;
    if (mode === 'calendar') {
      this.buildCalendarGrid();
    }
  }

  getBoardColumnItems(colKey: string): any[] {
    const col = this.boardColumns.find((c) => c.key === colKey);
    if (!col) return [];
    return this.instances.filter((inst) => {
      const hasAssignments = (inst.assignments || []).length > 0;
      if (colKey === 'UNASSIGNED') {
        return !hasAssignments || inst.status === 'PENDING';
      }
      if (!hasAssignments) return false;
      return col.statuses.includes(inst.status);
    });
  }

  onBoardDragStart(inst: any): void {
    if (this.isReadOnly) return;
    const assignment = (inst.assignments || [])[0] || null;
    this.draggedBoardItem = { inst, assignment };
  }

  onBoardDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onBoardDrop(event: DragEvent, targetStatus: string): void {
    event.preventDefault();
    if (this.isReadOnly || !this.draggedBoardItem) return;
    const { inst, assignment } = this.draggedBoardItem;
    this.draggedBoardItem = null;
    if (targetStatus === 'PENDING') {
      this.bannerError = 'Assigned tasks cannot be moved to Unassigned.';
      this.cdr.detectChanges();
      return;
    }
    if (!assignment) {
      this.taskService.assignInstance(inst.id, undefined, targetStatus).subscribe({
        next: () => {
          this.bannerMessage = `Assigned "${inst.task_title}" to you (${targetStatus}).`;
          this.applyCurrentFilters();
        },
        error: (err) => {
          this.bannerError = err?.error?.detail || 'Failed to assign task.';
          this.cdr.detectChanges();
        },
      });
      return;
    }
    if (assignment.status === targetStatus) return;

    const prevStatus = inst.status;
    inst.status = targetStatus;
    assignment.status = targetStatus;
    this.cdr.detectChanges();

    this.taskService.updateAssignment(assignment.id, { status: targetStatus }).subscribe({
      next: () => {
        this.bannerMessage = `Moved ${inst.instance_code} to ${targetStatus}.`;
        this.applyCurrentFilters();
      },
      error: (err) => {
        inst.status = prevStatus;
        assignment.status = prevStatus;
        this.bannerError = err?.error?.detail || 'Failed to move task.';
        this.cdr.detectChanges();
      },
    });
  }

  shiftCalendarMonth(delta: number): void {
    this.calendarMonthDate = new Date(
      this.calendarMonthDate.getFullYear(),
      this.calendarMonthDate.getMonth() + delta,
      1
    );
    this.buildCalendarGrid();
  }

  buildCalendarGrid(): void {
    const year = this.calendarMonthDate.getFullYear();
    const month = this.calendarMonthDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7; // Monday-first
    const startDate = new Date(year, month, 1 - startOffset);

    const byDate: Record<string, any[]> = {};
    for (const inst of this.instances) {
      const key = inst.due_date || inst.scheduled_date;
      if (key) {
        if (!byDate[key]) byDate[key] = [];
        byDate[key].push(inst);
      }
    }

    const cells: { dateStr: string; dayNum: number; inMonth: boolean; tasks: any[] }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const dateStr = `${yyyy}-${mm}-${dd}`;
      cells.push({
        dateStr,
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month,
        tasks: byDate[dateStr] || [],
      });
    }
    this.calendarCells = cells;
  }

  isTaskListTab(): boolean {
    return ['all', 'my', 'team', 'daily', 'weekly', 'monthly'].includes(this.activeTab);
  }

  activeTaskViewLabel(): string {
    const map: Record<string, string> = {
      all: 'All Tasks',
      my: 'My Tasks',
      team: 'Team Tasks',
      daily: 'Daily Tasks',
      weekly: 'Weekly Tasks',
      monthly: 'Monthly Tasks',
    };
    return map[this.activeTab] || 'All Tasks';
  }

  fileUrl(filePath: string): string {
    if (!filePath) return '#';
    if (filePath.startsWith('http')) return filePath;
    return `${this.taskService.serverBaseUrl}${filePath.startsWith('/') ? '' : '/'}${filePath}`;
  }

  isImageFile(nameOrPath: string): boolean {
    return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(nameOrPath || '');
  }

  ngOnDestroy(): void {
    this.activeInstancesSub?.unsubscribe();
    this.activeReportSub?.unsubscribe();
  }

  todayStr(): string {
    return new Date().toISOString().slice(0, 10);
  }

  clearMessages(): void {
    this.bannerMessage = '';
    this.bannerError = '';
  }

  loadReferenceData(): void {
    this.taskService.getDepartments().subscribe({
      next: (res) => {
        this.departments = res || [];
        this.cdr.detectChanges();
      },
    });
    this.taskService.getProjects().subscribe({
      next: (res) => {
        this.projects = res || [];
        this.cdr.detectChanges();
      },
    });
    this.taskService.getEmployees().subscribe({
      next: (res) => {
        this.employees = res || [];
        if (!this.currentEmployeeDepartment && this.currentEmpId) {
          const me = this.employees.find(
            (e) => String(e.emp_id).toLowerCase() === String(this.currentEmpId).toLowerCase()
          );
          if (me?.department) {
            this.currentEmployeeDepartment = me.department;
          }
        }
        if (this.currentEmployeeDepartment && !this.requestForm.requesting_department) {
          this.requestForm.requesting_department = this.currentEmployeeDepartment;
        }
        if (this.currentEmpId) {
          const me = this.employees.find(
            (e) => String(e.emp_id).toLowerCase() === String(this.currentEmpId).toLowerCase()
          );
          if (me) {
            if (!this.createForm.assigned_by) {
              this.createForm.assigned_by = me.id;
            }
            if (!this.canManage) {
              this.createForm.task_type = 'INDIVIDUAL';
              this.createForm.department = me.department || '';
              this.selectedAssigneeIds = [me.id];
            }
          }
        }
        this.cdr.detectChanges();
      },
    });
  }

  switchTab(tab: TaskTab): void {
    this.activeTab = tab;
    this.tasksDropdownOpen = false;
    this.clearMessages();
    this.selectedAssignment = null;
    this.page = 1;

    if (tab === 'dashboard' || tab === 'reports') {
      this.loadDashboardReport();
      if (tab === 'dashboard') {
        this.loadInstances(this.canViewAll ? 'all' : 'my');
      }
    } else if (tab === 'all') {
      this.loadInstances(this.canViewAll ? 'all' : 'team');
      if (this.canViewAll) {
        this.loadTemplates();
      } else {
        this.templates = [];
      }
    } else if (tab === 'my') {
      this.loadInstances('my');
    } else if (tab === 'team') {
      this.loadInstances('team');
    } else if (tab === 'daily') {
      this.loadInstances('daily');
    } else if (tab === 'weekly') {
      this.loadInstances('weekly');
    } else if (tab === 'monthly') {
      this.loadInstances('monthly');
    } else if (tab === 'requests') {
      this.loadRequests();
    } else if (tab === 'settings') {
      this.loadReferenceData();
    }
  }

  loadDashboardReport(): void {
    this.activeReportSub?.unsubscribe();
    this.loading = true;
    this.cdr.detectChanges();
    this.activeReportSub = this.taskService
      .getDashboardReport({
        department: this.filterDepartment,
        date_from: this.filterDateFrom,
        date_to: this.filterDateTo,
      })
      .subscribe({
        next: (res) => {
          this.reportData = res || this.reportData;
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  loadTemplates(): void {
    this.taskService
      .getTaskTemplates({
        department: this.filterDepartment,
        project: this.filterProject,
        search: this.filterSearch,
      })
      .subscribe({
        next: (res) => {
          this.templates = res || [];
          this.cdr.detectChanges();
        },
      });
  }

  loadInstances(scope: string): void {
    this.currentInstancesScope = scope;
    this.activeInstancesSub?.unsubscribe();
    this.loading = true;
    this.cdr.detectChanges();
    this.activeInstancesSub = this.taskService
      .getInstances({
        scope,
        page: this.page,
        page_size: this.viewMode === 'calendar' ? 100 : this.pageSize,
        search: this.filterSearch,
        status: this.filterStatus,
        priority: this.filterPriority,
        department: this.filterDepartment,
        project: this.filterProject,
        date_from: this.filterDateFrom,
        date_to: this.filterDateTo,
        overdue_only: this.filterOverdueOnly ? 'true' : '',
      })
      .subscribe({
        next: (res) => {
          if (Array.isArray(res)) {
            this.instances = res;
            this.totalCount = res.length;
            this.totalPages = 1;
            this.page = 1;
          } else {
            this.instances = res?.results || [];
            this.totalCount = res?.count ?? this.instances.length;
            this.totalPages = res?.total_pages ?? 1;
            this.page = res?.page ?? 1;
          }
          if (this.viewMode === 'calendar') {
            this.buildCalendarGrid();
          }
          this.loading = false;
          this.cdr.detectChanges();
        },
        error: () => {
          this.loading = false;
          this.cdr.detectChanges();
        },
      });
  }

  changePage(nextPage: number): void {
    if (nextPage < 1 || nextPage > this.totalPages || nextPage === this.page) return;
    this.page = nextPage;
    this.loadInstances(this.currentInstancesScope);
  }

  onPageSizeChange(): void {
    this.page = 1;
    this.loadInstances(this.currentInstancesScope);
  }

  applyCurrentFilters(): void {
    this.page = 1;
    if (this.activeTab === 'dashboard' || this.activeTab === 'reports') {
      this.loadDashboardReport();
    } else if (this.activeTab === 'requests') {
      this.loadRequests();
    } else {
      const scope = this.activeTab === 'create' || this.activeTab === 'settings' ? 'all' : this.activeTab;
      this.loadInstances(scope);
      if (this.activeTab === 'all') this.loadTemplates();
    }
  }

  resetFilters(): void {
    this.filterSearch = '';
    this.filterStatus = '';
    this.filterPriority = '';
    this.filterDepartment = '';
    this.filterProject = '';
    this.filterDateFrom = '';
    this.filterDateTo = '';
    this.filterOverdueOnly = false;
    this.filterHistoryAction = '';
    this.applyCurrentFilters();
  }

  // ── Create Task Helpers ──
  submitQuickProject(): void {
    const name = this.quickProjectName.trim();
    if (!name) return;
    const code =
      this.quickProjectCode.trim() ||
      name.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) + Math.floor(10 + Math.random() * 89);

    this.taskService
      .createProject({
        name,
        code,
        department: this.createForm.department || null,
      })
      .subscribe({
        next: (created) => {
          this.projects = [...this.projects, created];
          this.createForm.project = created.id;
          this.quickProjectName = '';
          this.quickProjectCode = '';
          this.showQuickProject = false;
          this.bannerMessage = `Project "${created.name}" created & selected.`;
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.bannerError = err?.error?.detail || 'Failed to create project (code/name may already exist).';
          this.cdr.detectChanges();
        },
      });
  }

  selectAllFilteredEmployees(): void {
    for (const e of this.filteredEmployees()) {
      if (!this.selectedAssigneeIds.includes(e.id)) {
        this.toggleAssignee(e);
      }
    }
  }

  clearAllAssignees(): void {
    this.selectedAssigneeIds = [];
    this.teamAllocations = [];
  }

  onCreateDepartmentChange(): void {
    const dept = (this.createForm.department || '').trim().toLowerCase();
    if (!dept) return;
    const validIds = new Set(
      this.employees
        .filter((e) => (e.department || '').trim().toLowerCase() === dept)
        .map((e) => e.id)
    );
    this.selectedAssigneeIds = this.selectedAssigneeIds.filter((id) => validIds.has(id));
    this.teamAllocations = this.teamAllocations.filter((a) => validIds.has(a.employee_id));
  }

  filteredEmployees(): any[] {
    const dept = (this.createForm.department || '').trim().toLowerCase();
    const q = this.employeeSearch.trim().toLowerCase();
    return this.employees.filter((e) => {
      if (dept && (e.department || '').trim().toLowerCase() !== dept) {
        return false;
      }
      if (!q) return true;
      return (
        (e.name || '').toLowerCase().includes(q) ||
        (e.emp_id || '').toLowerCase().includes(q) ||
        (e.department || '').toLowerCase().includes(q)
      );
    });
  }

  toggleAssignee(emp: any): void {
    const idx = this.selectedAssigneeIds.indexOf(emp.id);
    if (idx >= 0) {
      this.selectedAssigneeIds.splice(idx, 1);
      this.teamAllocations = this.teamAllocations.filter((a) => a.employee_id !== emp.id);
    } else {
      this.selectedAssigneeIds.push(emp.id);
      this.teamAllocations.push({ employee_id: emp.id, name: `${emp.emp_id} - ${emp.name}`, target_units: 1 });
    }
  }

  toggleWeekday(dayId: number): void {
    const list: number[] = this.createForm.weekdays || [];
    const idx = list.indexOf(dayId);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(dayId);
  }

  toggleMonthDay(day: number): void {
    const list: number[] = this.createForm.monthly_days || [];
    const idx = list.indexOf(day);
    if (idx >= 0) list.splice(idx, 1);
    else list.push(day);
    this.createForm.monthly_days = [...list].sort((a, b) => a - b);
  }

  onEstimatedHoursPresetChange(): void {
    if (this.estimatedHoursPreset === 'custom') {
      this.createForm.estimated_hours = this.customEstimatedHours || 1;
    } else {
      this.createForm.estimated_hours = Number(this.estimatedHoursPreset);
    }
  }

  onCreateFilesSelected(event: any): void {
    const files = event?.target?.files;
    if (files) {
      this.createFiles = Array.from(files);
    }
  }

  submitCreateTask(): void {
    this.clearMessages();
    if (!this.createForm.title?.trim()) {
      this.bannerError = 'Task Title is required.';
      return;
    }

    if (this.estimatedHoursPreset === 'custom') {
      this.createForm.estimated_hours = this.customEstimatedHours;
    } else {
      this.createForm.estimated_hours = Number(this.estimatedHoursPreset);
    }

    const fd = new FormData();
    Object.entries(this.createForm).forEach(([k, v]) => {
      if (v !== null && v !== undefined && v !== '') {
        if (k === 'weekdays' || k === 'monthly_days') fd.append(k, JSON.stringify(v));
        else fd.append(k, String(v));
      }
    });
    fd.append('default_assignees', JSON.stringify(this.selectedAssigneeIds));
    if (this.createForm.task_type === 'TEAM' && this.teamAllocations.length > 0) {
      fd.append('allocations', JSON.stringify(this.teamAllocations));
    }
    this.createFiles.forEach((f) => fd.append('attachments', f));

    this.loading = true;
    this.taskService.createTask(fd).subscribe({
      next: (res) => {
        this.loading = false;
        this.createForm.title = '';
        this.createForm.description = '';
        this.createForm.instructions = '';
        this.selectedAssigneeIds = [];
        this.teamAllocations = [];
        this.createFiles = [];
        this.switchTab('all');
        this.bannerMessage = `Task "${res.title}" (${res.task_code}) created successfully.`;
        this.loadDashboardReport();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.bannerError = err?.error?.detail || 'Failed to create task.';
        this.cdr.detectChanges();
      },
    });
  }

  toggleTemplateActive(tmpl: any): void {
    this.taskService.toggleTaskActive(tmpl.id, !tmpl.is_active).subscribe({
      next: (res) => {
        tmpl.is_active = res.is_active;
        this.bannerMessage = `Template ${tmpl.task_code} ${res.is_active ? 'activated' : 'paused'}.`;
        this.cdr.detectChanges();
      },
    });
  }

  assignInstanceToSelf(inst: any): void {
    if (this.isReadOnly) return;
    this.taskService.assignInstance(inst.id, undefined, 'ASSIGNED').subscribe({
      next: () => {
        this.bannerMessage = `Assigned "${inst.task_title}" to you.`;
        this.applyCurrentFilters();
      },
      error: (err) => {
        this.bannerError = err?.error?.detail || 'Failed to assign task.';
        this.cdr.detectChanges();
      },
    });
  }

  assignInstanceToSelected(inst: any): void {
    const empId = Number(this.quickAssignMap[inst.id]);
    if (!empId) return;
    this.taskService.assignInstance(inst.id, [empId], 'ASSIGNED').subscribe({
      next: () => {
        this.bannerMessage = `Assigned "${inst.task_title}".`;
        this.applyCurrentFilters();
      },
      error: (err) => {
        this.bannerError = err?.error?.detail || 'Failed to assign task.';
        this.cdr.detectChanges();
      },
    });
  }

  skipInstance(inst: any): void {
    const reason = prompt(`Skip occurrence ${inst.instance_code}? Enter reason:`, 'Holiday / Not required');
    if (reason === null) return;
    this.taskService.skipInstance(inst.id, reason).subscribe({
      next: () => {
        this.bannerMessage = `Occurrence ${inst.instance_code} skipped.`;
        this.applyCurrentFilters();
      },
    });
  }

  triggerRecurringGeneration(freq?: string): void {
    this.taskService.generateRecurring(freq).subscribe({
      next: (res) => {
        this.bannerMessage = `Generated ${res.generated_count} due recurring task instance(s).`;
        this.applyCurrentFilters();
      },
    });
  }

  // ── Assignment Detail / Update / Review ──
  openAssignmentModal(a: any): void {
    this.selectedAssignment = a;
    this.assignmentUpdate = {
      status: a.status,
      completed_units: a.completed_units || 0,
      progress_percent: a.progress_percent || 0,
      remarks: a.remarks || '',
    };
    this.newCommentText = '';
    this.extensionDueDate = '';
    this.extensionRemarks = '';
    this.submissionFile = null;
  }

  saveAllAssignmentChanges(): void {
    if (this.isReadOnly || !this.selectedAssignment) return;
    const aid = this.selectedAssignment.id;
    const ops: Observable<any>[] = [
      this.taskService.updateAssignment(aid, this.assignmentUpdate),
    ];
    if (this.submissionFile) {
      ops.push(this.taskService.uploadAssignmentFile(aid, this.submissionFile, 'SUBMISSION'));
    }
    if (this.newCommentText.trim()) {
      ops.push(this.taskService.addComment(aid, this.newCommentText.trim()));
    }
    if (this.extensionDueDate) {
      ops.push(this.taskService.requestExtension(aid, this.extensionDueDate, this.extensionRemarks));
    }

    const hadFile = Boolean(this.submissionFile);
    const hadComment = Boolean(this.newCommentText.trim());
    this.loading = true;
    this.cdr.detectChanges();
    forkJoin(ops).subscribe({
      next: (results) => {
        const updated = results[0];
        let idx = 1;
        const newAtts = [...(updated.attachments || this.selectedAssignment.attachments || [])];
        const newComments = [...(updated.comments || this.selectedAssignment.comments || [])];
        if (hadFile && results[idx]) {
          newAtts.unshift(results[idx]);
          idx++;
        }
        if (hadComment && results[idx]) {
          newComments.unshift(results[idx]);
          idx++;
        }
        this.selectedAssignment = {
          ...this.selectedAssignment,
          ...updated,
          attachments: newAtts,
          comments: newComments,
        };
        this.submissionFile = null;
        this.newCommentText = '';
        this.extensionDueDate = '';
        this.extensionRemarks = '';
        this.loading = false;
        this.bannerMessage = `Saved updates for ${updated.instance_code}.`;
        this.loadPendingApprovals();
        this.applyCurrentFilters();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loading = false;
        this.bannerError = err?.error?.detail || 'Failed to save task update.';
        this.cdr.detectChanges();
      },
    });
  }

  reviewAssignment(a: any, decision: 'APPROVED' | 'REJECTED'): void {
    const remarks = prompt(`Remarks for ${decision} (${a.employee_detail?.name}):`, '') || '';
    this.taskService.reviewAssignment(a.id, decision, remarks).subscribe({
      next: () => {
        this.bannerMessage = `Assignment ${decision.toLowerCase()} for ${a.employee_detail?.name}.`;
        if (this.selectedAssignment?.id === a.id) this.selectedAssignment = null;
        this.applyCurrentFilters();
      },
    });
  }

  postComment(): void {
    if (!this.selectedAssignment || !this.newCommentText.trim()) return;
    this.taskService.addComment(this.selectedAssignment.id, this.newCommentText.trim()).subscribe({
      next: (c) => {
        this.selectedAssignment.comments = [c, ...(this.selectedAssignment.comments || [])];
        this.newCommentText = '';
        this.cdr.detectChanges();
      },
    });
  }

  onSubmissionFileSelected(event: any): void {
    this.submissionFile = event?.target?.files?.[0] || null;
  }

  uploadSubmissionFile(): void {
    if (!this.selectedAssignment || !this.submissionFile) return;
    this.taskService.uploadAssignmentFile(this.selectedAssignment.id, this.submissionFile, 'SUBMISSION').subscribe({
      next: (att) => {
        this.selectedAssignment.attachments = [att, ...(this.selectedAssignment.attachments || [])];
        this.submissionFile = null;
        this.bannerMessage = `Uploaded ${att.file_name}.`;
        this.cdr.detectChanges();
      },
    });
  }

  submitExtensionRequest(): void {
    if (!this.selectedAssignment || !this.extensionDueDate) return;
    this.taskService
      .requestExtension(this.selectedAssignment.id, this.extensionDueDate, this.extensionRemarks)
      .subscribe({
        next: () => {
          this.bannerMessage = `Deadline extension requested until ${this.extensionDueDate}.`;
          this.extensionDueDate = '';
          this.extensionRemarks = '';
          this.cdr.detectChanges();
        },
      });
  }

  // ── Task Requests ──
  loadRequests(): void {
    this.loading = true;
    this.taskService.getRequests({ search: this.filterSearch }).subscribe({
      next: (res) => {
        this.requests = res || [];
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.loading = false;
        this.cdr.detectChanges();
      },
    });
  }

  onRequestFileChange(event: any): void {
    this.requestFile = event?.target?.files?.[0] || null;
  }

  toggleRequestWeekday(dayId: number): void {
    const arr: number[] = Array.isArray(this.requestForm.weekdays) ? [...this.requestForm.weekdays] : [];
    const idx = arr.indexOf(dayId);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(dayId);
    this.requestForm.weekdays = arr.sort((a, b) => a - b);
  }

  toggleRequestMonthDay(day: number): void {
    const arr: number[] = Array.isArray(this.requestForm.monthly_days) ? [...this.requestForm.monthly_days] : [];
    const idx = arr.indexOf(day);
    if (idx >= 0) arr.splice(idx, 1);
    else arr.push(day);
    this.requestForm.monthly_days = arr.sort((a, b) => a - b);
  }

  resetRequestForm(): void {
    this.requestForm = {
      title: '',
      description: '',
      instructions: '',
      project: '',
      task_type: 'INDIVIDUAL',
      frequency: 'ONE_TIME',
      priority: 'MEDIUM',
      requesting_department: this.currentEmployeeDepartment || '',
      requested_department: this.currentEmployeeDepartment || '',
      start_date: this.todayStr(),
      required_date: this.todayStr(),
      due_time: '18:00',
      estimated_hours: 1,
      target_count: null,
      requires_approval: true,
      interval_days: 1,
      weekdays: [0],
      monthly_mode: 'SPECIFIC_DATE',
      monthly_days: [1],
      recurrence_start_date: this.todayStr(),
      recurrence_end_date: '',
      comments: '',
    };
    this.requestFile = null;
  }

  submitTaskRequest(): void {
    this.clearMessages();
    if (!this.requestForm.title?.trim()) {
      this.bannerError = 'Request title is required.';
      return;
    }
    const fd = new FormData();
    fd.append('title', this.requestForm.title.trim());
    fd.append('description', this.requestForm.description || '');
    fd.append('instructions', this.requestForm.instructions || '');
    if (this.requestForm.project) fd.append('project', String(this.requestForm.project));
    fd.append('task_type', this.requestForm.task_type || 'INDIVIDUAL');
    fd.append('frequency', this.requestForm.frequency || 'ONE_TIME');
    fd.append('priority', this.requestForm.priority || 'MEDIUM');
    fd.append('requested_department', this.requestForm.requested_department || this.currentEmployeeDepartment || '');
    fd.append('start_date', this.requestForm.start_date || this.todayStr());
    fd.append('required_date', this.requestForm.required_date || this.requestForm.start_date || this.todayStr());
    if (this.requestForm.due_time) fd.append('due_time', this.requestForm.due_time);
    if (this.requestForm.estimated_hours !== null && this.requestForm.estimated_hours !== '') {
      fd.append('estimated_hours', String(this.requestForm.estimated_hours));
    }
    if (this.requestForm.target_count !== null && this.requestForm.target_count !== '') {
      fd.append('target_count', String(this.requestForm.target_count));
    }
    fd.append('requires_approval', 'true');
    if (this.requestForm.frequency !== 'ONE_TIME') {
      fd.append('interval_days', String(this.requestForm.interval_days || 1));
      fd.append('weekdays', JSON.stringify(this.requestForm.weekdays || []));
      fd.append('monthly_mode', this.requestForm.monthly_mode || 'SPECIFIC_DATE');
      fd.append('monthly_days', JSON.stringify(this.requestForm.monthly_days || []));
      fd.append('recurrence_start_date', this.requestForm.recurrence_start_date || this.requestForm.start_date || this.todayStr());
      if (this.requestForm.recurrence_end_date) {
        fd.append('recurrence_end_date', this.requestForm.recurrence_end_date);
      }
    }
    if (this.requestForm.comments) fd.append('comments', this.requestForm.comments);
    if (this.requestFile) fd.append('attachment', this.requestFile);

    this.taskService.createRequest(fd).subscribe({
      next: (res) => {
        this.bannerMessage = `Self Task Request ${res.request_code} submitted for approval.`;
        this.resetRequestForm();
        this.showRequestForm = false;
        this.loadRequests();
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.bannerError = err?.error?.detail || 'Failed to submit request.';
        this.cdr.detectChanges();
      },
    });
  }

  processTaskRequest(req: any, action: 'APPROVE' | 'REJECT'): void {
    this.taskService
      .processRequest(req.id, { action })
      .subscribe({
        next: () => {
          this.bannerMessage = `Request ${req.request_code} ${action === 'APPROVE' ? 'approved and assigned to requester' : 'rejected'}.`;
          this.loadRequests();
          this.cdr.detectChanges();
        },
        error: (err) => {
          this.bannerError = err?.error?.detail || 'Failed to process request.';
          this.cdr.detectChanges();
        },
      });
  }

  // ── Settings (Projects) ──
  openEditTaskModal(item: any): void {
    const isInstance = item && item.task !== undefined && item.task_title !== undefined;
    const taskId = isInstance ? Number(item.task) : Number(item.id);
    const initialAssignees: number[] = isInstance
      ? (item.assignments || []).map((a: any) => Number(a.employee)).filter(Boolean)
      : (item.default_assignees_detail || []).map((e: any) => Number(e.id)).filter(Boolean);
    this.editTaskForm = {
      task_id: taskId,
      instance_id: isInstance ? Number(item.id) : null,
      task_code: item.task_code || '',
      title: isInstance ? item.task_title || '' : item.title || '',
      description: item.description || item.task_description || '',
      instructions: item.instructions || '',
      priority: item.priority || 'MEDIUM',
      department: isInstance ? item.department_name || '' : item.department || '',
      project: item.project ? String(item.project) : '',
      due_date: item.due_date || '',
      due_time: (item.due_time || item.end_time || '').toString().slice(0, 5),
      estimated_hours: Number(item.estimated_hours || 1),
      is_active: item.is_active !== undefined ? Boolean(item.is_active) : true,
      assigned_by: item.assigned_by ? String(item.assigned_by) : '',
      assignee_ids: initialAssignees,
    };
    this.showEditModal = true;
    this.cdr.detectChanges();

    if (taskId) {
      this.taskService.getTaskDetail(taskId).subscribe({
        next: (detail) => {
          if (!this.showEditModal || this.editTaskForm.task_id !== taskId) return;
          this.editTaskForm.title = detail?.title ?? this.editTaskForm.title;
          this.editTaskForm.description = detail?.description ?? this.editTaskForm.description;
          this.editTaskForm.instructions = detail?.instructions ?? this.editTaskForm.instructions;
          this.editTaskForm.priority = detail?.priority ?? this.editTaskForm.priority;
          this.editTaskForm.department = detail?.department ?? this.editTaskForm.department;
          this.editTaskForm.project = detail?.project ? String(detail.project) : '';
          if (!this.editTaskForm.due_date && detail?.due_date) {
            this.editTaskForm.due_date = detail.due_date;
          }
          if (!this.editTaskForm.due_time && (detail?.end_time || detail?.recurrence?.due_time)) {
            this.editTaskForm.due_time = String(detail.end_time || detail.recurrence.due_time).slice(0, 5);
          }
          this.editTaskForm.estimated_hours = Number(detail?.estimated_hours ?? this.editTaskForm.estimated_hours);
          this.editTaskForm.is_active = detail?.is_active !== undefined ? Boolean(detail.is_active) : true;
          this.editTaskForm.assigned_by = detail?.assigned_by ? String(detail.assigned_by) : this.editTaskForm.assigned_by;
          if (!this.editTaskForm.assignee_ids.length && Array.isArray(detail?.default_assignees_detail)) {
            this.editTaskForm.assignee_ids = detail.default_assignees_detail.map((e: any) => Number(e.id)).filter(Boolean);
          }
          this.cdr.detectChanges();
        },
        error: () => {},
      });
    }
  }

  isEditAssigneeSelected(empId: number): boolean {
    return this.editTaskForm.assignee_ids.includes(Number(empId));
  }

  toggleEditAssignee(empId: number): void {
    const id = Number(empId);
    if (this.editTaskForm.assignee_ids.includes(id)) {
      this.editTaskForm.assignee_ids = this.editTaskForm.assignee_ids.filter((x) => x !== id);
    } else {
      this.editTaskForm.assignee_ids = [...this.editTaskForm.assignee_ids, id];
    }
  }

  closeEditTaskModal(): void {
    this.showEditModal = false;
    this.cdr.detectChanges();
  }

  saveTaskEdit(): void {
    if (!this.editTaskForm.task_id || !this.editTaskForm.title.trim()) {
      this.bannerError = 'Task title is required.';
      this.cdr.detectChanges();
      return;
    }
    this.savingEdit = true;
    this.bannerError = '';
    this.cdr.detectChanges();

    const payload: any = {
      title: this.editTaskForm.title.trim(),
      description: this.editTaskForm.description,
      instructions: this.editTaskForm.instructions,
      priority: this.editTaskForm.priority,
      department: this.editTaskForm.department,
      due_time: this.editTaskForm.due_time || '',
      project: this.editTaskForm.project || null,
      due_date: this.editTaskForm.due_date || null,
      estimated_hours: this.editTaskForm.estimated_hours,
      is_active: this.editTaskForm.is_active,
      assigned_by: this.editTaskForm.assigned_by ? Number(this.editTaskForm.assigned_by) : null,
      default_assignees: this.editTaskForm.assignee_ids,
    };
    if (this.editTaskForm.instance_id) {
      payload.instance_id = this.editTaskForm.instance_id;
    }

    this.taskService.updateTask(this.editTaskForm.task_id, payload).subscribe({
      next: () => {
        this.savingEdit = false;
        this.showEditModal = false;
        this.bannerMessage = 'Task updated successfully.';
        this.cdr.detectChanges();
        this.applyCurrentFilters();
        if (this.activeTab === 'all') {
          this.loadTemplates();
        }
      },
      error: (err) => {
        this.savingEdit = false;
        this.bannerError = err?.error?.detail || 'Failed to update task.';
        this.cdr.detectChanges();
      },
    });
  }

  submitProject(): void {
    if (!this.projectForm.name.trim() || !this.projectForm.code.trim()) return;
    this.taskService.createProject(this.projectForm).subscribe({
      next: () => {
        this.bannerMessage = `Project ${this.projectForm.name} added.`;
        this.projectForm = { name: '', code: '', department: '', description: '' };
        this.loadReferenceData();
      },
      error: (err) => {
        this.bannerError = err?.error?.detail || 'Failed to create project.';
        this.cdr.detectChanges();
      },
    });
  }

  statusBadgeClass(status: string): string {
    switch (status) {
      case 'COMPLETED':
      case 'APPROVED':
        return 'badge-success';
      case 'IN_PROGRESS':
      case 'ACCEPTED':
        return 'badge-info';
      case 'SUBMITTED_FOR_REVIEW':
        return 'badge-purple';
      case 'REJECTED_REWORK':
      case 'REJECTED':
      case 'CANCELLED':
        return 'badge-danger';
      case 'ON_HOLD':
        return 'badge-warning';
      default:
        return 'badge-neutral';
    }
  }

  priorityBadgeClass(priority: string): string {
    switch (priority) {
      case 'URGENT':
        return 'badge-danger';
      case 'HIGH':
        return 'badge-warning';
      case 'MEDIUM':
        return 'badge-info';
      default:
        return 'badge-neutral';
    }
  }
}
