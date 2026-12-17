
import './App.css'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import SidebarLayout from './layout/SidebarLayout'
import PosLayout from './layout/PosLayout'
import Login from './pages/Auth/Login'
import ServerErrorPage from './pages/Error/ServerErrorPage'
import MaintenancePage from './pages/Error/MaintenancePage'
import CeoDashboard from './pages/Dashboard/CeoDashboard'
import ReportDashboard from './pages/Reports/ReportDashboard'
import PosDashboard from './pages/Dashboard/PosDashboard'
import SaleEntry from './pages/Sales/SaleEntry'
import Stock from './pages/Products/Stock'
import VoucherEntry from './pages/Sales/VoucherEntry'
import ProductReceive from './pages/Purchase/ProductReceive'
import FactoryReturn from './pages/Purchase/FactoryReturn'
import GiftVoucherReceive from './pages/Sales/GiftVoucherReceive'
import RedeemRequestApproval from './pages/Sales/RedeemRequestApproval'
import StockTransfer from './pages/Products/StockTransfer'
import VoucherTransfer from './pages/Sales/VoucherTransfer'
import SalesRefund from './pages/Sales/SalesRefund'
import ProductReturnApproval from './pages/Sales/ProductReturnApproval'
import StockUpdate from './pages/Products/StockUpdate'
import CustomerEntry from './pages/Customers/CustomerEntry'
import ProductManagement from './pages/Products/ProductManagement'
import DiscountManagement from './pages/Products/DiscountManagement'
import CreateUser from './pages/Admin/CreateUser'
import LabelPrint from './pages/Products/LabelPrint'
import ProductReport from './pages/Reports/ProductReport'
import ProductGroupReport from './pages/Reports/ProductGroupReport'
import ProductTypeReport from './pages/Reports/ProductTypeReport'
import ProductCategoryReport from './pages/Reports/ProductCategoryReport'
import ProductBrandReport from './pages/Reports/ProductBrandReport'
import ProductSizeReport from './pages/Reports/ProductSizeReport'
import ProductStyleReport from './pages/Reports/ProductStyleReport'
import ProductColorReport from './pages/Reports/ProductColorReport'
import RoleManagement from './pages/Admin/RoleManagement'
import SalesTargetPage from './pages/Admin/SalesTargetPage'
import PaymentTypeManagement from './pages/Admin/PaymentTypeManagement'
import BranchManagement from './pages/Admin/BranchManagement'
import CounterManagement from './pages/Admin/CounterManagement'
import StockValuation from './pages/Reports/StockValuation'
import StockSummary from './pages/Reports/StockSummary'
import StockTransferReport from './pages/Reports/StockTransferReport'
import ProductReceiveReport from './pages/Reports/ProductReceiveReport'
import GiftVoucherReceiveReport from './pages/Reports/GiftVoucherReceiveReport'
import GiftVoucherStockReport from './pages/Reports/GiftVoucherStockReport'
import GiftVoucherTransferReport from './pages/Reports/GiftVoucherTransferReport'
import TodaysSaleReport from './pages/Reports/TodaysSaleReport'
import TodaysExchangeReport from './pages/Reports/TodaysExchangeReport'
import TodaysRefundReport from './pages/Reports/TodaysRefundReport'
import FactoryReturnReport from './pages/Reports/FactoryReturnReport'
import TodaysCashSaleReport from './pages/Reports/TodaysCashSaleReport'
import TodaysCreditSlipReport from './pages/Reports/TodaysCreditSlipReport'
import TodaysMobilePaymentReport from './pages/Reports/TodaysMobilePaymentReport'
import TodaysCardSaleReport from './pages/Reports/TodaysCardSaleReport'
import ProductReturnReport from './pages/Reports/ProductReturnReport'
import RedeemRequestReport from './pages/Reports/RedeemRequestReport'
import MonthlySalesReport from './pages/Reports/MonthlySalesReport'
import BranchListReport from './pages/Reports/BranchListReport'
import DiscountListReport from './pages/Reports/DiscountListReport'
import CounterListReport from './pages/Reports/CounterListReport'
import CustomerListReport from './pages/Reports/CustomerListReport'
import ApplicationUserReport from './pages/Reports/ApplicationUserReport'
import SalesReport from './pages/Reports/SalesReport'
import ChangePassword from './pages/Admin/ChangePassword'
import MenuSetup from './pages/Admin/MenuSetup'
import ErrorPage from './pages/ErrorPage'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Login Page (Public) */}
          <Route path="/login" element={<Login />} />
          <Route path="/server-error" element={<ServerErrorPage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />

          {/* Normal Application Layout (Protected) */}
          <Route
            element={
              <ProtectedRoute>
                <SidebarLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<PosDashboard />} />
            <Route path="/reportdashboard" element={<CeoDashboard />} />
                <Route path="/reports" element={<ReportDashboard />} />
            <Route path="/stock" element={<Stock />} />
            <Route path="/voucherentry" element={<VoucherEntry />} />
            <Route path="/productreceive" element={<ProductReceive />} />
            <Route path="/factoryreturn" element={<FactoryReturn />} />
            <Route path="/giftvoucherreceive" element={<GiftVoucherReceive />} />
            <Route path="/redeemrequest-approval" element={<RedeemRequestApproval />} />
            <Route path="/stocktransfer" element={<StockTransfer />} />
            <Route path="/vouchertransfer" element={<VoucherTransfer />} />
            <Route path="/salesrefund" element={<SalesRefund />} />
            <Route path="/productreturn-approval" element={<ProductReturnApproval />} />
            <Route path="/stockupdate" element={<StockUpdate />} />
            <Route path="/productmanagement" element={<ProductManagement />} />
            <Route path="/discounts" element={<DiscountManagement />} />
            <Route path="/customers" element={<CustomerEntry />} />
            <Route path="/createuser" element={<CreateUser />} />
            <Route path="/labelprint" element={<LabelPrint />} />
                <Route path="/prodreport" element={<ProductReport />} />
                <Route path="/productgroupreport" element={<ProductGroupReport />} />
                <Route path="/producttypereport" element={<ProductTypeReport />} />
                <Route path="/productcategoryreport" element={<ProductCategoryReport />} />
                <Route path="/productbrandreport" element={<ProductBrandReport />} />
                <Route path="/productsizereport" element={<ProductSizeReport />} />
                <Route path="/productstylereport" element={<ProductStyleReport />} />
                <Route path="/productcolorreport" element={<ProductColorReport />} />
                <Route path="/roles" element={<RoleManagement />} />
                <Route path="/salestarget" element={<SalesTargetPage />} />
                <Route path="/paymenttypes" element={<PaymentTypeManagement />} />
                <Route path="/branches" element={<BranchManagement />} />
                <Route path="/counters" element={<CounterManagement />} />
                <Route path="/changepassword" element={<ChangePassword />} />
                <Route path="/menusetup" element={<MenuSetup />} />
                <Route path="/stockvaluation" element={<StockValuation />} />
                <Route path="/stocksummary" element={<StockSummary />} />
                <Route path="/stocktransferreport" element={<StockTransferReport />} />
                <Route path="/productreceivereport" element={<ProductReceiveReport />} />
                <Route path="/giftvoucherreceivereport" element={<GiftVoucherReceiveReport />} />
                <Route path="/giftvoucherstockreport" element={<GiftVoucherStockReport />} />
                <Route path="/vouchertransferreport" element={<GiftVoucherTransferReport />} />
                <Route path="/todaysalesreport" element={<TodaysSaleReport />} />
                <Route path="/todayexchangereport" element={<TodaysExchangeReport />} />
                <Route path="/todayrefundreport" element={<TodaysRefundReport />} />
                <Route path="/factoryreturnreport" element={<FactoryReturnReport />} />
                <Route path="/todayscashsalereport" element={<TodaysCashSaleReport />} />
                <Route path="/todayscreditslipreport" element={<TodaysCreditSlipReport />} />
                <Route path="/todaysmobilepayreport" element={<TodaysMobilePaymentReport />} />
                <Route path="/todayscardsalereport" element={<TodaysCardSaleReport />} />
                <Route path="/productreturnreport" element={<ProductReturnReport />} />
                <Route path="/redeemrequestreport" element={<RedeemRequestReport />} />
                <Route path="/monthlysalesreport" element={<MonthlySalesReport />} />
                <Route path="/branchlistreport" element={<BranchListReport />} />
                <Route path="/discountlistreport" element={<DiscountListReport />} />
                <Route path="/counterlistreport" element={<CounterListReport />} />
                <Route path="/customerlistreport" element={<CustomerListReport />} />
                <Route path="/applicationuserreport" element={<ApplicationUserReport />} />
                <Route path="/salesreport" element={<SalesReport />} />
            <Route path="*" element={<ErrorPage />} />
          </Route>

          {/* POS Layout (Protected) */}
          <Route
            element={
              <ProtectedRoute>
                <PosLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/saleentry" element={<SaleEntry />} />
          
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
