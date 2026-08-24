import React, { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  CircularProgress,
  Alert,
  IconButton,
  InputAdornment,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import EmailIcon from "@mui/icons-material/Email";
import RefreshIcon from "@mui/icons-material/Refresh";

const InvoiceOTPModal = ({
  open,
  onClose,
  onVerifySuccess,
  actionType = "edit", // 'edit' or 'delete'
  invoiceNumber = "",
  invoiceId = null,
  tenantId = null,
  api, // axios api instance
}) => {
  const [otpValues, setOtpValues] = useState(["", "", "", "", "", ""]);
  const [loading, setLoading] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [error, setError] = useState("");
  const [maskedEmail, setMaskedEmail] = useState("");
  const [resendTimer, setResendTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const inputRefs = useRef([]);

  // Send OTP when modal opens
  useEffect(() => {
    if (open && invoiceId && tenantId) {
      setOtpValues(["", "", "", "", "", ""]);
      setError("");
      setResendTimer(60);
      setCanResend(false);
      handleSendOtp();
    }
  }, [open, invoiceId, tenantId]);

  // Resend countdown timer
  useEffect(() => {
    let timer;
    if (open && resendTimer > 0) {
      timer = setInterval(() => {
        setResendTimer((prev) => prev - 1);
      }, 1000);
    } else if (resendTimer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(timer);
  }, [open, resendTimer]);

  const handleSendOtp = async () => {
    try {
      setSendingOtp(true);
      setError("");
      const response = await api.post(
        `/tenant/${tenantId}/invoices/${invoiceId}/send-otp`,
        { action: actionType }
      );

      if (response.data?.success) {
        setMaskedEmail(response.data.maskedEmail || "your email address");
        setResendTimer(60);
        setCanResend(false);
        // Focus first box
        setTimeout(() => {
          if (inputRefs.current[0]) {
            inputRefs.current[0].focus();
          }
        }, 100);
      } else {
        setError(response.data?.message || "Failed to send OTP code");
      }
    } catch (err) {
      console.error("Error sending OTP:", err);
      setError(
        err.response?.data?.message || "Failed to send OTP code to your email."
      );
    } finally {
      setSendingOtp(false);
    }
  };

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otpValues];
    newOtp[index] = value.slice(-1); // Only keep last digit entered
    setOtpValues(newOtp);

    // Auto-advance focus to next box
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otpValues[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData("text").trim();
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split("");
      setOtpValues(digits);
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerify = async () => {
    const code = otpValues.join("");
    if (code.length !== 6) {
      setError("Please enter the complete 6-digit OTP code.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await api.post(
        `/tenant/${tenantId}/invoices/${invoiceId}/verify-otp`,
        { code, action: actionType }
      );

      if (response.data?.success) {
        onVerifySuccess(code);
      } else {
        setError(response.data?.message || "Invalid OTP code");
      }
    } catch (err) {
      console.error("Error verifying OTP:", err);
      setError(
        err.response?.data?.message || "Invalid or expired OTP code."
      );
    } finally {
      setLoading(false);
    }
  };

  const isDelete = actionType === "delete";
  const actionTitle = isDelete ? "Delete Invoice" : "Edit Invoice";
  const themeColor = isDelete ? "error" : "warning";

  return (
    <Dialog
      open={open}
      onClose={loading ? undefined : onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{
        style: {
          borderRadius: 16,
          padding: "8px",
        },
      }}
    >
      <DialogTitle
        sx={{
          m: 0,
          p: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <LockOutlinedIcon color={themeColor} />
          <Typography variant="h6" component="div" fontWeight="bold">
            {actionTitle} Security Verification
          </Typography>
        </Box>
        <IconButton
          onClick={onClose}
          disabled={loading}
          size="small"
          aria-label="close"
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3 }}>
        <Typography variant="body2" color="text.secondary" align="center" mb={1}>
          Security verification is required to <strong>{actionTitle.toLowerCase()}</strong> posted invoice{" "}
          <strong>{invoiceNumber}</strong>.
        </Typography>

        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 1,
            backgroundColor: "#f5f7fa",
            p: 1.5,
            borderRadius: 2,
            mb: 3,
          }}
        >
          <EmailIcon fontSize="small" color="action" />
          <Typography variant="caption" color="text.primary" fontWeight="medium">
            OTP sent to: <strong>{maskedEmail || "logged-in user email"}</strong>
          </Typography>
        </Box>

        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ mb: 3 }}>
          <Typography
            variant="caption"
            display="block"
            align="center"
            color="text.secondary"
            mb={1.5}
            fontWeight="bold"
          >
            ENTER 6-DIGIT OTP CODE:
          </Typography>

          <Box
            sx={{
              display: "flex",
              justifyContent: "center",
              gap: 1,
            }}
            onPaste={handlePaste}
          >
            {otpValues.map((digit, idx) => (
              <TextField
                key={idx}
                inputRef={(el) => (inputRefs.current[idx] = el)}
                value={digit}
                onChange={(e) => handleChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                inputProps={{
                  maxLength: 1,
                  style: {
                    textAlign: "center",
                    fontSize: "20px",
                    fontWeight: "bold",
                    padding: "10px 0",
                    width: "36px",
                  },
                }}
                disabled={sendingOtp || loading}
                variant="outlined"
                size="small"
              />
            ))}
          </Box>
        </Box>

        <Box sx={{ textAlign: "center" }}>
          {canResend ? (
            <Button
              size="small"
              startIcon={<RefreshIcon />}
              onClick={handleSendOtp}
              disabled={sendingOtp || loading}
            >
              Resend OTP Code
            </Button>
          ) : (
            <Typography variant="caption" color="text.secondary">
              Resend code in <strong>{resendTimer}s</strong>
            </Typography>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button onClick={onClose} disabled={loading} color="inherit">
          Cancel
        </Button>
        <Button
          onClick={handleVerify}
          variant="contained"
          color={themeColor}
          disabled={loading || sendingOtp || otpValues.join("").length !== 6}
          startIcon={
            loading ? <CircularProgress size={18} color="inherit" /> : null
          }
        >
          {loading ? "Verifying..." : "Verify & Proceed"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default InvoiceOTPModal;
