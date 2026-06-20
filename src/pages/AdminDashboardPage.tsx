/**
 * Admin Dashboard Page
 * Comprehensive admin panel with mobile-first responsive design
 * Tabs: Overview, Users, Farmers, Products, Orders, Categories
 */

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { ScrollReveal } from '@/components/ui/motion';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  BarChart3,
  Users,
  Sprout,
  Package,
  ShoppingCart,
  Tags,
  IndianRupee,
  Search,
  ChevronLeft,
  ChevronRight,
  Shield,
  ShieldCheck,
  ShieldOff,
  UserCheck,
  UserX,
  Star,
  Eye,
  Trash2,
  CheckCircle2,
  XCircle,
  Clock,
  Truck,
  RefreshCw,
  Plus,
  Edit,
  ToggleLeft,
  TrendingUp,
  Activity,
  FileText,
  Camera,
  MapPin,
  AlertCircle,
  Loader2,
  ImageIcon,
  Leaf,
  Apple,
  Milk,
  Wheat,
} from 'lucide-react';
import {
  getAdminDashboard,
  getUsers,
  updateUserRole,
  updateUserStatus,
  getFarmers,
  updateFarmerVerification,
  updateFarmerStatus,
  getFarmerDocuments,
  verifyFarmerDocument,
  acceptAllFarmerDocuments,
  rejectAllFarmerDocuments,
  getAdminProducts,
  updateProductStatus,
  updateProductFeatured,
  deleteAdminProduct,
  getAdminOrders,
  updateAdminOrderStatus,
  getAdminCategories,
  createCategory,
  updateCategory,
  deleteAdminCategory,
  type AdminDashboardStats,
  type AdminUser,
  type AdminFarmer,
  type AdminProduct,
  type AdminOrder,
  type AdminCategory,
  type FarmerDocEntry,
  type FarmerDocuments,
} from '@/services/admin';

const categoryIconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Leaf: Leaf,
  Apple: Apple,
  Milk: Milk,
  Wheat: Wheat,
};

const renderCategoryIcon = (iconName?: string | null) => {
  if (!iconName) return <Tags className="h-4 w-4 text-muted-foreground" />;
  const LucideIcon = categoryIconMap[iconName];
  if (LucideIcon) {
    return <LucideIcon className="h-4 w-4 text-primary" />;
  }
  return <span className="text-lg">{iconName}</span>;
};

// ============================================
// OVERVIEW TAB
// ============================================

function OverviewTab({ stats, recentUsers, recentOrders }: {
  stats: AdminDashboardStats['stats'] | null;
  recentUsers: AdminUser[];
  recentOrders: AdminOrder[];
}) {
  if (!stats) return null;

  const statCards = [
    { label: 'Total Users', value: stats.users.total, icon: Users, color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30' },
    { label: 'Farmers', value: stats.farmers.total, icon: Sprout, color: 'text-green-600 bg-green-100 dark:bg-green-900/30' },
    { label: 'Products', value: stats.products.total, icon: Package, color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30' },
    { label: 'Orders', value: stats.orders.total, icon: ShoppingCart, color: 'text-orange-600 bg-orange-100 dark:bg-orange-900/30' },
    { label: 'Revenue', value: `₹${stats.revenue.total.toLocaleString()}`, icon: IndianRupee, color: 'text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30' },
    { label: 'Categories', value: stats.categories.total, icon: Tags, color: 'text-pink-600 bg-pink-100 dark:bg-pink-900/30' },
  ];

  return (
    <div className="space-y-4">
      {/* Stat Cards - 2 columns on mobile, 3 on tablet, 6 on desktop */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
        {statCards.map((s, i) => (
          <ScrollReveal key={s.label} delay={i * 0.05}>
            <Card className="p-3 sm:p-4">
              <div className="flex items-center gap-2 mb-1">
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center ${s.color}`}>
                  <s.icon className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
              </div>
              <div className="text-lg sm:text-xl font-bold">{s.value}</div>
              <div className="text-xs text-muted-foreground truncate">{s.label}</div>
            </Card>
          </ScrollReveal>
        ))}
      </div>

      {/* Quick Stats Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <Card className="p-3">
          <h4 className="text-xs font-medium text-muted-foreground mb-2">User Breakdown</h4>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span>Customers</span><span className="font-medium">{stats.users.customers}</span></div>
            <div className="flex justify-between"><span>Farmers</span><span className="font-medium">{stats.users.farmers}</span></div>
            <div className="flex justify-between"><span>Admins</span><span className="font-medium">{stats.users.admins}</span></div>
          </div>
        </Card>
        <Card className="p-3">
          <h4 className="text-xs font-medium text-muted-foreground mb-2">Farmer Status</h4>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span>Verified</span><Badge variant="default" className="text-xs">{stats.farmers.verified}</Badge></div>
            <div className="flex justify-between"><span>Pending</span><Badge variant="secondary" className="text-xs">{stats.farmers.pending}</Badge></div>
          </div>
        </Card>
        <Card className="p-3">
          <h4 className="text-xs font-medium text-muted-foreground mb-2">Product Status</h4>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span>Active</span><Badge variant="default" className="text-xs">{stats.products.active}</Badge></div>
            <div className="flex justify-between"><span>Pending</span><Badge variant="secondary" className="text-xs">{stats.products.pending}</Badge></div>
            <div className="flex justify-between"><span>Featured</span><Badge variant="outline" className="text-xs">{stats.products.featured}</Badge></div>
          </div>
        </Card>
        <Card className="p-3">
          <h4 className="text-xs font-medium text-muted-foreground mb-2">Order Status</h4>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between"><span>Pending</span><Badge variant="secondary" className="text-xs">{stats.orders.pending}</Badge></div>
            <div className="flex justify-between"><span>Delivered</span><Badge variant="default" className="text-xs">{stats.orders.delivered}</Badge></div>
            <div className="flex justify-between"><span>Cancelled</span><Badge variant="destructive" className="text-xs">{stats.orders.cancelled}</Badge></div>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {/* Recent Users */}
        <Card className="p-3 sm:p-4">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <Users className="h-4 w-4" /> Recent Users
          </h3>
          <div className="space-y-2">
            {recentUsers.slice(0, 5).map((u) => (
              <div key={u.id} className="flex items-center gap-2 text-sm">
                <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center text-xs font-medium shrink-0">
                  {(u.username || u.email)?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="truncate font-medium">{u.username || u.email}</div>
                  <div className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</div>
                </div>
                <RoleBadge role={u.role} />
              </div>
            ))}
          </div>
        </Card>

        {/* Recent Orders */}
        <Card className="p-3 sm:p-4">
          <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
            <ShoppingCart className="h-4 w-4" /> Recent Orders
          </h3>
          <div className="space-y-2">
            {recentOrders.slice(0, 5).map((o) => (
              <div key={o.id} className="flex items-center gap-2 text-sm">
                <div className="flex-1 min-w-0">
                  <div className="truncate font-medium">{o.order_number}</div>
                  <div className="text-xs text-muted-foreground">₹{o.total_amount}</div>
                </div>
                <OrderStatusBadge status={o.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ============================================
// USERS TAB
// ============================================

function UsersTab() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [roleDialog, setRoleDialog] = useState<{ open: boolean; user?: AdminUser; newRole?: string }>({ open: false });
  const { toast } = useToast();

  const fetchUsers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (roleFilter !== 'all') params.role = roleFilter;
      const result = await getUsers(params);
      setUsers(result.users);
      setPagination(result.pagination);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch users', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, toast]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const handleToggleStatus = async (user: AdminUser) => {
    try {
      await updateUserStatus(user.id, !user.is_active);
      toast({ title: 'Success', description: `User ${!user.is_active ? 'activated' : 'deactivated'}` });
      fetchUsers(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    }
  };

  const handleRoleChange = async () => {
    if (!roleDialog.user || !roleDialog.newRole) return;
    try {
      await updateUserRole(roleDialog.user.id, roleDialog.newRole);
      toast({ title: 'Success', description: `Role updated to ${roleDialog.newRole}` });
      setRoleDialog({ open: false });
      fetchUsers(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to update role', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search email, name, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <Select value={roleFilter} onValueChange={setRoleFilter}>
          <SelectTrigger className="w-full sm:w-36 h-9 text-sm">
            <SelectValue placeholder="Role" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Roles</SelectItem>
            <SelectItem value="customer">Customer</SelectItem>
            <SelectItem value="farmer">Farmer</SelectItem>
            <SelectItem value="admin">Admin</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Users List (Card-based for mobile) */}
      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : users.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No users found</div>
      ) : (
        <div className="space-y-2">
          {users.map((user) => (
            <Card key={user.id} className="p-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center text-sm font-medium shrink-0">
                  {(user.username || user.email)?.[0]?.toUpperCase() || '?'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm truncate">{user.username || 'No username'}</span>
                    <RoleBadge role={user.role} />
                    {!user.is_active && <Badge variant="destructive" className="text-[10px] px-1.5">Inactive</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground truncate mt-0.5">{user.email}</div>
                  {user.phone && <div className="text-xs text-muted-foreground">{user.phone}</div>}
                  <div className="text-xs text-muted-foreground mt-1">
                    Joined {new Date(user.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs px-2"
                    onClick={() => setRoleDialog({ open: true, user, newRole: user.role })}
                  >
                    <Shield className="h-3 w-3 mr-1" />
                    Role
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <Switch
                      checked={user.is_active}
                      onCheckedChange={() => handleToggleStatus(user)}
                      className="scale-75"
                    />
                    <span className="text-[10px] text-muted-foreground">{user.is_active ? 'Active' : 'Off'}</span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      <PaginationControls
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        onPageChange={(p) => fetchUsers(p)}
      />

      {/* Role Dialog */}
      <Dialog open={roleDialog.open} onOpenChange={(open) => setRoleDialog({ ...roleDialog, open })}>
        <DialogContent className="max-w-[90vw] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Change User Role</DialogTitle>
            <DialogDescription className="text-sm">
              Update role for {roleDialog.user?.username || roleDialog.user?.email}
            </DialogDescription>
          </DialogHeader>
          <Select value={roleDialog.newRole} onValueChange={(v) => setRoleDialog({ ...roleDialog, newRole: v })}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="customer">Customer</SelectItem>
              <SelectItem value="farmer">Farmer</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setRoleDialog({ open: false })}>Cancel</Button>
            <Button size="sm" onClick={handleRoleChange}>Update Role</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// FARMERS TAB (with Document Verification)
// ============================================

function FarmersTab() {
  const [farmers, setFarmers] = useState<AdminFarmer[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  // Document verification dialog state
  const [docsDialog, setDocsDialog] = useState<{
    open: boolean;
    farmerId?: string;
    farmerName?: string;
    documents?: FarmerDocuments;
    hasLocation?: boolean;
    isVerified?: boolean;
    loading?: boolean;
  }>({ open: false });
  const [rejectDialog, setRejectDialog] = useState<{
    open: boolean;
    docType?: 'aadhar' | 'pan' | 'photo';
    farmerId?: string;
    reason: string;
    isAll?: boolean;
  }>({ open: false, reason: '' });
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const fetchFarmers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (verifiedFilter !== 'all') params.is_verified = verifiedFilter;
      const result = await getFarmers(params);
      setFarmers(result.farmers);
      setPagination(result.pagination);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch farmers', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [search, verifiedFilter, toast]);

  useEffect(() => { fetchFarmers(); }, [fetchFarmers]);

  const handleToggleStatus = async (farmer: AdminFarmer) => {
    try {
      await updateFarmerStatus(farmer.id, !farmer.is_active);
      toast({ title: 'Success', description: `Farmer ${!farmer.is_active ? 'activated' : 'deactivated'}` });
      fetchFarmers(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    }
  };

  const openDocsDialog = async (farmer: AdminFarmer) => {
    setDocsDialog({ open: true, farmerId: farmer.id, farmerName: farmer.farm_name, loading: true });
    try {
      const result = await getFarmerDocuments(farmer.id);
      setDocsDialog({
        open: true,
        farmerId: farmer.id,
        farmerName: farmer.farm_name,
        documents: result.documents,
        hasLocation: result.has_location,
        isVerified: result.farmer.is_verified,
        loading: false,
      });
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch documents', variant: 'destructive' });
      setDocsDialog({ open: false });
    }
  };

  const handleVerifyDoc = async (action: 'approve' | 'reject', docType?: 'aadhar' | 'pan' | 'photo', reason?: string) => {
    if (!docsDialog.farmerId || !docType) return;
    setActionLoading(`${docType}-${action}`);
    try {
      const result = await verifyFarmerDocument(docsDialog.farmerId, docType, action, reason);
      setDocsDialog((prev) => ({
        ...prev,
        documents: result.verification_documents,
        isVerified: result.is_verified,
      }));
      toast({
        title: 'Success',
        description: `${docType.charAt(0).toUpperCase() + docType.slice(1)} ${action === 'approve' ? 'approved' : 'rejected'}`,
      });
      fetchFarmers(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to update document', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleAcceptAll = async () => {
    if (!docsDialog.farmerId) return;
    setActionLoading('accept-all');
    try {
      const result = await acceptAllFarmerDocuments(docsDialog.farmerId);
      setDocsDialog((prev) => ({
        ...prev,
        documents: result.verification_documents,
        isVerified: result.is_verified,
      }));
      toast({ title: 'Success', description: 'All documents approved! Farmer is now verified.' });
      fetchFarmers(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to accept documents', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectAll = async () => {
    if (!docsDialog.farmerId || !rejectDialog.reason.trim()) return;
    setActionLoading('reject-all');
    try {
      const result = await rejectAllFarmerDocuments(docsDialog.farmerId, rejectDialog.reason);
      setDocsDialog((prev) => ({
        ...prev,
        documents: result.verification_documents,
        isVerified: result.is_verified,
      }));
      setRejectDialog({ open: false, reason: '' });
      toast({ title: 'Success', description: 'All documents rejected.' });
      fetchFarmers(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to reject documents', variant: 'destructive' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectSingle = async () => {
    if (!rejectDialog.farmerId || !rejectDialog.docType || !rejectDialog.reason.trim()) return;
    await handleVerifyDoc('reject', rejectDialog.docType, rejectDialog.reason);
    setRejectDialog({ open: false, reason: '' });
  };

  // Doc status badge helper
  const docStatusBadge = (doc?: FarmerDocEntry) => {
    if (!doc?.url) return <Badge variant="outline" className="text-[10px] px-1.5">Missing</Badge>;
    const statusConfig = {
      pending: { label: 'Pending', className: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' },
      approved: { label: 'Approved', className: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' },
      rejected: { label: 'Rejected', className: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' },
    };
    const c = statusConfig[doc.status];
    return <Badge className={`text-[10px] px-1.5 ${c.className}`}>{c.label}</Badge>;
  };

  // Count pending documents
  const getPendingDocCount = (farmer: AdminFarmer) => {
    const docs = (farmer as any).verification_documents as FarmerDocuments | null;
    if (!docs) return 0;
    let count = 0;
    for (const t of ['aadhar', 'pan', 'photo'] as const) {
      if (docs[t]?.status === 'pending') count++;
    }
    return count;
  };

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search farm name, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <Select value={verifiedFilter} onValueChange={setVerifiedFilter}>
          <SelectTrigger className="w-full sm:w-40 h-9 text-sm">
            <SelectValue placeholder="Verification" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="true">Verified</SelectItem>
            <SelectItem value="false">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Farmers List */}
      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : farmers.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No farmers found</div>
      ) : (
        <div className="space-y-2">
          {farmers.map((farmer) => (
            <Card key={farmer.id} className="p-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                  <Sprout className="h-4 w-4 text-green-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm truncate">{farmer.farm_name}</span>
                    {farmer.is_verified ? (
                      <Badge variant="default" className="text-[10px] px-1.5">
                        <ShieldCheck className="h-2.5 w-2.5 mr-0.5" /> Verified
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[10px] px-1.5">
                        <Clock className="h-2.5 w-2.5 mr-0.5" /> Pending
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {farmer.profile?.email || 'No email'} {farmer.city && `• ${farmer.city}`}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-0.5">
                      <Star className="h-3 w-3 text-yellow-500" /> {farmer.avg_rating || 0}
                    </span>
                    <span>{farmer.total_orders || 0} orders</span>
                    {farmer.is_organic && <Badge variant="outline" className="text-[10px] px-1">Organic</Badge>}
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="default"
                    className="h-7 text-xs px-2"
                    onClick={() => openDocsDialog(farmer)}
                  >
                    <FileText className="h-3 w-3 mr-1" /> Documents
                  </Button>
                  <div className="flex items-center gap-1.5">
                    <Switch
                      checked={farmer.is_active}
                      onCheckedChange={() => handleToggleStatus(farmer)}
                      className="scale-75"
                    />
                    <span className="text-[10px] text-muted-foreground">{farmer.is_active ? 'Active' : 'Off'}</span>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PaginationControls
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        onPageChange={(p) => fetchFarmers(p)}
      />

      {/* ============================================
          DOCUMENT VERIFICATION DIALOG
          ============================================ */}
      <Dialog open={docsDialog.open} onOpenChange={(open) => { if (!open) setDocsDialog({ open: false }); }}>
        <DialogContent className="max-w-[95vw] sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-sm sm:text-base flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              Document Verification — {docsDialog.farmerName}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Review and verify each document individually, or use bulk actions.
            </DialogDescription>
          </DialogHeader>

          {docsDialog.loading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-4">
              {/* Overall Status */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50">
                <span className="text-xs font-medium">Verification Status</span>
                {docsDialog.isVerified ? (
                  <Badge className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 text-xs">
                    <ShieldCheck className="h-3 w-3 mr-1" /> Fully Verified
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="text-xs">
                    <Clock className="h-3 w-3 mr-1" /> Not Verified
                  </Badge>
                )}
              </div>

              {/* Location Status */}
              <div className="flex items-center gap-2 px-2 text-xs">
                <MapPin className="h-3.5 w-3.5 text-green-600" />
                <span>Location: {docsDialog.hasLocation
                  ? <span className="text-green-600 font-medium">Set</span>
                  : <span className="text-red-600 font-medium">Not set</span>
                }</span>
              </div>

              {/* Document Cards */}
              {(['aadhar', 'pan', 'photo'] as const).map((docType) => {
                const doc = docsDialog.documents?.[docType];
                const icon = docType === 'photo' ? Camera : FileText;
                const Icon = icon;
                const label = docType === 'aadhar' ? 'Aadhar Card' : docType === 'pan' ? 'PAN Card' : 'Live Photo';

                return (
                  <Card key={docType} className="p-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-primary" />
                        <span className="font-medium text-sm">{label}</span>
                      </div>
                      {docStatusBadge(doc)}
                    </div>

                    {doc?.url ? (
                      <div className="space-y-2">
                        {/* Document preview */}
                        <div
                          className={`relative ${docType === 'photo' ? 'w-32 h-32 mx-auto' : 'w-full aspect-[3/2]'} rounded-lg overflow-hidden bg-muted cursor-pointer`}
                          onClick={() => setPreviewUrl(doc.url)}
                        >
                          <img
                            src={doc.url}
                            alt={label}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/0 hover:bg-black/20 transition-colors">
                            <Eye className="h-5 w-5 text-white opacity-0 hover:opacity-100 drop-shadow" />
                          </div>
                        </div>

                        <div className="text-[10px] text-muted-foreground">
                          Uploaded: {new Date(doc.uploaded_at).toLocaleDateString()}
                          {doc.reviewed_at && ` • Reviewed: ${new Date(doc.reviewed_at).toLocaleDateString()}`}
                        </div>

                        {doc.rejection_reason && (
                          <div className="p-2 rounded bg-red-50 dark:bg-red-900/20 text-xs text-red-700 dark:text-red-300">
                            <AlertCircle className="h-3 w-3 inline mr-1" />
                            <strong>Rejection reason:</strong> {doc.rejection_reason}
                          </div>
                        )}

                        {/* Action buttons per document */}
                        {doc.status !== 'approved' && (
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              className="h-7 text-xs px-3 flex-1"
                              onClick={() => handleVerifyDoc('approve', docType)}
                              disabled={!!actionLoading}
                            >
                              {actionLoading === `${docType}-approve` ? (
                                <Loader2 className="h-3 w-3 animate-spin mr-1" />
                              ) : (
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                              )}
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-7 text-xs px-3 flex-1"
                              onClick={() => setRejectDialog({
                                open: true,
                                docType,
                                farmerId: docsDialog.farmerId,
                                reason: '',
                                isAll: false,
                              })}
                              disabled={!!actionLoading}
                            >
                              <XCircle className="h-3 w-3 mr-1" /> Reject
                            </Button>
                          </div>
                        )}
                        {doc.status === 'approved' && (
                          <p className="text-xs text-green-600 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> Approved
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-4 text-muted-foreground">
                        <ImageIcon className="h-8 w-8 mx-auto mb-1 opacity-30" />
                        <p className="text-xs">Not uploaded yet</p>
                      </div>
                    )}
                  </Card>
                );
              })}

              {/* Bulk Actions */}
              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t">
                <Button
                  className="flex-1 h-9 text-xs sm:text-sm"
                  onClick={handleAcceptAll}
                  disabled={!!actionLoading || docsDialog.isVerified}
                >
                  {actionLoading === 'accept-all' ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 mr-1" />
                  )}
                  Accept All
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1 h-9 text-xs sm:text-sm"
                  onClick={() => setRejectDialog({
                    open: true,
                    farmerId: docsDialog.farmerId,
                    reason: '',
                    isAll: true,
                  })}
                  disabled={!!actionLoading}
                >
                  <ShieldOff className="h-4 w-4 mr-1" /> Reject All
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ============================================
          REJECT REASON DIALOG
          ============================================ */}
      <Dialog open={rejectDialog.open} onOpenChange={(open) => { if (!open) setRejectDialog({ open: false, reason: '' }); }}>
        <DialogContent className="max-w-[90vw] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm sm:text-base">
              Reject {rejectDialog.isAll ? 'All Documents' : rejectDialog.docType?.charAt(0).toUpperCase() + (rejectDialog.docType?.slice(1) || '')}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Provide a reason for rejection. The farmer will need to re-upload.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            placeholder="Reason for rejection..."
            value={rejectDialog.reason}
            onChange={(e) => setRejectDialog((prev) => ({ ...prev, reason: e.target.value }))}
            rows={3}
            className="text-sm"
          />
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setRejectDialog({ open: false, reason: '' })}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={!rejectDialog.reason.trim() || !!actionLoading}
              onClick={rejectDialog.isAll ? handleRejectAll : handleRejectSingle}
            >
              {actionLoading?.includes('reject') ? (
                <Loader2 className="h-3 w-3 animate-spin mr-1" />
              ) : null}
              Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* IMAGE PREVIEW DIALOG */}
      <Dialog open={!!previewUrl} onOpenChange={() => setPreviewUrl(null)}>
        <DialogContent className="max-w-lg p-2 sm:p-4">
          <DialogHeader>
            <DialogTitle className="text-sm">Document Preview</DialogTitle>
          </DialogHeader>
          {previewUrl && (
            <img src={previewUrl} alt="Document Preview" className="w-full rounded-lg" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// PRODUCTS TAB
// ============================================

function ProductsTab() {
  const [products, setProducts] = useState<AdminProduct[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; product?: AdminProduct }>({ open: false });
  const { toast } = useToast();

  const fetchProducts = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (statusFilter !== 'all') params.status = statusFilter;
      const result = await getAdminProducts(params);
      setProducts(result.products);
      setPagination(result.pagination);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch products', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const handleStatusChange = async (product: AdminProduct, newStatus: string) => {
    try {
      await updateProductStatus(product.id, newStatus);
      toast({ title: 'Success', description: `Status updated to ${newStatus}` });
      fetchProducts(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    }
  };

  const handleToggleFeatured = async (product: AdminProduct) => {
    try {
      await updateProductFeatured(product.id, !product.featured);
      toast({ title: 'Success', description: `Product ${!product.featured ? 'featured' : 'unfeatured'}` });
      fetchProducts(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to update featured status', variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog.product) return;
    try {
      await deleteAdminProduct(deleteDialog.product.id);
      toast({ title: 'Success', description: 'Product deleted' });
      setDeleteDialog({ open: false });
      fetchProducts(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to delete product', variant: 'destructive' });
    }
  };

  const getProductImage = (product: AdminProduct) => {
    const primary = product.images?.find((img) => img.is_primary);
    return primary?.image_url || product.images?.[0]?.image_url;
  };

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-36 h-9 text-sm">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="out_of_stock">Out of Stock</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Products List */}
      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : products.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No products found</div>
      ) : (
        <div className="space-y-2">
          {products.map((product) => (
            <Card key={product.id} className="p-3">
              <div className="flex items-start gap-3">
                {/* Product Image */}
                <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-lg bg-secondary overflow-hidden shrink-0">
                  {getProductImage(product) ? (
                    <img
                      src={getProductImage(product)}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="h-5 w-5 text-muted-foreground" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm truncate">{product.name}</span>
                    <ProductStatusBadge status={product.status} />
                    {product.featured && <Badge variant="outline" className="text-[10px] px-1 border-yellow-400 text-yellow-600">★ Featured</Badge>}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    ₹{product.price}/{product.unit} • {product.farmer?.farm_name || 'Unknown farm'}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span>Stock: {product.stock_quantity}</span>
                    <span>Sold: {product.total_sold || 0}</span>
                    {product.category && <span>{product.category.name}</span>}
                  </div>
                </div>
                {/* Actions */}
                <div className="flex flex-col gap-1 shrink-0">
                  <Select
                    value={product.status}
                    onValueChange={(v) => handleStatusChange(product, v)}
                  >
                    <SelectTrigger className="h-7 text-[11px] w-24 px-2">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="out_of_stock">Out of Stock</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant={product.featured ? 'default' : 'outline'}
                      className="h-7 text-[11px] px-2 flex-1"
                      onClick={() => handleToggleFeatured(product)}
                    >
                      <Star className="h-3 w-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[11px] px-2 text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteDialog({ open: true, product })}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PaginationControls
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        onPageChange={(p) => fetchProducts(p)}
      />

      {/* Delete Confirmation */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent className="max-w-[90vw] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Delete Product</DialogTitle>
            <DialogDescription className="text-sm">
              Are you sure you want to delete &quot;{deleteDialog.product?.name}&quot;? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setDeleteDialog({ open: false })}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// ORDERS TAB
// ============================================

function OrdersTab() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [statusDialog, setStatusDialog] = useState<{ open: boolean; order?: AdminOrder; newStatus?: string }>({ open: false });
  const { toast } = useToast();

  const fetchOrders = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const params: any = { page, limit: 20 };
      if (search) params.search = search;
      if (statusFilter !== 'all') params.status = statusFilter;
      const result = await getAdminOrders(params);
      setOrders(result.orders);
      setPagination(result.pagination);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch orders', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, toast]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const handleUpdateStatus = async () => {
    if (!statusDialog.order || !statusDialog.newStatus) return;
    try {
      await updateAdminOrderStatus(statusDialog.order.id, statusDialog.newStatus);
      toast({ title: 'Success', description: `Order status updated to ${statusDialog.newStatus}` });
      setStatusDialog({ open: false });
      fetchOrders(pagination.page);
    } catch {
      toast({ title: 'Error', description: 'Failed to update order status', variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search order number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-sm"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-40 h-9 text-sm">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="processing">Processing</SelectItem>
            <SelectItem value="shipped">Shipped</SelectItem>
            <SelectItem value="delivered">Delivered</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No orders found</div>
      ) : (
        <div className="space-y-2">
          {orders.map((order) => (
            <Card key={order.id} className="p-3">
              <div className="space-y-2">
                {/* Header row */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{order.order_number}</span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <span className="font-semibold text-sm">₹{order.total_amount}</span>
                </div>
                {/* Details */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 text-xs text-muted-foreground">
                  <span>Customer: {order.customer?.username || order.customer?.email || 'N/A'}</span>
                  <span>Farm: {order.farmer?.farm_name || 'N/A'}</span>
                  <span>{new Date(order.created_at).toLocaleDateString()}</span>
                </div>
                {/* Items preview */}
                {order.items && order.items.length > 0 && (
                  <div className="text-xs text-muted-foreground">
                    {order.items.length} item{order.items.length > 1 ? 's' : ''}: {order.items.map(i => i.product_name).join(', ').substring(0, 60)}
                    {order.items.map(i => i.product_name).join(', ').length > 60 ? '...' : ''}
                  </div>
                )}
                {/* Payment & Actions */}
                <div className="flex items-center justify-between">
                  <Badge variant={order.payment_status === 'paid' ? 'default' : 'secondary'} className="text-[10px] px-1.5">
                    Payment: {order.payment_status}
                  </Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs px-2"
                    onClick={() => setStatusDialog({ open: true, order, newStatus: order.status })}
                  >
                    <Edit className="h-3 w-3 mr-1" />
                    Status
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <PaginationControls
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        onPageChange={(p) => fetchOrders(p)}
      />

      {/* Status Update Dialog */}
      <Dialog open={statusDialog.open} onOpenChange={(open) => setStatusDialog({ ...statusDialog, open })}>
        <DialogContent className="max-w-[90vw] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Update Order Status</DialogTitle>
            <DialogDescription className="text-sm">
              Order: {statusDialog.order?.order_number}
            </DialogDescription>
          </DialogHeader>
          <Select value={statusDialog.newStatus} onValueChange={(v) => setStatusDialog({ ...statusDialog, newStatus: v })}>
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="processing">Processing</SelectItem>
              <SelectItem value="packed">Packed</SelectItem>
              <SelectItem value="shipped">Shipped</SelectItem>
              <SelectItem value="out_for_delivery">Out for Delivery</SelectItem>
              <SelectItem value="delivered">Delivered</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="refunded">Refunded</SelectItem>
            </SelectContent>
          </Select>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setStatusDialog({ open: false })}>Cancel</Button>
            <Button size="sm" onClick={handleUpdateStatus}>Update Status</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// CATEGORIES TAB
// ============================================

function CategoriesTab() {
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [editDialog, setEditDialog] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    category?: AdminCategory;
    name: string;
    description: string;
    icon: string;
    display_order: number;
    is_active: boolean;
  }>({ open: false, mode: 'create', name: '', description: '', icon: '', display_order: 0, is_active: true });
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; category?: AdminCategory }>({ open: false });
  const { toast } = useToast();

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getAdminCategories();
      setCategories(result.categories);
    } catch {
      toast({ title: 'Error', description: 'Failed to fetch categories', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const openCreateDialog = () => {
    setEditDialog({ open: true, mode: 'create', name: '', description: '', icon: '', display_order: 0, is_active: true });
  };

  const openEditDialog = (cat: AdminCategory) => {
    setEditDialog({
      open: true,
      mode: 'edit',
      category: cat,
      name: cat.name,
      description: cat.description || '',
      icon: cat.icon || '',
      display_order: cat.display_order,
      is_active: cat.is_active,
    });
  };

  const handleSave = async () => {
    if (!editDialog.name.trim()) {
      toast({ title: 'Error', description: 'Category name is required', variant: 'destructive' });
      return;
    }
    try {
      const data = {
        name: editDialog.name,
        description: editDialog.description || undefined,
        icon: editDialog.icon || undefined,
        display_order: editDialog.display_order,
        is_active: editDialog.is_active,
      };
      if (editDialog.mode === 'create') {
        await createCategory(data);
        toast({ title: 'Success', description: 'Category created' });
      } else if (editDialog.category) {
        await updateCategory(editDialog.category.id, data);
        toast({ title: 'Success', description: 'Category updated' });
      }
      setEditDialog({ ...editDialog, open: false });
      fetchCategories();
    } catch {
      toast({ title: 'Error', description: 'Failed to save category', variant: 'destructive' });
    }
  };

  const handleDelete = async () => {
    if (!deleteDialog.category) return;
    try {
      await deleteAdminCategory(deleteDialog.category.id);
      toast({ title: 'Success', description: 'Category deleted' });
      setDeleteDialog({ open: false });
      fetchCategories();
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Failed to delete category';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">{categories.length} categories</span>
        <Button size="sm" className="h-8 text-xs" onClick={openCreateDialog}>
          <Plus className="h-3.5 w-3.5 mr-1" />
          Add Category
        </Button>
      </div>

      {/* Categories List */}
      {loading ? (
        <div className="text-center py-8 text-muted-foreground">Loading...</div>
      ) : categories.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">No categories yet</div>
      ) : (
        <div className="space-y-2">
          {categories.map((cat) => (
            <Card key={cat.id} className="p-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                  {renderCategoryIcon(cat.icon)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm truncate">{cat.name}</span>
                    {!cat.is_active && <Badge variant="secondary" className="text-[10px] px-1">Inactive</Badge>}
                  </div>
                  {cat.description && (
                    <div className="text-xs text-muted-foreground truncate">{cat.description}</div>
                  )}
                  <div className="text-xs text-muted-foreground">Order: {cat.display_order}</div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0"
                    onClick={() => openEditDialog(cat)}
                  >
                    <Edit className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
                    onClick={() => setDeleteDialog({ open: true, category: cat })}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={editDialog.open} onOpenChange={(open) => setEditDialog({ ...editDialog, open })}>
        <DialogContent className="max-w-[90vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base">
              {editDialog.mode === 'create' ? 'Create Category' : 'Edit Category'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="text-xs font-medium">Name *</label>
              <Input
                value={editDialog.name}
                onChange={(e) => setEditDialog({ ...editDialog, name: e.target.value })}
                className="h-9 text-sm mt-1"
                placeholder="e.g., Vegetables"
              />
            </div>
            <div>
              <label className="text-xs font-medium">Description</label>
              <Input
                value={editDialog.description}
                onChange={(e) => setEditDialog({ ...editDialog, description: e.target.value })}
                className="h-9 text-sm mt-1"
                placeholder="Brief description"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium">Icon (emoji)</label>
                <Input
                  value={editDialog.icon}
                  onChange={(e) => setEditDialog({ ...editDialog, icon: e.target.value })}
                  className="h-9 text-sm mt-1"
                  placeholder="🥕"
                />
              </div>
              <div>
                <label className="text-xs font-medium">Display Order</label>
                <Input
                  type="number"
                  value={editDialog.display_order}
                  onChange={(e) => setEditDialog({ ...editDialog, display_order: parseInt(e.target.value) || 0 })}
                  className="h-9 text-sm mt-1"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={editDialog.is_active}
                onCheckedChange={(v) => setEditDialog({ ...editDialog, is_active: v })}
              />
              <label className="text-sm">Active</label>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setEditDialog({ ...editDialog, open: false })}>Cancel</Button>
            <Button size="sm" onClick={handleSave}>{editDialog.mode === 'create' ? 'Create' : 'Update'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialog.open} onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}>
        <DialogContent className="max-w-[90vw] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">Delete Category</DialogTitle>
            <DialogDescription className="text-sm">
              Are you sure you want to delete &quot;{deleteDialog.category?.name}&quot;?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" size="sm" onClick={() => setDeleteDialog({ open: false })}>Cancel</Button>
            <Button variant="destructive" size="sm" onClick={handleDelete}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============================================
// SHARED COMPONENTS
// ============================================

function RoleBadge({ role }: { role: string }) {
  const config: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: typeof Shield }> = {
    admin: { variant: 'destructive', icon: ShieldCheck },
    farmer: { variant: 'default', icon: Sprout },
    customer: { variant: 'secondary', icon: Users },
  };
  const c = config[role] || config.customer;
  return (
    <Badge variant={c.variant} className="text-[10px] px-1.5">
      <c.icon className="h-2.5 w-2.5 mr-0.5" />
      {role}
    </Badge>
  );
}

function OrderStatusBadge({ status }: { status: string }) {
  const config: Record<string, { variant: 'default' | 'secondary' | 'destructive' | 'outline'; icon: typeof Clock }> = {
    pending: { variant: 'secondary', icon: Clock },
    confirmed: { variant: 'outline', icon: CheckCircle2 },
    processing: { variant: 'outline', icon: Activity },
    packed: { variant: 'outline', icon: Package },
    shipped: { variant: 'outline', icon: Truck },
    out_for_delivery: { variant: 'default', icon: Truck },
    delivered: { variant: 'default', icon: CheckCircle2 },
    cancelled: { variant: 'destructive', icon: XCircle },
    refunded: { variant: 'destructive', icon: RefreshCw },
  };
  const c = config[status] || config.pending;
  return (
    <Badge variant={c.variant} className="text-[10px] px-1.5">
      <c.icon className="h-2.5 w-2.5 mr-0.5" />
      {status.replace(/_/g, ' ')}
    </Badge>
  );
}

function ProductStatusBadge({ status }: { status: string }) {
  const config: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
    active: 'default',
    inactive: 'secondary',
    pending: 'outline',
    out_of_stock: 'destructive',
  };
  return (
    <Badge variant={config[status] || 'secondary'} className="text-[10px] px-1.5">
      {status.replace(/_/g, ' ')}
    </Badge>
  );
}

function PaginationControls({ page, totalPages, total, onPageChange }: {
  page: number;
  totalPages: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between pt-2">
      <span className="text-xs text-muted-foreground">{total} total</span>
      <div className="flex items-center gap-1">
        <Button
          size="sm"
          variant="outline"
          className="h-7 w-7 p-0"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <span className="text-xs px-2">{page}/{totalPages}</span>
        <Button
          size="sm"
          variant="outline"
          className="h-7 w-7 p-0"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

// ============================================
// MAIN PAGE
// ============================================

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('overview');
  const [dashboardData, setDashboardData] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Redirect non-admin users
  useEffect(() => {
    if (user && user.role !== 'admin') {
      navigate('/profile');
      toast({ title: 'Access Denied', description: 'Admin access required', variant: 'destructive' });
    }
  }, [user, navigate, toast]);

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const data = await getAdminDashboard();
        setDashboardData(data);
      } catch {
        toast({ title: 'Error', description: 'Failed to load dashboard', variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    };
    if (user?.role === 'admin') fetchDashboard();
  }, [user, toast]);

  if (!user || user.role !== 'admin') return null;

  const tabItems = [
    { value: 'overview', label: 'Overview', icon: BarChart3 },
    { value: 'users', label: 'Users', icon: Users },
    { value: 'farmers', label: 'Farmers', icon: Sprout },
    { value: 'products', label: 'Products', icon: Package },
    { value: 'orders', label: 'Orders', icon: ShoppingCart },
    { value: 'categories', label: 'Categories', icon: Tags },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b">
        <div className="flex items-center justify-between px-3 sm:px-4 lg:px-6 h-12 sm:h-14">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => navigate('/profile')}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
                <ShieldCheck className="h-4 w-4 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-bold leading-tight">Admin Panel</h1>
                <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight hidden sm:block">
                  Manage Farm2Home Platform
                </p>
              </div>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => {
              setLoading(true);
              getAdminDashboard().then(setDashboardData).finally(() => setLoading(false));
            }}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="px-3 sm:px-4 lg:px-6 py-3 sm:py-4 max-w-7xl mx-auto">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-3 text-primary" />
              <p className="text-sm text-muted-foreground">Loading admin panel...</p>
            </div>
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            {/* Tab Navigation - scrollable on mobile */}
            <TabsList className="w-full h-auto p-1 flex overflow-x-auto no-scrollbar gap-0.5 mb-4">
              {tabItems.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="flex items-center gap-1.5 text-xs sm:text-sm px-2 sm:px-3 py-1.5 whitespace-nowrap flex-shrink-0"
                >
                  <tab.icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{tab.label}</span>
                  <span className="sm:hidden">
                    {tab.label.length > 5 ? tab.label.substring(0, 4) + '.' : tab.label}
                  </span>
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="overview">
              <OverviewTab
                stats={dashboardData?.stats || null}
                recentUsers={dashboardData?.recentUsers || []}
                recentOrders={dashboardData?.recentOrders || []}
              />
            </TabsContent>

            <TabsContent value="users">
              <UsersTab />
            </TabsContent>

            <TabsContent value="farmers">
              <FarmersTab />
            </TabsContent>

            <TabsContent value="products">
              <ProductsTab />
            </TabsContent>

            <TabsContent value="orders">
              <OrdersTab />
            </TabsContent>

            <TabsContent value="categories">
              <CategoriesTab />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}
