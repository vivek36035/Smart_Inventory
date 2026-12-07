import { useEffect, useState } from 'react';
import {
  UserPlus,
  Users,
  Mail,
  Phone,
  Lock,
  User,
  CheckCircle2,
  AlertCircle,
  Search,
  Pencil,
  KeyRound,
  Eye,
  Power,
  X,
} from 'lucide-react';
import axiosInstance from '../../api/axiosInstance';
import ConfirmDialog from '../../components/ConfirmDialog';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  mobileNumber: '',
  password: '',
};

export default function StaffAccountsPage() {
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Staff details modal
  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Reset password modal
  const [resetTarget, setResetTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [resetting, setResetting] = useState(false);

  // Activate/Deactivate confirm modal
  const [statusTarget, setStatusTarget] = useState(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get('/users');
      setStaffList(data.staff || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load staff accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      if (editingId) {
        await axiosInstance.put(`/users/${editingId}`, {
          fullName: formData.fullName,
          email: formData.email,
          mobileNumber: formData.mobileNumber,
        });
        setSuccess(`Updated staff profile for ${formData.fullName}.`);
        setEditingId(null);
      } else {
        const { data } = await axiosInstance.post('/users', formData);
        setSuccess(
          `Staff account created for ${data.staff.fullName} (${data.staff.email}). They can now log in on the Login page.`
        );
      }
      setFormData(EMPTY_FORM);
      fetchStaff();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save staff account.');
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (member) => {
    setEditingId(member._id);
    setFormData({
      fullName: member.fullName || '',
      email: member.email || '',
      mobileNumber: member.mobileNumber || '',
      password: '',
    });
    setError('');
    setSuccess('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormData(EMPTY_FORM);
  };

  const handleViewDetails = async (member) => {
    setLoadingDetail(true);
    setDetailData({ staff: member, recentSales: [] });
    try {
      const { data } = await axiosInstance.get(`/users/${member._id}`);
      setDetailData({ staff: data.staff, recentSales: data.recentSales || [] });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load staff details.');
      setDetailData(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTarget) return;
    setTogglingStatus(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await axiosInstance.patch(`/users/${statusTarget._id}/status`, {
        isActive: !statusTarget.isActive,
      });
      setSuccess(data.message);
      setStatusTarget(null);
      fetchStaff();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update staff status.');
      setStatusTarget(null);
    } finally {
      setTogglingStatus(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!resetTarget) return;
    setResetting(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await axiosInstance.put(`/users/${resetTarget._id}/reset-password`, {
        newPassword,
      });
      setSuccess(data.message);
      setResetTarget(null);
      setNewPassword('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password.');
    } finally {
      setResetting(false);
    }
  };

  const filteredStaff = staffList.filter((s) => {
    const matchesSearch =
      s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (s.mobileNumber || '').includes(searchTerm);

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && s.isActive) ||
      (statusFilter === 'inactive' && !s.isActive);

    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Staff Management</h1>
        <p className="text-sm text-slate-500 mt-1">
          Create staff credentials, update profiles, activate/deactivate accounts, or reset passwords.
        </p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-start gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create / Edit Staff Form */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm h-fit">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <UserPlus className="w-5 h-5 text-indigo-600" />
              {editingId ? 'Edit Staff Account' : 'Add New Staff Member'}
            </div>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs text-slate-500 hover:text-slate-700 flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="fullName"
                  required
                  value={formData.fullName}
                  onChange={handleChange}
                  placeholder="Amit Verma"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="staff@shop.com"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Mobile Number *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  name="mobileNumber"
                  required
                  value={formData.mobileNumber}
                  onChange={handleChange}
                  placeholder="9876543211"
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {!editingId && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Initial Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    name="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Min 6 characters"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60 transition"
            >
              {submitting ? 'Saving...' : editingId ? 'Update Staff' : 'Create Staff Account'}
            </button>
          </form>
        </div>

        {/* Staff Directory */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Users className="w-5 h-5 text-indigo-600" />
              Staff Directory ({filteredStaff.length})
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative w-full sm:w-52">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search staff..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-lg border border-slate-300 text-sm bg-white"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-slate-500">Loading staff accounts...</div>
          ) : filteredStaff.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
              No staff accounts found.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                    <th className="py-3 px-3 font-semibold">Staff</th>
                    <th className="py-3 px-3 font-semibold">Mobile</th>
                    <th className="py-3 px-3 font-semibold">Sales</th>
                    <th className="py-3 px-3 font-semibold">Status</th>
                    <th className="py-3 px-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredStaff.map((member) => (
                    <tr key={member._id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{member.fullName}</div>
                        <div className="text-xs text-slate-500">{member.email}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">{member.mobileNumber || '—'}</td>
                      <td className="py-3 px-3">
                        <span className="font-semibold text-slate-900">
                          ₹{Number(member.totalSalesAmount || 0).toFixed(0)}
                        </span>
                        <span className="block text-xs text-slate-400">
                          {member.billsCount || 0} bill(s)
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            member.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {member.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleViewDetails(member)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="View Details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEdit(member)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="Edit Staff"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(member);
                              setNewPassword('');
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-amber-600"
                            title="Reset Password"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatusTarget(member)}
                            className={`p-1.5 rounded-lg transition ${
                              member.isActive
                                ? 'text-slate-500 hover:bg-red-50 hover:text-red-600'
                                : 'text-slate-500 hover:bg-emerald-50 hover:text-emerald-600'
                            }`}
                            title={member.isActive ? 'Deactivate Staff' : 'Activate Staff'}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Staff Details Modal */}
      {detailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{detailData.staff.fullName}</h3>
                <p className="text-xs text-slate-500">
                  {detailData.staff.email} • {detailData.staff.mobileNumber || 'No phone'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailData(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 my-4 bg-slate-50 p-4 rounded-xl text-sm">
              <div>
                <span className="text-xs text-slate-500">Completed Bills</span>
                <p className="font-bold text-slate-900">{detailData.staff.billsCount ?? 0}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Total Cash Sales</span>
                <p className="font-bold text-indigo-700">
                  ₹{Number(detailData.staff.totalSalesAmount || 0).toFixed(2)}
                </p>
              </div>
            </div>

            <h4 className="text-xs font-bold text-slate-600 uppercase mb-2">Recent Bills</h4>
            {loadingDetail ? (
              <p className="text-xs text-slate-500 py-4 text-center">Loading activity...</p>
            ) : detailData.recentSales.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center border border-dashed border-slate-200 rounded-xl">
                No sales recorded by this staff member yet.
              </p>
            ) : (
              <div className="space-y-2">
                {detailData.recentSales.map((s) => (
                  <div
                    key={s._id}
                    className="flex justify-between items-center p-2.5 rounded-lg bg-slate-50 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-indigo-700">
                        {s.invoiceNumber}
                      </span>
                      <span className="block text-slate-400">
                        {new Date(s.saleDate).toLocaleString()}
                      </span>
                    </div>
                    <span className="font-bold text-slate-900">
                      ₹{Number(s.finalAmount).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Reset Password Modal */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Reset Staff Password</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set a new login password for {resetTarget.fullName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  New Password (min 6 chars) *
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetTarget(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetting}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {resetting ? 'Updating...' : 'Reset Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activate / Deactivate Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.isActive ? 'Deactivate Staff Account' : 'Activate Staff Account'}
        message={
          statusTarget?.isActive
            ? `Deactivating "${statusTarget?.fullName}" will immediately block them from logging in or creating bills. Continue?`
            : `Re-activate "${statusTarget?.fullName}" so they can log in again?`
        }
        confirmText={statusTarget?.isActive ? 'Deactivate' : 'Activate'}
        loading={togglingStatus}
        onConfirm={handleToggleStatus}
        onCancel={() => setStatusTarget(null)}
      />
    </div>
  );
}
