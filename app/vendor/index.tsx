import { useState } from "react"
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { Package, ShoppingCart, DollarSign, TrendingUp, Plus, Edit2, Trash2, Eye, EyeOff } from "lucide-react-native"
import { api } from "@/lib/api"
import { useAuthStore } from "@/store"
import { Colors, Spacing, Radius, FontSize, FontWeight } from "@/lib/theme"
import { useRouter } from "expo-router"
import Toast from "react-native-toast-message"

export default function VendorDashboard() {
  const { user, isLoggedIn } = useAuthStore()
  const router = useRouter()
  const qc = useQueryClient()
  const [tab, setTab] = useState<"stats" | "products" | "orders">("stats")

  const { data: statsData, isLoading: statsLoading, refetch } = useQuery({
    queryKey: ["vendor-stats"],
    queryFn: () => api.get("/api/vendor/stats").then(r => r.data),
    enabled: isLoggedIn(),
  })

  const { data: productsData, isLoading: prodLoading } = useQuery({
    queryKey: ["vendor-products"],
    queryFn: () => api.get("/api/vendor/products").then(r => r.data),
    enabled: isLoggedIn() && tab === "products",
  })

  const { data: ordersData, isLoading: ordersLoading } = useQuery({
    queryKey: ["vendor-orders"],
    queryFn: () => api.get("/api/vendor/orders").then(r => r.data),
    enabled: isLoggedIn() && tab === "orders",
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/api/vendor/products/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vendor-products"] })
      Toast.show({ type: "success", text1: "تم حذف المنتج" })
    },
  })

  const toggleMut = useMutation({
    mutationFn: ({ id, isActive }: any) => api.patch(`/api/vendor/products/${id}`, { isActive }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["vendor-products"] }),
  })

  if (!isLoggedIn() || (user?.role !== "VENDOR" && user?.role !== "ADMIN")) {
    return (
      <SafeAreaView style={s.safe}>
        <View style={s.center}>
          <Text style={s.emptyText}>هذه الصفحة للبائعين فقط</Text>
        </View>
      </SafeAreaView>
    )
  }

  const stats = statsData?.data
  const products = productsData?.data || []
  const orders = ordersData?.data || []

  const CARDS = [
    { label: "منتجاتي", value: stats?.totalProducts || 0, icon: Package, color: "#3b82f6" },
    { label: "الطلبات", value: stats?.totalOrders || 0, icon: ShoppingCart, color: "#8b5cf6" },
    { label: "المبيعات", value: `${(stats?.totalRevenue || 0).toLocaleString()}`, icon: DollarSign, color: "#10b981", suffix: " د.ع" },
    { label: "أرباحي", value: `${(stats?.myEarnings || 0).toLocaleString()}`, icon: TrendingUp, color: "#f59e0b", suffix: " د.ع" },
  ]

  return (
    <SafeAreaView style={s.safe} edges={["top"]}>
      {/* Header */}
      <View style={s.header}>
        <Text style={s.headerTitle}>داشبورد البائع 🏪</Text>
        <Text style={s.headerSub}>مرحباً {user?.name}</Text>
      </View>

      {/* Tabs */}
      <View style={s.tabs}>
        {[
          { id: "stats", label: "الإحصائيات" },
          { id: "products", label: "المنتجات" },
          { id: "orders", label: "الطلبات" },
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
        refreshControl={<RefreshControl refreshing={statsLoading} onRefresh={refetch} />}
      >
        {/* Stats Tab */}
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

            <TouchableOpacity
              style={s.addBtn}
              onPress={() => setTab("products")}
            >
              <Plus size={18} color={Colors.white} />
              <Text style={s.addBtnText}>إدارة المنتجات</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Products Tab */}
        {tab === "products" && (
          <View style={s.pad}>
            {prodLoading ? (
              <Text style={s.loadingText}>جاري التحميل...</Text>
            ) : products.length === 0 ? (
              <Text style={s.emptyText}>لا توجد منتجات</Text>
            ) : (
              products.map((p: any) => (
                <View key={p.id} style={s.productRow}>
                  <View style={s.productInfo}>
                    <Text style={s.productName} numberOfLines={1}>{p.nameAr}</Text>
                    <Text style={s.productPrice}>{p.price?.toLocaleString()} د.ع</Text>
                    <Text style={s.productStock}>مخزون: {p.stock}</Text>
                  </View>
                  <View style={s.productActions}>
                    <TouchableOpacity
                      style={[s.actionBtn, { backgroundColor: p.isActive ? "#10b98120" : "#f59e0b20" }]}
                      onPress={() => toggleMut.mutate({ id: p.id, isActive: !p.isActive })}
                    >
                      {p.isActive
                        ? <Eye size={16} color="#10b981" />
                        : <EyeOff size={16} color="#f59e0b" />
                      }
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[s.actionBtn, { backgroundColor: "#ef444420" }]}
                      onPress={() => Alert.alert("حذف", "حذف المنتج؟", [
                        { text: "إلغاء", style: "cancel" },
                        { text: "حذف", style: "destructive", onPress: () => deleteMut.mutate(p.id) },
                      ])}
                    >
                      <Trash2 size={16} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Orders Tab */}
        {tab === "orders" && (
          <View style={s.pad}>
            {ordersLoading ? (
              <Text style={s.loadingText}>جاري التحميل...</Text>
            ) : orders.length === 0 ? (
              <Text style={s.emptyText}>لا توجد طلبات</Text>
            ) : (
              orders.map((o: any) => (
                <View key={o.id} style={s.orderRow}>
                  <View>
                    <Text style={s.orderId}>#{o.id?.slice(-6).toUpperCase()}</Text>
                    <Text style={s.orderDate}>{new Date(o.createdAt).toLocaleDateString("ar-IQ")}</Text>
                  </View>
                  <View style={s.orderRight}>
                    <Text style={s.orderTotal}>{o.total?.toLocaleString()} د.ع</Text>
                    <View style={[s.statusBadge, { backgroundColor: o.status === "DELIVERED" ? "#10b98120" : "#f59e0b20" }]}>
                      <Text style={[s.statusText, { color: o.status === "DELIVERED" ? "#10b981" : "#f59e0b" }]}>
                        {o.status === "PENDING" ? "معلق" : o.status === "DELIVERED" ? "مسلّم" : o.status}
                      </Text>
                    </View>
                  </View>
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
  safe:           { flex: 1, backgroundColor: Colors.bg },
  header:         { padding: Spacing.lg, paddingBottom: Spacing.md, backgroundColor: Colors.primary },
  headerTitle:    { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.white },
  headerSub:      { fontSize: FontSize.sm, color: "rgba(255,255,255,0.8)", marginTop: 2 },
  tabs:           { flexDirection: "row", backgroundColor: Colors.bg, borderBottomWidth: 1, borderBottomColor: Colors.border },
  tab:            { flex: 1, paddingVertical: 12, alignItems: "center" },
  tabActive:      { borderBottomWidth: 2, borderBottomColor: Colors.primary },
  tabText:        { fontSize: FontSize.sm, color: Colors.textMuted, fontWeight: FontWeight.medium },
  tabTextActive:  { color: Colors.primary, fontWeight: FontWeight.bold },
  scroll:         { flex: 1 },
  pad:            { padding: Spacing.lg },
  grid:           { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: Spacing.lg },
  card:           { width: "47%", backgroundColor: Colors.bgSoft, borderRadius: Radius.lg, padding: Spacing.md, alignItems: "flex-start" },
  cardIcon:       { width: 40, height: 40, borderRadius: Radius.md, alignItems: "center", justifyContent: "center", marginBottom: 8 },
  cardValue:      { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.text },
  cardLabel:      { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  addBtn:         { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: Colors.primary, borderRadius: Radius.lg, padding: Spacing.md },
  addBtnText:     { color: Colors.white, fontWeight: FontWeight.bold, fontSize: FontSize.md },
  productRow:     { flexDirection: "row", alignItems: "center", backgroundColor: Colors.bgSoft, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: 8 },
  productInfo:    { flex: 1 },
  productName:    { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.text },
  productPrice:   { fontSize: FontSize.sm, color: Colors.primary, fontWeight: FontWeight.bold, marginTop: 2 },
  productStock:   { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  productActions: { flexDirection: "row", gap: 8 },
  actionBtn:      { width: 36, height: 36, borderRadius: Radius.md, alignItems: "center", justifyContent: "center" },
  orderRow:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: Colors.bgSoft, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: 8 },
  orderId:        { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.text },
  orderDate:      { fontSize: FontSize.xs, color: Colors.textMuted, marginTop: 2 },
  orderRight:     { alignItems: "flex-end", gap: 6 },
  orderTotal:     { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.primary },
  statusBadge:    { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99 },
  statusText:     { fontSize: FontSize.xs, fontWeight: FontWeight.semibold },
  center:         { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyText:      { color: Colors.textMuted, fontSize: FontSize.md, textAlign: "center", marginTop: 40 },
  loadingText:    { color: Colors.textMuted, textAlign: "center", marginTop: 20 },
})
