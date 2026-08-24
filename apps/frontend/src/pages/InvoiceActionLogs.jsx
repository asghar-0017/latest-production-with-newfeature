import React, { useEffect, useState, useCallback } from "react";
import {
  Box,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  useTheme,
  Skeleton,
  TextField,
  MenuItem,
  InputAdornment,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Tooltip,
  Grid,
  Divider,
} from "@mui/material";
import { DatePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import SearchIcon from "@mui/icons-material/Search";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CloseIcon from "@mui/icons-material/Close";
import SentimentDissatisfiedIcon from "@mui/icons-material/SentimentDissatisfied";
import HistoryIcon from "@mui/icons-material/History";
import StorefrontIcon from "@mui/icons-material/Storefront";
import PersonIcon from "@mui/icons-material/Person";
import ReceiptIcon from "@mui/icons-material/Receipt";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import RotateLeftIcon from "@mui/icons-material/RotateLeft";
import Swal from "sweetalert2";
import CustomPagination from "../component/CustomPagination";
import { useTenantSelection } from "../Context/TenantSelectionProvider";
import { api } from "../API/Api";
import { showErrorFromResponse } from "../utils/errorHandler";

export default function InvoiceActionLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [actionTypeFilter, setActionTypeFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [fromDate, setFromDate] = useState(dayjs().startOf("month"));
  const [toDate, setToDate] = useState(dayjs());
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);

  // Selected Log Modal State
  const [selectedLog, setSelectedLog] = useState(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);

  const theme = useTheme();
  const { selectedTenant } = useTenantSelection();

  // Debounce search input
  useEffect(() => {
    setIsTyping(true);
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setIsTyping(false);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch Action Logs
  const fetchActionLogs = useCallback(async () => {
    try {
      if (!selectedTenant?.tenant_id) return;
      setLoading(true);

      const params = {
        page,
        limit: rowsPerPage === "All" ? 999999 : rowsPerPage,
        start_date: fromDate ? fromDate.format("YYYY-MM-DD") : undefined,
        end_date: toDate ? toDate.format("YYYY-MM-DD") : undefined,
        action_type: actionTypeFilter !== "All" ? actionTypeFilter : undefined,
        search: debouncedSearch.trim() || undefined,
      };

      const response = await api.get(
        `/tenant/${selectedTenant.tenant_id}/invoice-action-logs`,
        { params }
      );

      if (response.data?.success) {
        const { logs: logData, pagination } = response.data.data;
        setLogs(logData || []);
        setTotalPages(pagination?.total_pages || 1);
        setTotalRecords(pagination?.total_records || 0);
      }
    } catch (error) {
      console.error("Error fetching invoice action logs:", error);
      await showErrorFromResponse(error);
    } finally {
      setLoading(false);
    }
  }, [selectedTenant, page, rowsPerPage, fromDate, toDate, actionTypeFilter, debouncedSearch]);

  useEffect(() => {
    fetchActionLogs();
  }, [fetchActionLogs]);

  const handleOpenDetails = (log) => {
    setSelectedLog(log);
    setDetailsModalOpen(true);
  };

  const handleRestoreInvoice = async (log) => {
    try {
      const result = await Swal.fire({
        title: "Restore Invoice?",
        text: `Are you sure you want to restore invoice #${log.invoice_number} back to the main Invoice List?`,
        icon: "question",
        showCancelButton: true,
        confirmButtonColor: "#2A69B0",
        cancelButtonColor: "#d33",
        confirmButtonText: "Yes, Restore!",
      });

      if (!result.isConfirmed) return;

      const response = await api.post(
        `/tenant/${selectedTenant.tenant_id}/invoice-action-logs/${log.id}/restore`
      );

      if (response.data?.success) {
        Swal.fire({
          icon: "success",
          title: "Restored!",
          text: response.data.message || "Invoice restored successfully",
          timer: 2000,
          showConfirmButton: false,
        });
        fetchActionLogs();
      }
    } catch (error) {
      console.error("Error restoring invoice:", error);
      await showErrorFromResponse(error);
    }
  };

  const invSnapshot = selectedLog?.invoice_snapshot || selectedLog || {};
  const itemsList = selectedLog?.items || [];

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <Box sx={{ p: 3, maxWidth: "100%", mx: "auto" }}>
        {/* Title Header */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
          <HistoryIcon color="primary" sx={{ fontSize: 32 }} />
          <Typography
            variant="h4"
            component="h1"
            fontWeight="bold"
            sx={{ color: "text.primary" }}
          >
            Invoice Action Logs
          </Typography>
        </Box>

        {/* Filters Box */}
        <Paper
          elevation={1}
          sx={{
            p: 2.5,
            mb: 3,
            borderRadius: 3,
            backgroundColor: "#ffffff",
          }}
        >
          <Box
            sx={{
              display: "flex",
              flexWrap: "wrap",
              gap: 2,
              alignItems: "center",
            }}
          >
            {/* Search Input */}
            <TextField
              placeholder="Search by Invoice #, FBR #, Buyer, Email..."
              variant="outlined"
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: "260px", flexGrow: 1 }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              }}
            />

            {/* Action Type Filter */}
            <TextField
              select
              label="Action Type"
              size="small"
              value={actionTypeFilter}
              onChange={(e) => {
                setActionTypeFilter(e.target.value);
                setPage(1);
              }}
              sx={{ minWidth: "140px" }}
            >
              <MenuItem value="All">All Actions</MenuItem>
              <MenuItem value="DELETE">DELETE</MenuItem>
              <MenuItem value="EDIT">EDIT</MenuItem>
            </TextField>

            {/* From Date */}
            <DatePicker
              label="From Date"
              value={fromDate}
              onChange={(newDate) => {
                setFromDate(newDate);
                setPage(1);
              }}
              slotProps={{ textField: { size: "small", sx: { width: "160px" } } }}
            />

            {/* To Date */}
            <DatePicker
              label="To Date"
              value={toDate}
              onChange={(newDate) => {
                setToDate(newDate);
                setPage(1);
              }}
              slotProps={{ textField: { size: "small", sx: { width: "160px" } } }}
            />

            {/* Rows Per Page */}
            <TextField
              select
              label="Rows"
              size="small"
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(e.target.value);
                setPage(1);
              }}
              sx={{ minWidth: "90px" }}
            >
              <MenuItem value={10}>10</MenuItem>
              <MenuItem value={25}>25</MenuItem>
              <MenuItem value={50}>50</MenuItem>
              <MenuItem value="All">All</MenuItem>
            </TextField>
          </Box>
        </Paper>

        {/* Table View */}
        <TableContainer
          component={Paper}
          elevation={1}
          sx={{ borderRadius: 3, overflow: "hidden" }}
        >
          <Table>
            <TableHead sx={{ backgroundColor: "#2A69B0" }}>
              <TableRow>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>S.No</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Invoice Number</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Company Invoice Ref #</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Action</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Performed By</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Invoice Date</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Buyer Name</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold" }}>Total Amount</TableCell>
                <TableCell sx={{ color: "white", fontWeight: "bold", textAlign: "center" }}>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading || isTyping ? (
                Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    {Array.from({ length: 9 }).map((_, cIdx) => (
                      <TableCell key={cIdx}>
                        <Skeleton animation="wave" height={24} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <SentimentDissatisfiedIcon sx={{ fontSize: 48, color: "text.secondary", mb: 1 }} />
                    <Typography variant="h6" color="text.secondary">
                      No invoice action logs found
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Deleted or edited posted invoice logs will appear here.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log, index) => {
                  const isDelete = log.action_type === "DELETE";
                  const invDate = log.invoice_snapshot?.invoiceDate || log.invoice_snapshot?.submittedDate || "—";
                  const companyRefNo = log.invoice_snapshot?.companyInvoiceRefNo || log.invoice_snapshot?.invoiceRefNo || log.invoice_snapshot?.internal_invoice_no || log.fbr_invoice_number || "—";
                  return (
                    <TableRow key={log.id} hover>
                      <TableCell>{(page - 1) * (rowsPerPage === "All" ? 10 : rowsPerPage) + index + 1}</TableCell>
                      <TableCell fontWeight="bold">{log.invoice_number || "N/A"}</TableCell>
                      <TableCell>{companyRefNo}</TableCell>
                      <TableCell>
                        <Chip
                          label={log.action_type}
                          size="small"
                          color={isDelete ? "error" : "warning"}
                          variant="contained"
                          sx={{ fontWeight: "bold" }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight="medium">
                          {log.performed_by_email || "System"}
                        </Typography>
                      </TableCell>
                      <TableCell>{invDate}</TableCell>
                      <TableCell>{log.buyer_name || "N/A"}</TableCell>
                      <TableCell fontWeight="bold">
                        {log.total_amount ? `PKR ${parseFloat(log.total_amount).toLocaleString("en-PK")}` : "—"}
                      </TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: "flex", justifyContent: "center", gap: 1 }}>
                          <Tooltip title="View Complete Log Details">
                            <Button
                              variant="outlined"
                              color="primary"
                              size="small"
                              onClick={() => handleOpenDetails(log)}
                              sx={{ minWidth: "32px", width: "32px", height: "32px", p: 0 }}
                            >
                              <VisibilityIcon fontSize="small" />
                            </Button>
                          </Tooltip>

                          {isDelete && (
                            <Tooltip title="Restore Invoice to Invoice List">
                              <Button
                                variant="contained"
                                color="success"
                                size="small"
                                onClick={() => handleRestoreInvoice(log)}
                                sx={{ minWidth: "32px", width: "32px", height: "32px", p: 0 }}
                              >
                                <RotateLeftIcon fontSize="small" />
                              </Button>
                            </Tooltip>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Pagination Bar */}
        {!loading && logs.length > 0 && rowsPerPage !== "All" && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mt: 2,
              px: 1,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              Showing {(page - 1) * rowsPerPage + 1} to {Math.min(page * rowsPerPage, totalRecords)} of {totalRecords} logs
            </Typography>
            <CustomPagination
              count={totalPages}
              page={page}
              onChange={(_, value) => setPage(value)}
              showFirstButton
              showLastButton
              size="small"
            />
          </Box>
        )}

        {/* Complete View Details Modal */}
        <Dialog
          open={detailsModalOpen}
          onClose={() => setDetailsModalOpen(false)}
          maxWidth="lg"
          fullWidth
          PaperProps={{ style: { borderRadius: 16 } }}
        >
          <DialogTitle
            sx={{
              m: 0,
              p: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: "#2A69B0",
              color: "white",
            }}
          >
            <Typography variant="h6" fontWeight="bold">
              Complete Action Log Details — Invoice #{selectedLog?.invoice_number}
            </Typography>
            <IconButton onClick={() => setDetailsModalOpen(false)} sx={{ color: "white" }}>
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers sx={{ p: 3 }}>
            {selectedLog && (
              <Box>
                {/* 1. Action Audit Bar */}
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    mb: 3,
                    borderRadius: 2,
                    backgroundColor: "#f8f9fa",
                    borderColor: selectedLog.action_type === "DELETE" ? "#ffcdd2" : "#ffe0b2",
                  }}
                >
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} sm={3}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Action Executed
                      </Typography>
                      <Chip
                        label={selectedLog.action_type}
                        size="medium"
                        color={selectedLog.action_type === "DELETE" ? "error" : "warning"}
                        sx={{ fontWeight: "bold", mt: 0.5 }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Performed By
                      </Typography>
                      <Typography variant="body2" fontWeight="bold">
                        {selectedLog.performed_by_email || "System User"}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        Action Timestamp
                      </Typography>
                      <Typography variant="body2" fontWeight="bold">
                        {selectedLog.action_date}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={3}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        FBR Invoice Number
                      </Typography>
                      <Typography variant="body2" fontWeight="bold" color="primary">
                        {selectedLog.fbr_invoice_number || "N/A"}
                      </Typography>
                    </Grid>
                  </Grid>
                </Paper>

                {/* 2. Invoice & Party Cards */}
                <Grid container spacing={2.5} mb={3}>
                  {/* Seller Details Card */}
                  <Grid item xs={12} md={4}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, color: "#2A69B0" }}>
                        <StorefrontIcon />
                        <Typography variant="subtitle1" fontWeight="bold">
                          Seller Information
                        </Typography>
                      </Box>
                      <Divider sx={{ mb: 1.5 }} />
                      <Typography variant="body2" mb={0.5}>
                        <strong>Business:</strong> {invSnapshot.sellerBusinessName || selectedTenant?.seller_business_name || "N/A"}
                      </Typography>
                      <Typography variant="body2" mb={0.5}>
                        <strong>NTN / CNIC:</strong> {invSnapshot.sellerFullNTN || invSnapshot.sellerNTNCNIC || selectedTenant?.seller_ntn_cnic || "N/A"}
                      </Typography>
                      <Typography variant="body2" mb={0.5}>
                        <strong>Province / City:</strong> {invSnapshot.sellerProvince || "N/A"} / {invSnapshot.sellerCity || "N/A"}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Address:</strong> {invSnapshot.sellerAddress || "N/A"}
                      </Typography>
                    </Paper>
                  </Grid>

                  {/* Buyer Details Card */}
                  <Grid item xs={12} md={4}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, color: "#2A69B0" }}>
                        <PersonIcon />
                        <Typography variant="subtitle1" fontWeight="bold">
                          Buyer Information
                        </Typography>
                      </Box>
                      <Divider sx={{ mb: 1.5 }} />
                      <Typography variant="body2" mb={0.5}>
                        <strong>Business:</strong> {invSnapshot.buyerBusinessName || selectedLog.buyer_name || "N/A"}
                      </Typography>
                      <Typography variant="body2" mb={0.5}>
                        <strong>NTN / CNIC:</strong> {invSnapshot.buyerNTNCNIC || selectedLog.buyer_ntn || "N/A"}
                      </Typography>
                      <Typography variant="body2" mb={0.5}>
                        <strong>Reg Type:</strong> {invSnapshot.buyerRegistrationType || "N/A"}
                      </Typography>
                      <Typography variant="body2" mb={0.5}>
                        <strong>Province:</strong> {invSnapshot.buyerProvince || "N/A"}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Address:</strong> {invSnapshot.buyerAddress || "N/A"}
                      </Typography>
                    </Paper>
                  </Grid>

                  {/* Invoice Summary Card */}
                  <Grid item xs={12} md={4}>
                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: "100%" }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, color: "#2A69B0" }}>
                        <ReceiptIcon />
                        <Typography variant="subtitle1" fontWeight="bold">
                          Invoice Metadata & Totals
                        </Typography>
                      </Box>
                      <Divider sx={{ mb: 1.5 }} />
                      <Typography variant="body2" mb={0.5}>
                        <strong>Invoice Type:</strong> {invSnapshot.invoiceType || "Sale Invoice"}
                      </Typography>
                      <Typography variant="body2" mb={0.5}>
                        <strong>Invoice Date:</strong> {invSnapshot.invoiceDate || "N/A"}
                      </Typography>
                      <Typography variant="body2" mb={0.5}>
                        <strong>Ref No:</strong> {invSnapshot.invoiceRefNo || invSnapshot.companyInvoiceRefNo || invSnapshot.internal_invoice_no || "N/A"}
                      </Typography>
                      <Typography variant="body2" mb={0.5}>
                        <strong>Transaction Type:</strong> {invSnapshot.transctypeId || "N/A"}
                      </Typography>
                      <Typography variant="body1" fontWeight="bold" color="primary.main" mt={1}>
                        Total Amount: PKR {selectedLog.total_amount ? parseFloat(selectedLog.total_amount).toLocaleString("en-PK") : "0.00"}
                      </Typography>
                    </Paper>
                  </Grid>
                </Grid>

                {/* 3. Detailed Invoice Items Table */}
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, color: "#2A69B0" }}>
                  <ShoppingBagIcon />
                  <Typography variant="h6" fontWeight="bold">
                    Complete Invoice Items Logged ({itemsList.length})
                  </Typography>
                </Box>

                <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2, overflowX: "auto" }}>
                  <Table size="small">
                    <TableHead sx={{ backgroundColor: "#f0f4f8" }}>
                      <TableRow>
                        <TableCell fontWeight="bold">#</TableCell>
                        <TableCell fontWeight="bold">Product Name</TableCell>
                        <TableCell fontWeight="bold">HS Code</TableCell>
                        <TableCell fontWeight="bold">Description</TableCell>
                        <TableCell fontWeight="bold" align="center">Qty (UoM)</TableCell>
                        <TableCell fontWeight="bold" align="right">Unit Price</TableCell>
                        <TableCell fontWeight="bold" align="right">Value Excl. ST</TableCell>
                        <TableCell fontWeight="bold" align="right">Rate (%)</TableCell>
                        <TableCell fontWeight="bold" align="right">Sales Tax</TableCell>
                        <TableCell fontWeight="bold" align="right">ST Withheld</TableCell>
                        <TableCell fontWeight="bold" align="right">Extra Tax</TableCell>
                        <TableCell fontWeight="bold" align="right">Further Tax</TableCell>
                        <TableCell fontWeight="bold" align="right">FED Payable</TableCell>
                        <TableCell fontWeight="bold" align="right">Advance Tax</TableCell>
                        <TableCell fontWeight="bold" align="right">Discount</TableCell>
                        <TableCell fontWeight="bold">SRO Sched / Item #</TableCell>
                        <TableCell fontWeight="bold">Sale Type / BL UoM</TableCell>
                        <TableCell fontWeight="bold" align="right">Total Value</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {itemsList.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={18} align="center" sx={{ py: 3 }}>
                            No item details recorded
                          </TableCell>
                        </TableRow>
                      ) : (
                        itemsList.map((item, idx) => {
                          const itemName = item.item_name || item.name || item.product_name || "N/A";
                          const hsCode = item.hs_code || item.hsCode || "—";
                          const desc = item.product_description || item.productDescription || "—";
                          const qty = item.quantity || 0;
                          const uom = item.uom || item.uoM || "";
                          const rate = item.rate || 0;
                          const unitPrice = item.unit_price || item.unitPrice || 0;
                          const valueExclSt = item.value_sales_excluding_st || item.valueSalesExcludingST || 0;
                          const salesTax = item.sales_tax || item.salesTaxApplicable || 0;
                          const stWithheld = item.sales_tax_withheld_at_source || item.salesTaxWithheldAtSource || 0;
                          const extraTax = item.extra_tax || item.extraTax || 0;
                          const furtherTax = item.further_tax || item.furtherTax || 0;
                          const fedPayable = item.fed_payable || item.fedPayable || 0;
                          const advanceTax = item.advance_income_tax || item.advanceIncomeTax || 0;
                          const discount = item.discount || 0;
                          const sroSched = item.sro_schedule_no || item.sroScheduleNo || "—";
                          const sroSerial = item.sro_item_serial_no || item.sroItemSerialNo || "—";
                          const saleType = item.sale_type || item.saleType || "—";
                          const blUom = item.bill_of_lading_uom || item.billOfLadingUoM || "—";
                          const totalVal = item.total_values || item.totalValues || 0;

                          return (
                            <TableRow key={idx} hover>
                              <TableCell>{idx + 1}</TableCell>
                              <TableCell fontWeight="bold">{itemName}</TableCell>
                              <TableCell>{hsCode}</TableCell>
                              <TableCell sx={{ maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {desc}
                              </TableCell>
                              <TableCell align="center">{qty} {uom}</TableCell>
                              <TableCell align="right">{parseFloat(unitPrice).toFixed(2)}</TableCell>
                              <TableCell align="right">{parseFloat(valueExclSt).toFixed(2)}</TableCell>
                              <TableCell align="right">{parseFloat(rate).toFixed(2)}%</TableCell>
                              <TableCell align="right">{parseFloat(salesTax).toFixed(2)}</TableCell>
                              <TableCell align="right">{parseFloat(stWithheld).toFixed(2)}</TableCell>
                              <TableCell align="right">{parseFloat(extraTax).toFixed(2)}</TableCell>
                              <TableCell align="right">{parseFloat(furtherTax).toFixed(2)}</TableCell>
                              <TableCell align="right">{parseFloat(fedPayable).toFixed(2)}</TableCell>
                              <TableCell align="right">{parseFloat(advanceTax).toFixed(2)}</TableCell>
                              <TableCell align="right">{parseFloat(discount).toFixed(2)}</TableCell>
                              <TableCell>{sroSched} / {sroSerial}</TableCell>
                              <TableCell>{saleType} / {blUom}</TableCell>
                              <TableCell align="right" fontWeight="bold" color="primary.main">
                                {parseFloat(totalVal).toFixed(2)}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setDetailsModalOpen(false)} variant="contained">
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </LocalizationProvider>
  );
}
