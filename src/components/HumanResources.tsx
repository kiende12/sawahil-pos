import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Edit, Trash2, Search, Save, X, Upload, Download, Eye, Calendar, Star, FileText, AlertTriangle, CheckCircle, XCircle, ArrowLeft, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { Employee, EmployeeDocument, PerformanceReview, LeaveRecord, HumanResourcesProps } from '../types';
import { formatCurrency } from '../utils/calculations';
import { ValidationService } from '../utils/validation';
import { SupabaseService } from '../services/supabaseService';
import { AuditLogger } from '../utils/auditLogger';
import { ExcelExportService } from '../utils/excelExport';

export default function HumanResources({ currentUser, onNavigateBack }: HumanResourcesProps) {
  const [activeTab, setActiveTab] = useState<'employees' | 'documents' | 'reviews' | 'leave'>('employees');
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [performanceReviews, setPerformanceReviews] = useState<PerformanceReview[]>([]);
  const [leaveRecords, setLeaveRecords] = useState<LeaveRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [showDocumentForm, setShowDocumentForm] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [auditLogger] = useState(() => AuditLogger.getInstance());

  const [employeeForm, setEmployeeForm] = useState({
    employeeId: '',
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    position: '',
    department: 'Sales',
    salary: 0,
    hireDate: new Date().toISOString().split('T')[0],
    address: '',
    emergencyContact: {
      name: '',
      phone: '',
      relationship: ''
    },
    bankDetails: {
      bankName: '',
      accountNumber: '',
      branchCode: ''
    },
    notes: ''
  });

  const [documentForm, setDocumentForm] = useState({
    employeeId: '',
    type: 'id_copy' as EmployeeDocument['type'],
    name: '',
    file: null as File | null
  });

  const [reviewForm, setReviewForm] = useState({
    employeeId: '',
    reviewPeriod: '',
    overallRating: 3,
    strengths: [''],
    areasForImprovement: [''],
    goals: [''],
    comments: ''
  });

  const [leaveForm, setLeaveForm] = useState({
    employeeId: '',
    leaveType: 'annual' as LeaveRecord['leaveType'],
    startDate: '',
    endDate: '',
    reason: '',
    notes: ''
  });

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    loadData();
    
    // Auto-refresh every 30 seconds if online
    const interval = setInterval(() => {
      if (isOnline) {
        loadData();
      }
    }, 30000);
    
    return () => clearInterval(interval);
  }, [isOnline]);

  const loadData = async () => {
    try {
      const [employeesData, documentsData, reviewsData, leaveData] = await Promise.all([
        SupabaseService.getEmployees(),
        loadDocumentsFromSupabase(),
        SupabaseService.getPerformanceReviews(),
        SupabaseService.getLeaveRecords()
      ]);
      
      setEmployees(employeesData);
      setDocuments(documentsData);
      setPerformanceReviews(reviewsData);
      setLeaveRecords(leaveData);
      setLastSyncTime(new Date());
      
      // Save to localStorage as backup
      localStorage.setItem('employees', JSON.stringify(employeesData));
      localStorage.setItem('employeeDocuments', JSON.stringify(documentsData));
      localStorage.setItem('performanceReviews', JSON.stringify(reviewsData));
      localStorage.setItem('leaveRecords', JSON.stringify(leaveData));
    } catch (error) {
      console.error('Failed to load HR data from Supabase:', error);
      loadDataFromLocal();
    }
  };

  const loadDocumentsFromSupabase = async (): Promise<EmployeeDocument[]> => {
    try {
      // Since we don't have a direct method, we'll simulate loading documents
      // In a real implementation, you'd have a getEmployeeDocuments method
      const stored = localStorage.getItem('employeeDocuments');
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.map((doc: any) => ({
          ...doc,
          uploadedAt: new Date(doc.uploadedAt)
        }));
      }
      return [];
    } catch (error) {
      console.error('Failed to load documents from Supabase:', error);
      return [];
    }
  };

  const loadDataFromLocal = () => {
    try {
      const storedEmployees = localStorage.getItem('employees');
      if (storedEmployees) {
        const parsed = JSON.parse(storedEmployees);
        setEmployees(parsed.map((e: any) => ({
          ...e,
          hireDate: new Date(e.hireDate),
          createdAt: new Date(e.createdAt)
        })));
      }

      const storedDocuments = localStorage.getItem('employeeDocuments');
      if (storedDocuments) {
        const parsed = JSON.parse(storedDocuments);
        setDocuments(parsed.map((d: any) => ({
          ...d,
          uploadedAt: new Date(d.uploadedAt)
        })));
      }

      const storedReviews = localStorage.getItem('performanceReviews');
      if (storedReviews) {
        const parsed = JSON.parse(storedReviews);
        setPerformanceReviews(parsed.map((r: any) => ({
          ...r,
          reviewDate: new Date(r.reviewDate)
        })));
      }

      const storedLeave = localStorage.getItem('leaveRecords');
      if (storedLeave) {
        const parsed = JSON.parse(storedLeave);
        setLeaveRecords(parsed.map((l: any) => ({
          ...l,
          startDate: new Date(l.startDate),
          endDate: new Date(l.endDate),
          approvedAt: l.approvedAt ? new Date(l.approvedAt) : undefined
        })));
      }
    } catch (error) {
      console.error('Failed to load HR data from localStorage:', error);
    }
  };

  const handleManualRefresh = async () => {
    if (!isOnline) {
      alert('Cannot refresh while offline. Please check your internet connection.');
      return;
    }

    setIsLoading(true);
    try {
      await loadData();
      alert('HR data refreshed successfully!');
    } catch (error) {
      console.error('Failed to refresh HR data:', error);
      alert('Failed to refresh data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitEmployee = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validation
    const emailValidation = ValidationService.validateEmail(employeeForm.email);
    if (!emailValidation.isValid) {
      alert(emailValidation.errors.join('\n'));
      return;
    }

    const phoneValidation = ValidationService.validatePhone(employeeForm.phone);
    if (!phoneValidation.isValid) {
      alert(phoneValidation.errors.join('\n'));
      return;
    }

    const newEmployee: Employee = {
      id: editingEmployee?.id || crypto.randomUUID(),
      employeeId: employeeForm.employeeId,
      firstName: employeeForm.firstName,
      lastName: employeeForm.lastName,
      email: employeeForm.email,
      phone: employeeForm.phone,
      position: employeeForm.position,
      department: employeeForm.department,
      salary: employeeForm.salary,
      hireDate: new Date(employeeForm.hireDate),
      isActive: true,
      address: employeeForm.address,
      emergencyContact: employeeForm.emergencyContact,
      bankDetails: employeeForm.bankDetails,
      documents: editingEmployee?.documents || [],
      performanceReviews: editingEmployee?.performanceReviews || [],
      leaveRecords: editingEmployee?.leaveRecords || [],
      createdAt: editingEmployee?.createdAt || new Date(),
      notes: employeeForm.notes
    };

    try {
      if (editingEmployee) {
        await SupabaseService.updateEmployee(editingEmployee.id, newEmployee);
        
        // Log audit trail
        if (currentUser) {
          const changes = AuditLogger.compareObjects(editingEmployee, newEmployee, {
            employeeId: 'Employee ID',
            firstName: 'First Name',
            lastName: 'Last Name',
            email: 'Email',
            phone: 'Phone',
            position: 'Position',
            department: 'Department',
            salary: 'Salary',
            address: 'Address',
            notes: 'Notes'
          });

          auditLogger.logAction(
            currentUser,
            'update',
            'employee',
            newEmployee.id,
            `${newEmployee.firstName} ${newEmployee.lastName}`,
            changes
          );
        }
        
        const updatedEmployees = employees.map(e =>
          e.id === editingEmployee.id ? newEmployee : e
        );
        setEmployees(updatedEmployees);
      } else {
        const createdEmployee = await SupabaseService.createEmployee(newEmployee);
        
        // Log audit trail
        if (currentUser) {
          auditLogger.logAction(
            currentUser,
            'create',
            'employee',
            createdEmployee.id,
            `${createdEmployee.firstName} ${createdEmployee.lastName}`,
            []
          );
        }
        
        setEmployees([createdEmployee, ...employees]);
      }

      resetEmployeeForm();
      setShowEmployeeForm(false);
      alert('Employee saved successfully!');
    } catch (error) {
      console.error('Error saving employee:', error);
      alert('Failed to save employee. Please try again.');
    }
  };

  const handleDocumentUpload = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!documentForm.file || !documentForm.employeeId) {
      alert('Please select a file and employee');
      return;
    }

    try {
      // Upload document to Supabase Storage
      const documentUrl = await SupabaseService.uploadEmployeeDocument(
        documentForm.file,
        documentForm.employeeId,
        documentForm.type
      );

      const newDocument: EmployeeDocument = {
        id: crypto.randomUUID(),
        type: documentForm.type,
        name: documentForm.name || documentForm.file.name,
        url: documentUrl,
        uploadedAt: new Date(),
        uploadedBy: currentUser?.id || 'unknown'
      };

      // Save document record to Supabase
      await SupabaseService.createEmployeeDocument(documentForm.employeeId, newDocument);

      // Update local state - this was missing!
      const updatedDocuments = [newDocument, ...documents];
      setDocuments(updatedDocuments);
      localStorage.setItem('employeeDocuments', JSON.stringify(updatedDocuments));

      // Update employee's documents array
      const updatedEmployees = employees.map(emp => 
        emp.id === documentForm.employeeId 
          ? { ...emp, documents: [newDocument, ...emp.documents] }
          : emp
      );
      setEmployees(updatedEmployees);
      localStorage.setItem('employees', JSON.stringify(updatedEmployees));

      // Log audit trail
      if (currentUser) {
        const employee = employees.find(e => e.id === documentForm.employeeId);
        auditLogger.logAction(
          currentUser,
          'create',
          'employee_document',
          newDocument.id,
          `${newDocument.name} for ${employee?.firstName} ${employee?.lastName}`,
          [{
            field: 'document',
            fieldLabel: 'Document',
            oldValue: null,
            newValue: `${newDocument.type}: ${newDocument.name}`,
            changeType: 'added'
          }]
        );
      }

      resetDocumentForm();
      setShowDocumentForm(false);
      alert('Document uploaded successfully!');
    } catch (error) {
      console.error('Error uploading document:', error);
      alert('Failed to upload document. Please try again.');
    }
  };

  const resetEmployeeForm = () => {
    setEmployeeForm({
      employeeId: '',
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      position: '',
      department: 'Sales',
      salary: 0,
      hireDate: new Date().toISOString().split('T')[0],
      address: '',
      emergencyContact: {
        name: '',
        phone: '',
        relationship: ''
      },
      bankDetails: {
        bankName: '',
        accountNumber: '',
        branchCode: ''
      },
      notes: ''
    });
    setEditingEmployee(null);
  };

  const resetDocumentForm = () => {
    setDocumentForm({
      employeeId: '',
      type: 'id_copy',
      name: '',
      file: null
    });
  };

  const startEditEmployee = (employee: Employee) => {
    setEmployeeForm({
      employeeId: employee.employeeId,
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email,
      phone: employee.phone,
      position: employee.position,
      department: employee.department,
      salary: employee.salary,
      hireDate: employee.hireDate.toISOString().split('T')[0],
      address: employee.address,
      emergencyContact: employee.emergencyContact,
      bankDetails: employee.bankDetails || {
        bankName: '',
        accountNumber: '',
        branchCode: ''
      },
      notes: employee.notes || ''
    });
    setEditingEmployee(employee);
    setShowEmployeeForm(true);
  };

  const exportHRReport = async () => {
    try {
      const stats = await SupabaseService.getEmployeeStatistics();
      
      const reportData = [
        ['THREE DOTS LIQUOR STORE - HUMAN RESOURCES REPORT'],
        ['Generated On', new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString()],
        ['Total Employees', employees.length.toString()],
        ['Active Employees', employees.filter(e => e.isActive).length.toString()],
        [''],
        ['EMPLOYEE SUMMARY'],
        ['Employee ID', 'Name', 'Position', 'Department', 'Salary (KSh)', 'Hire Date', 'Status', 'Phone', 'Email'],
        ...employees.map(emp => [
          emp.employeeId,
          `${emp.firstName} ${emp.lastName}`,
          emp.position,
          emp.department,
          emp.salary.toFixed(2),
          emp.hireDate.toLocaleDateString(),
          emp.isActive ? 'Active' : 'Inactive',
          emp.phone,
          emp.email
        ]),
        [''],
        ['DEPARTMENT BREAKDOWN'],
        ['Department', 'Employee Count'],
        ...Object.entries(stats.departmentBreakdown || {}).map(([dept, count]) => [dept, count.toString()]),
        [''],
        ['STATISTICS'],
        ['Metric', 'Value'],
        ['Total Employees', stats.totalEmployees?.toString() || '0'],
        ['Active Employees', stats.activeEmployees?.toString() || '0'],
        ['Average Salary (KSh)', stats.averageSalary?.toFixed(2) || '0'],
        ['Pending Leave Requests', stats.pendingLeaveRequests?.toString() || '0'],
        ['Average Performance Rating', stats.averagePerformanceRating?.toFixed(1) || '0']
      ];

      ExcelExportService.downloadExcel(reportData, `hr_report_${new Date().toISOString().split('T')[0]}`);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export HR report. Please try again.');
    }
  };

  const filteredEmployees = employees.filter(emp =>
    emp.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.employeeId.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    emp.position.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getEmployeeDocuments = (employeeId: string) => {
    return documents.filter(doc => doc.id.includes(employeeId) || 
      employees.find(e => e.id === employeeId)?.documents.some(d => d.id === doc.id));
  };

  const getEmployeeReviews = (employeeId: string) => {
    return performanceReviews.filter(review => review.employeeId === employeeId);
  };

  const getEmployeeLeave = (employeeId: string) => {
    return leaveRecords.filter(leave => leave.employeeId === employeeId);
  };

  return (
    <div className="space-y-6">
      {/* Back Navigation */}
      {onNavigateBack && (
        <button
          onClick={onNavigateBack}
          className="flex items-center text-blue-600 hover:text-blue-800 transition-colors mb-4"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Apps
        </button>
      )}

      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Human Resources</h1>
            <p className="text-indigo-100">Manage employees and HR operations</p>
            <div className="flex items-center mt-2 space-x-2">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-green-300" />
              ) : (
                <WifiOff className="w-4 h-4 text-red-300" />
              )}
              <span className="text-indigo-100 text-sm">
                {isOnline ? 'Online' : 'Offline'} • 
                {lastSyncTime ? ` Last sync: ${lastSyncTime.toLocaleTimeString()}` : ' Not synced'}
              </span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold">{employees.filter(e => e.isActive).length}</div>
            <div className="text-indigo-100 text-sm">Active Employees</div>
            <div className="text-indigo-200 text-xs">{employees.length} total</div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        {/* Tab Navigation */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex space-x-1">
            <button
              onClick={() => setActiveTab('employees')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'employees'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Users className="w-4 h-4 mr-2" />
              Employees ({employees.length})
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'documents'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <FileText className="w-4 h-4 mr-2" />
              Documents ({documents.length})
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'reviews'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Star className="w-4 h-4 mr-2" />
              Reviews ({performanceReviews.length})
            </button>
            <button
              onClick={() => setActiveTab('leave')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors flex items-center ${
                activeTab === 'leave'
                  ? 'bg-indigo-100 text-indigo-700'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Calendar className="w-4 h-4 mr-2" />
              Leave ({leaveRecords.filter(l => l.status === 'pending').length} pending)
            </button>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleManualRefresh}
              disabled={isLoading || !isOnline}
              className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Syncing...' : 'Refresh'}
            </button>
            <button
              onClick={exportHRReport}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors flex items-center"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </button>
            {activeTab === 'employees' && (
              <button
                onClick={() => setShowEmployeeForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add Employee
              </button>
            )}
            {activeTab === 'documents' && (
              <button
                onClick={() => setShowDocumentForm(true)}
                className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center"
              >
                <Upload className="w-4 h-4 mr-2" />
                Upload Document
              </button>
            )}
          </div>
        </div>

        {/* Sync Status Alert */}
        {!isOnline && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
            <div className="flex items-center">
              <WifiOff className="w-5 h-5 text-yellow-600 mr-2" />
              <div>
                <h4 className="font-medium text-yellow-800">Offline Mode</h4>
                <p className="text-sm text-yellow-700">
                  HR data will sync automatically when connection is restored.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        {/* Employees Tab */}
        {activeTab === 'employees' && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Position
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Department
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Salary
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Hire Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredEmployees.map((employee) => (
                  <tr key={employee.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {employee.firstName} {employee.lastName}
                        </div>
                        <div className="text-sm text-gray-500">ID: {employee.employeeId}</div>
                        <div className="text-sm text-gray-500">{employee.email}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {employee.position}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {employee.department}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {formatCurrency(employee.salary)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {employee.hireDate.toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        employee.isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {employee.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex space-x-2">
                        <button
                          onClick={() => setSelectedEmployee(employee)}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => startEditEmployee(employee)}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredEmployees.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No employees found.</p>
              </div>
            )}
          </div>
        )}

        {/* Documents Tab */}
        {activeTab === 'documents' && (
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Employee Documents</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {documents.map((document) => {
                const employee = employees.find(e => e.id === document.id.split('-')[0] || 
                  e.documents.some(d => d.id === document.id));
                
                return (
                  <div key={document.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <FileText className="w-6 h-6 text-blue-600" />
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                        document.type === 'id_copy' ? 'bg-blue-100 text-blue-800' :
                        document.type === 'contract' ? 'bg-green-100 text-green-800' :
                        document.type === 'certificate' ? 'bg-purple-100 text-purple-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {document.type.replace('_', ' ')}
                      </span>
                    </div>
                    <h4 className="font-medium text-gray-900 mb-1">{document.name}</h4>
                    <p className="text-sm text-gray-600 mb-2">
                      {employee ? `${employee.firstName} ${employee.lastName}` : 'Unknown Employee'}
                    </p>
                    <p className="text-xs text-gray-500">
                      Uploaded: {document.uploadedAt.toLocaleDateString()}
                    </p>
                    <button
                      onClick={() => window.open(document.url, '_blank')}
                      className="mt-2 w-full bg-blue-600 text-white py-1 px-3 rounded text-sm hover:bg-blue-700 transition-colors"
                    >
                      View Document
                    </button>
                  </div>
                );
              })}
            </div>

            {documents.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No documents uploaded yet.</p>
              </div>
            )}
          </div>
        )}

        {/* Performance Reviews Tab */}
        {activeTab === 'reviews' && (
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Performance Reviews</h3>
            <div className="space-y-4">
              {performanceReviews.map((review) => {
                const employee = employees.find(e => e.id === review.employeeId);
                
                return (
                  <div key={review.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {employee ? `${employee.firstName} ${employee.lastName}` : 'Unknown Employee'}
                        </h4>
                        <p className="text-sm text-gray-600">{review.reviewPeriod}</p>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < review.overallRating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                              }`}
                            />
                          ))}
                          <span className="ml-2 text-sm font-medium">{review.overallRating}/5</span>
                        </div>
                        <p className="text-xs text-gray-500">{review.reviewDate.toLocaleDateString()}</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700">{review.comments}</p>
                  </div>
                );
              })}
            </div>

            {performanceReviews.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Star className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No performance reviews found.</p>
              </div>
            )}
          </div>
        )}

        {/* Leave Records Tab */}
        {activeTab === 'leave' && (
          <div>
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Leave Management</h3>
            <div className="space-y-4">
              {leaveRecords.map((leave) => {
                const employee = employees.find(e => e.id === leave.employeeId);
                
                return (
                  <div key={leave.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <h4 className="font-medium text-gray-900">
                          {employee ? `${employee.firstName} ${employee.lastName}` : 'Unknown Employee'}
                        </h4>
                        <p className="text-sm text-gray-600 capitalize">{leave.leaveType} Leave</p>
                        <p className="text-sm text-gray-500">
                          {leave.startDate.toLocaleDateString()} - {leave.endDate.toLocaleDateString()} ({leave.days} days)
                        </p>
                      </div>
                      <div className="text-right">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          leave.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                          leave.status === 'approved' ? 'bg-green-100 text-green-800' :
                          leave.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {leave.status}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-700 mb-2">Reason: {leave.reason}</p>
                    {leave.status === 'pending' && currentUser?.role === 'admin' && (
                      <div className="flex space-x-2">
                        <button
                          onClick={async () => {
                            try {
                              await SupabaseService.updateLeaveRecord(leave.id, {
                                status: 'approved',
                                approvedBy: currentUser.id,
                                approvedAt: new Date()
                              });
                              await loadData();
                              alert('Leave request approved!');
                            } catch (error) {
                              console.error('Error approving leave:', error);
                              alert('Failed to approve leave request.');
                            }
                          }}
                          className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700 transition-colors flex items-center"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Approve
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              await SupabaseService.updateLeaveRecord(leave.id, {
                                status: 'rejected',
                                approvedBy: currentUser.id,
                                approvedAt: new Date()
                              });
                              await loadData();
                              alert('Leave request rejected!');
                            } catch (error) {
                              console.error('Error rejecting leave:', error);
                              alert('Failed to reject leave request.');
                            }
                          }}
                          className="bg-red-600 text-white px-3 py-1 rounded text-sm hover:bg-red-700 transition-colors flex items-center"
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {leaveRecords.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No leave records found.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Add/Edit Employee Modal */}
      {showEmployeeForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
              </h3>
              <button
                onClick={() => {
                  setShowEmployeeForm(false);
                  resetEmployeeForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleSubmitEmployee} className="space-y-6">
              {/* Basic Information */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Basic Information</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Employee ID *
                    </label>
                    <input
                      type="text"
                      required
                      value={employeeForm.employeeId}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, employeeId: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      First Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={employeeForm.firstName}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, firstName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Last Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={employeeForm.lastName}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, lastName: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={employeeForm.email}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, email: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={employeeForm.phone}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, phone: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Position *
                    </label>
                    <input
                      type="text"
                      required
                      value={employeeForm.position}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, position: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Department *
                    </label>
                    <select
                      value={employeeForm.department}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, department: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      <option value="Sales">Sales</option>
                      <option value="Management">Management</option>
                      <option value="Administration">Administration</option>
                      <option value="Security">Security</option>
                      <option value="Maintenance">Maintenance</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Salary (KSh) *
                    </label>
                    <input
                      type="number"
                      required
                      value={employeeForm.salary}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, salary: parseFloat(e.target.value) || 0 })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      min="0"
                      step="100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Hire Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={employeeForm.hireDate}
                      onChange={(e) => setEmployeeForm({ ...employeeForm, hireDate: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Address */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Address</h4>
                <textarea
                  required
                  value={employeeForm.address}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Full address..."
                />
              </div>

              {/* Emergency Contact */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Emergency Contact</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={employeeForm.emergencyContact.name}
                      onChange={(e) => setEmployeeForm({
                        ...employeeForm,
                        emergencyContact: { ...employeeForm.emergencyContact, name: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      value={employeeForm.emergencyContact.phone}
                      onChange={(e) => setEmployeeForm({
                        ...employeeForm,
                        emergencyContact: { ...employeeForm.emergencyContact, phone: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Relationship *
                    </label>
                    <input
                      type="text"
                      required
                      value={employeeForm.emergencyContact.relationship}
                      onChange={(e) => setEmployeeForm({
                        ...employeeForm,
                        emergencyContact: { ...employeeForm.emergencyContact, relationship: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="e.g., Spouse, Parent, Sibling"
                    />
                  </div>
                </div>
              </div>

              {/* Bank Details */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4">Bank Details (Optional)</h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={employeeForm.bankDetails.bankName}
                      onChange={(e) => setEmployeeForm({
                        ...employeeForm,
                        bankDetails: { ...employeeForm.bankDetails, bankName: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Account Number
                    </label>
                    <input
                      type="text"
                      value={employeeForm.bankDetails.accountNumber}
                      onChange={(e) => setEmployeeForm({
                        ...employeeForm,
                        bankDetails: { ...employeeForm.bankDetails, accountNumber: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Branch Code
                    </label>
                    <input
                      type="text"
                      value={employeeForm.bankDetails.branchCode}
                      onChange={(e) => setEmployeeForm({
                        ...employeeForm,
                        bankDetails: { ...employeeForm.bankDetails, branchCode: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={employeeForm.notes}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={3}
                  placeholder="Additional notes about this employee..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowEmployeeForm(false);
                    resetEmployeeForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center"
                >
                  <Save className="w-4 h-4 mr-2" />
                  {editingEmployee ? 'Update Employee' : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Document Modal */}
      {showDocumentForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">Upload Employee Document</h3>
              <button
                onClick={() => {
                  setShowDocumentForm(false);
                  resetDocumentForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleDocumentUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Employee *
                </label>
                <select
                  value={documentForm.employeeId}
                  onChange={(e) => setDocumentForm({ ...documentForm, employeeId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="">Select Employee</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Type *
                </label>
                <select
                  value={documentForm.type}
                  onChange={(e) => setDocumentForm({ ...documentForm, type: e.target.value as EmployeeDocument['type'] })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  required
                >
                  <option value="id_copy">ID Copy</option>
                  <option value="contract">Contract</option>
                  <option value="certificate">Certificate</option>
                  <option value="photo">Photo</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Document Name
                </label>
                <input
                  type="text"
                  value={documentForm.name}
                  onChange={(e) => setDocumentForm({ ...documentForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Optional: Custom name for the document"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  File *
                </label>
                <input
                  type="file"
                  onChange={(e) => setDocumentForm({ ...documentForm, file: e.target.files?.[0] || null })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Supported formats: PDF, DOC, DOCX, JPG, PNG
                </p>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowDocumentForm(false);
                    resetDocumentForm();
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors flex items-center"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Employee Details Modal */}
      {selectedEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl w-full max-h-screen overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-800">
                {selectedEmployee.firstName} {selectedEmployee.lastName}
              </h3>
              <button
                onClick={() => setSelectedEmployee(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Employee Information */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Employee Information</h4>
                  <div className="space-y-2 text-sm">
                    <div><span className="font-medium">ID:</span> {selectedEmployee.employeeId}</div>
                    <div><span className="font-medium">Position:</span> {selectedEmployee.position}</div>
                    <div><span className="font-medium">Department:</span> {selectedEmployee.department}</div>
                    <div><span className="font-medium">Salary:</span> {formatCurrency(selectedEmployee.salary)}</div>
                    <div><span className="font-medium">Hire Date:</span> {selectedEmployee.hireDate.toLocaleDateString()}</div>
                    <div><span className="font-medium">Email:</span> {selectedEmployee.email}</div>
                    <div><span className="font-medium">Phone:</span> {selectedEmployee.phone}</div>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Emergency Contact</h4>
                  <div className="space-y-1 text-sm">
                    <div><span className="font-medium">Name:</span> {selectedEmployee.emergencyContact.name}</div>
                    <div><span className="font-medium">Phone:</span> {selectedEmployee.emergencyContact.phone}</div>
                    <div><span className="font-medium">Relationship:</span> {selectedEmployee.emergencyContact.relationship}</div>
                  </div>
                </div>

                {selectedEmployee.bankDetails && (
                  <div>
                    <h4 className="font-semibold text-gray-800 mb-2">Bank Details</h4>
                    <div className="space-y-1 text-sm">
                      <div><span className="font-medium">Bank:</span> {selectedEmployee.bankDetails.bankName}</div>
                      <div><span className="font-medium">Account:</span> {selectedEmployee.bankDetails.accountNumber}</div>
                      <div><span className="font-medium">Branch:</span> {selectedEmployee.bankDetails.branchCode}</div>
                    </div>
                  </div>
                )}
              </div>

              {/* Documents and Records */}
              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Documents ({getEmployeeDocuments(selectedEmployee.id).length})</h4>
                  <div className="space-y-2">
                    {getEmployeeDocuments(selectedEmployee.id).slice(0, 3).map(doc => (
                      <div key={doc.id} className="flex items-center justify-between text-sm border border-gray-200 rounded p-2">
                        <span>{doc.name}</span>
                        <button
                          onClick={() => window.open(doc.url, '_blank')}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          View
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Performance Reviews ({getEmployeeReviews(selectedEmployee.id).length})</h4>
                  <div className="space-y-2">
                    {getEmployeeReviews(selectedEmployee.id).slice(0, 3).map(review => (
                      <div key={review.id} className="text-sm border border-gray-200 rounded p-2">
                        <div className="flex items-center justify-between">
                          <span>{review.reviewPeriod}</span>
                          <div className="flex items-center">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3 h-3 ${
                                  i < review.overallRating ? 'text-yellow-400 fill-current' : 'text-gray-300'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Leave Records ({getEmployeeLeave(selectedEmployee.id).length})</h4>
                  <div className="space-y-2">
                    {getEmployeeLeave(selectedEmployee.id).slice(0, 3).map(leave => (
                      <div key={leave.id} className="text-sm border border-gray-200 rounded p-2">
                        <div className="flex items-center justify-between">
                          <span className="capitalize">{leave.leaveType} - {leave.days} days</span>
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            leave.status === 'approved' ? 'bg-green-100 text-green-800' :
                            leave.status === 'rejected' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {leave.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}