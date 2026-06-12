import { useState } from "react"
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Users, Package, ShoppingCart, DollarSign, TrendingUp, Store, CheckCircle, XCircle } from "lucide-react-native"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store"
import { Colors, Spacing, Radius, FontSize, FontWeight } from "@/lib/theme"
import Toast from "react-native-toast-message"

export default function AdminDashboard() {
  const { user, isLoggedIn } = useAuthStore()
  const qc = useQueryClient()
  const [tab, setTab] = useState<"stats" | "orders" | "vendors">("stats")

  const { data: statsData, isLoading, refetch } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: () => api.get("/api/admin/stats").then(r => r.data),
    enabled: isLoggedIn() && user?.role === "ADMIN",
    retry: 2,
  })

  const { data: ordersData } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: () => api.get("/api/admin/orders?limit=20").then(r => r.data),
    enabled: isLoggedIn() && user?.role === "ADMIN" && tab === "orders",
  })

  const { data: vendorsData } = useQuery({
    queryKey: ["admin-vendors"],
    queryFn: () => api.get("/api/admin/vendors").then(r => r.data),
    enabled: isLoggedIn() && user?.role === "ADMIN" && tab === "vendors",
  })

  const approveVendor = useMutation({
    mutationFn: ({ id, status }: any) => api.patch(`/api/admin/vendors/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-vendors"] })
      Toast.show({ type: "success", text1: "تم تحديث حالة البائع" })
    },
  })

  const updateOrder = useMutation({
    mutationFn: ({ id, status }: any) => api.patch(`/api/admin/orders/${id}`, { status }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-orders"] })
      Toast.show({ type: "success", text1: "تم تحديث الطلب" })
    },
  })

  if (!isLoggedIn() || user?.role !== "ADMIN") {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <Text style={s.emptyText}>هذه الصفحة للأدمن فقط</Text>
        </View>
      </SafeAreaView>
    )
  }

  const stats = statsData?.data?.stats
  const orders = ordersData?.data || []
  const vendors = vendorsData?.data || []

  const CARDS = [
    { label: "المستخدمين", value: stats?.totalUsers || 0, icon: Users, color: "#3b82f6" },
    { label: "الطلبات", value: stats?.totalOrders || 0, icon: ShoppingCart, color: "#8b5cf6" },
    { label: "المنتجات", value: stats?.totalProducts || 0, icon: Package, color: "#f59e0b" },
    { label: "المبيعات", value: `${((stats?.totalRevenue || 0)/1000).toFixed(0)}k`, icon: DollarSign, color: "#10b981", suffix: " د.ع" },
  ]

  const STATUS_LABELS: Record<string, string> = {
    PENDING: "معلق", PROCESSING: "قيد التنفيذ", SHIPPED: "مشحون",
    DELIVERED: "مسلّم", CANCELLED: "ملغي",
  }

  const STATUS_COLORS: Record<string, string> = {
    PENDING: "#f59e0b", PROCESSING: "#3b82f6", SHIPPED: "#8b5cf6",
    DELIVERED: "#10b981", CANCELLED: "#ef4444",
  }

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>لوحة التحكم 👑</Text>
        <Text style={s.headerSub}>Tello Admin</Text>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        {[
          { id: "stats", label: "الإحصائيات" },
          { id: "orders", label: "الطلبات" },
          { id: "vendors", label: "البائعين" },
        ].map(t => (
          <TouchableOpacity
            key={t.id}
            style={[s.tab, tab === t.id && s.tabActive]}
            onPress={() => setTab(t.id as any)}
          >
            <Text style={[s.tabText, tab === t.id && s.tabTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        style={s.scroll}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={refetch} />}
      >
        {/* Stats */}
        {tab === "stats" && (
          <View style={s.pad}>
            <View style={s.grid}>
              {CARDS.map(({ label, value, icon: Icon, color, suffix }) => (
                <View key={label} style={s.card}>
                  <View style={[s.cardIcon, { backgroundColor: `${color}20` }]}>
                    <Icon size={20} color={color} />
                  </View>
                  <Text style={s.cardValue}>{value}{suffix || ""}</Text>
                  <Text style={s.cardLabel}>{label}</Text>
                </View>
              ))}
            </View>

            {/* Recent Orders */}
            <Text style={s.sectionTitle}>آخر الطلبات</Text>
            {(statsData?.data?.recentOrders || []).slice(0, 5).map((o: any) => (
              <View key={o.id} style={s.orderRow}>
                <View>
                  <Text style={s.orderId}>#{o.id?.slice(-6).toUpperCase()}</Text>
                  <Text style={s.orderUser}>{o.user?.name}</Text>
                </View>
                <View style={s.orderRight}>
                  <Text style={s.orderTotal}>{o.total?.toLocaleString()} د.ع</Text>
                  <View style={[s.badge, { backgroundColor: `${STATUS_COLORS[o.status]}20` }]}>
                    <Text style={[s.badgeText, { color: STATUS_COLORS[o.status] }]}>
                      {STATUS_LABELS[o.status] || o.status}
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Orders */}
        {tab === "orders" && (
          <View style={s.pad}>
            {orders.length === 0 ? (
              <Text style={s.emptyText}>لا توجد طلبات</Text>
            ) : (
              orders.map((o: any) => (
                <View key={o.id} style={s.orderCard}>
                  <View style={s.orderHeader}>
                    <Text style={s.orderId}>#{o.id?.slice(-6).toUpperCase()}</Text>
                    <View style={[s.badge, { backgroundColor: `${STATUS_COLORS[o.status]}20` }]}>
                      <Text style={[s.badgeText, { color: STATUS_COLORS[o.status] }]}>
                        {STATUS_LABELS[o.status]}
                      </Text>
                    </View>
                  </View>
                  <Text style={s.orderUser}>{o.user?.name} • {o.total?.toLocaleString()} د.ع</Text>
                  <View style={s.orderBtns}>
                    {["PROCESSING", "SHIPPED", "DELIVERED"].map(st => (
                      <TouchableOpacity
                        key={st}
                        style={[s.stBtn, { backgroundColor: `${STATUS_COLORS[st]}20` }]}
                        onPress={() => updateOrder.mutate({ id: o.id, status: st })}
                      >
                        <Text style={[s.stBtnText, { color: STATUS_COLORS[st] }]}>
                          {STATUS_LABELS[st]}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Vendors */}
        {tab === "vendors" && (
          <View style={s.pad}>
            {vendors.length === 0 ? (
              <Text style={s.emptyText}>لا يوجد بائعين</Text>
            ) : (
              vendors.map((v: any) => (
                <View key={v.id} style={s.vendorCard}>
                  <View style={s.vendorInfo}>
                    <Text style={s.vendorName}>{v.storeNameAr || v.storeName}</Text>
                    <Text style={s.vendorEmail}>{v.user?.email}</Text>
                    <View style={[s.badge, { backgroundColor: v.isVerified ? "#10b98120" : "#f59e0b20" }]}>
                      <Text style={[s.badgeText, { color: v.isVerified ? "#10b981" : "#f59e0b" }]}>
                        {v.isVerified ? "✓ موثق" : "⏳ بانتظار التحقق"}
                      </Text>
                    </View>
                  </View>
                  {!v.isVerified && (
                    <View style={s.vendorBtns}>
                      <TouchableOpacity
                        style={[s.iconBtn, { backgroundColor: "#10b98120" }]}
                        onPress={() => approveVendor.mutate({ id: v.id, status: "APPROVED" })}
                      >
                        <CheckCircle size={20} color="#10b981" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[s.iconBtn, { backgroundColor: "#ef444420" }]}
                        onPress={() => approveVendor.mutate({ id: v.id, status: "REJECTED" })}
                      >
                        <XCircle size={20} color="#ef4444" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

const s = StyleSheet.create({
  safe:          { flex: 1, backgroundColor: Colors.bg },
  header:        { padding: Spacing.lg, paddingBottom: Spacing.md, backgroundColor: "#1e1b4b" },
  headerTitle:   { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
  headerSub:     { fontSize: FontSize.sm, color: "rgba(255,255,255,0.7)", marginTop: 2 },
  tabs:          { flexDirection: "row", backgroundColor: Colors.bg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab:           { flex: 1, paddingVertical: 12, alignItems: "center" },
  tabActive:     { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabText:       { fontSize: FontSize.sm, color: Colors.textMuted },
  tabTextActive: { color: Colors.primary, fontWeight: FontWeight.bold },
  scroll:        { flex: 1 },
  pad:           { padding: Spacing.lg },
  grid:          { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: Spacing.lg },
  card:          { width: "47%", backgroundColor: Colors.bgSoft, borderRadius: Radius.lg, padding: Spacing.md },
  cardIcon:      { width: 40, height: 40, borderRadius: Radius.md, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  cardValue:     { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  cardLabel:     { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  sectionTitle:  { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text, marginBottom: 12 },
  orderRow:      { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: Colors.bgSoft, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: 8 },
  orderCard:     { backgroundColor: Colors.bgSoft, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: 8 },
  orderHeader:   { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  orderId:       { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  orderUser:     { fontSize: FontSize.sm, color: Colors.textMuted, marginTop: 2 },
  orderRight:    { alignItems: "flex-end", gap: 4 },
  orderTotal:    { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.primary },
  orderBtns:     { flexDirection: "row", gap: 6, marginTop: 10, flexWrap: "wrap" },
  stBtn:         { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 99 },
  stBtnText:     { fontSize: FontSize.xs, fontWeight: FontWeight.semibold },
  badge:         { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  badgeText:     { fontSize: FontSize.xs, fontWeight: FontWeight.semibold },
  vendorCard:    { flexDirection: "row", alignItems: "center", backgroundColor: Colors.bgSoft, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: 8 },
  vendorInfo:    { flex: 1, gap: 4 },
  vendorName:    { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  vendorEmail:   { fontSize: FontSize.xs, color: Colors.textMuted },
  vendorBtns:    { flexDirection: "row", gap: 8 },
  iconBtn:       { width: 40, height: 40, borderRadius: Radius.md, alignItems: "center", justifyContent: "center" },
  center:        { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText:     { color: Colors.textMuted, textAlign: "center", marginTop: 40, fontSize: FontSize.md },
})
